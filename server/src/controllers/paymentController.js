const Stripe = require("stripe");
const { getDB, mongoose } = require("../config/db");
const {
  normalizePremium,
  normalizeRole,
  sanitizeUser,
} = require("../utils/userHelpers");

function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    throw new Error("STRIPE_SECRET_KEY is not configured on the server.");
  }
  return new Stripe(key);
}

function getConfiguredPriceId() {
  return String(process.env.STRIPE_PRICE_ID || "").trim();
}

async function getStripeConfig(_req, res) {
  try {
    const priceId = getConfiguredPriceId();
    const hasSecret = Boolean(process.env.STRIPE_SECRET_KEY);

    if (!hasSecret || !priceId) {
      return res.status(200).json({
        success: true,
        configured: false,
        message: !hasSecret
          ? "STRIPE_SECRET_KEY is not configured."
          : "STRIPE_PRICE_ID is not configured in server/.env.",
        price: null,
      });
    }

    const stripe = getStripe();
    const price = await stripe.prices.retrieve(priceId, {
      expand: ["product"],
    });

    const productName =
      typeof price.product === "object" && price.product && "name" in price.product
        ? price.product.name
        : "CAMPI'S PIZZA Vendor Premium";

    return res.status(200).json({
      success: true,
      configured: Boolean(price && price.active && price.type === "one_time"),
      price: {
        id: price.id,
        unitAmount: price.unit_amount,
        amount: (price.unit_amount || 0) / 100,
        currency: price.currency,
        type: price.type,
        active: price.active,
        productName,
      },
    });
  } catch (error) {
    return res.status(200).json({
      success: true,
      configured: false,
      message: error.message || "Could not load Stripe price configuration.",
      price: null,
    });
  }
}

async function createCheckoutSession(req, res) {
  try {
    if (normalizeRole(req.user.role) !== "vendor") {
      return res.status(403).json({
        success: false,
        message: "Only Vendor accounts can purchase Vendor Premium.",
      });
    }

    const db = getDB();
    const vendor = await db.collection("users").findOne({
      _id: new mongoose.Types.ObjectId(req.user.id),
    });

    if (!vendor) {
      return res.status(404).json({
        success: false,
        message: "Vendor account not found.",
      });
    }

    if (normalizePremium(vendor)) {
      return res.status(409).json({
        success: false,
        message: "Your vendor account already has active Premium access.",
      });
    }

    const priceId = getConfiguredPriceId();
    if (!priceId) {
      return res.status(500).json({
        success: false,
        message:
          "STRIPE_PRICE_ID is not configured on the server. Add your one-time Stripe Price ID to server/.env.",
      });
    }

    const stripe = getStripe();
    const price = await stripe.prices.retrieve(priceId);
    if (!price || !price.active || price.type !== "one_time") {
      return res.status(500).json({
        success: false,
        message:
          "Configured STRIPE_PRICE_ID must be an active one-time Stripe Price.",
      });
    }

    const clientUrl = (process.env.CLIENT_URL || "http://localhost:3000").replace(
      /\/+$/,
      "",
    );

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: vendor.email,
      client_reference_id: vendor._id.toString(),
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      metadata: {
        userId: vendor._id.toString(),
        email: vendor.email,
        purpose: "vendor_premium",
        priceId,
      },
      success_url: `${clientUrl}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${clientUrl}/payment/cancel`,
    });

    return res.status(200).json({
      success: true,
      url: session.url,
      sessionId: session.id,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to create Stripe Checkout session.",
    });
  }
}

async function verifyStripePayment(req, res) {
  try {
    if (normalizeRole(req.user.role) !== "vendor") {
      return res.status(403).json({
        success: false,
        message: "Only Vendor accounts can verify Vendor Premium payments.",
      });
    }

    const sessionId = String(
      req.body?.sessionId || req.body?.session_id || "",
    ).trim();
    if (!sessionId || !sessionId.startsWith("cs_")) {
      return res.status(400).json({
        success: false,
        message: "Valid Stripe sessionId is required.",
      });
    }

    const configuredPriceId = getConfiguredPriceId();
    if (!configuredPriceId) {
      return res.status(500).json({
        success: false,
        message: "STRIPE_PRICE_ID is not configured on the server.",
      });
    }

    const db = getDB();
    const paymentsCol = db.collection("payments");
    const usersCol = db.collection("users");

    // 1. Idempotency check: if this exact session was already verified and recorded
    const existingPayment = await paymentsCol.findOne({ sessionId });
    if (existingPayment && existingPayment.status === "paid") {
      if (existingPayment.userId !== req.user.id) {
        return res.status(403).json({
          success: false,
          message: "Forbidden: payment session belongs to another account.",
        });
      }

      await usersCol.updateOne(
        { _id: new mongoose.Types.ObjectId(req.user.id) },
        {
          $set: {
            premium: true,
            isPremium: true,
            updatedAt: new Date(),
          },
        },
      );

      const freshUser = await usersCol.findOne(
        { _id: new mongoose.Types.ObjectId(req.user.id) },
        { projection: { password: 0 } },
      );

      return res.status(200).json({
        success: true,
        alreadyVerified: true,
        message: "Payment already verified. Vendor Premium is active.",
        user: sanitizeUser(freshUser),
        payment: existingPayment,
      });
    }

    // 2. Independently retrieve Checkout Session & line items from Stripe
    const stripe = getStripe();
    const [session, lineItemsPage, expectedPrice] = await Promise.all([
      stripe.checkout.sessions.retrieve(sessionId, {
        expand: ["payment_intent"],
      }),
      stripe.checkout.sessions.listLineItems(sessionId, {
        expand: ["data.price"],
      }),
      stripe.prices.retrieve(configuredPriceId),
    ]);

    if (!session) {
      return res.status(404).json({
        success: false,
        message: "Stripe Checkout session not found.",
      });
    }

    // 3. Ownership & metadata checks
    const metaUserId = session.metadata?.userId || "";
    const clientRefId = session.client_reference_id || "";
    if (
      metaUserId !== req.user.id ||
      (clientRefId && clientRefId !== req.user.id)
    ) {
      return res.status(403).json({
        success: false,
        message: "Session ownership mismatch for authenticated vendor.",
      });
    }

    if (
      session.customer_email &&
      session.customer_email.toLowerCase() !== req.user.email.toLowerCase()
    ) {
      return res.status(403).json({
        success: false,
        message: "Session email does not match authenticated vendor.",
      });
    }

    if (session.metadata?.purpose !== "vendor_premium") {
      return res.status(400).json({
        success: false,
        message: "Invalid checkout session purpose.",
      });
    }

    // 4. Mode, payment_status, line items, price ID, quantity, amount, and currency checks
    if (session.mode !== "payment") {
      return res.status(400).json({
        success: false,
        message: "Invalid checkout mode. Expected one-time payment.",
      });
    }

    if (session.payment_status !== "paid") {
      return res.status(400).json({
        success: false,
        message: `Payment is not completed (status: ${session.payment_status}).`,
      });
    }

    const lineItems = lineItemsPage?.data || [];
    if (lineItems.length !== 1) {
      return res.status(400).json({
        success: false,
        message: "Unexpected number of line items in checkout session.",
      });
    }

    const purchasedItem = lineItems[0];
    const purchasedPriceId =
      typeof purchasedItem.price === "string"
        ? purchasedItem.price
        : purchasedItem.price?.id;

    if (purchasedPriceId !== configuredPriceId) {
      return res.status(400).json({
        success: false,
        message: "Purchased Price ID does not match Vendor Premium Price ID.",
      });
    }

    if (purchasedItem.quantity !== 1) {
      return res.status(400).json({
        success: false,
        message: "Invalid quantity for Vendor Premium purchase.",
      });
    }

    if (
      !expectedPrice ||
      session.currency !== expectedPrice.currency ||
      session.amount_total !== expectedPrice.unit_amount
    ) {
      return res.status(400).json({
        success: false,
        message: "Payment amount or currency mismatch detected.",
      });
    }

    const paymentIntentId =
      typeof session.payment_intent === "string"
        ? session.payment_intent
        : session.payment_intent?.id || "";

    if (paymentIntentId) {
      const duplicateIntent = await paymentsCol.findOne({
        paymentIntentId,
        sessionId: { $ne: session.id },
      });
      if (duplicateIntent) {
        return res.status(409).json({
          success: false,
          message: "This Stripe payment intent has already been processed.",
        });
      }
    }

    const now = new Date();
    const paymentRecord = {
      userId: req.user.id,
      email: req.user.email,
      sessionId: session.id,
      paymentIntentId,
      priceId: configuredPriceId,
      amount: (session.amount_total || 0) / 100,
      amountCents: session.amount_total || 0,
      currency: session.currency || expectedPrice.currency || "usd",
      status: "paid",
      purpose: "vendor_premium",
      createdAt: session.created ? new Date(session.created * 1000) : now,
      verifiedAt: now,
    };

    // Atomic upsert prevents duplicate records on concurrent retries
    await paymentsCol.updateOne(
      { sessionId: session.id },
      { $setOnInsert: paymentRecord },
      { upsert: true },
    );

    await usersCol.updateOne(
      { _id: new mongoose.Types.ObjectId(req.user.id) },
      {
        $set: {
          premium: true,
          isPremium: true,
          premiumActivatedAt: now,
          updatedAt: now,
        },
      },
    );

    const [savedPayment, freshUser] = await Promise.all([
      paymentsCol.findOne({ sessionId: session.id }),
      usersCol.findOne(
        { _id: new mongoose.Types.ObjectId(req.user.id) },
        { projection: { password: 0 } },
      ),
    ]);

    return res.status(200).json({
      success: true,
      alreadyVerified: false,
      message: "Payment verified! Vendor Premium is now active.",
      user: sanitizeUser(freshUser),
      payment: savedPayment,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Payment verification failed.",
    });
  }
}

module.exports = {
  getStripeConfig,
  createCheckoutSession,
  verifyStripePayment,
};
