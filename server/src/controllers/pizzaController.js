const { getDB, mongoose } = require("../config/db");
const {
  PIZZA_CATEGORIES,
  PIZZA_STATUSES,
  normalizeCategory,
} = require("../utils/constants");
const { isValidImageUrl, normalizePremium } = require("../utils/userHelpers");

function pizzasCol() {
  return getDB().collection("pizzas");
}

function usersCol() {
  return getDB().collection("users");
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function getPublicPizzas(req, res) {
  try {
    const { category, search, minPrice, maxPrice, sort, page, limit } =
      req.query;

    const query = {
      status: "approved",
    };

    if (category && category !== "All") {
      const normalized = normalizeCategory(category);
      if (normalized === "Specialty Gourmet") {
        query.category = {
          $in: ["Specialty Gourmet", "Specialty Gourmet Pizzas"],
        };
      } else {
        query.category = normalized;
      }
    }

    if (search && String(search).trim()) {
      const q = escapeRegex(String(search).trim());
      query.name = { $regex: q, $options: "i" };
    }

    const priceFilter = {};
    if (minPrice !== undefined && minPrice !== "") {
      const parsedMin = Number(minPrice);
      if (Number.isFinite(parsedMin) && parsedMin >= 0) {
        priceFilter.$gte = parsedMin;
      }
    }
    if (maxPrice !== undefined && maxPrice !== "") {
      const parsedMax = Number(maxPrice);
      if (Number.isFinite(parsedMax) && parsedMax >= 0) {
        priceFilter.$lte = parsedMax;
      }
    }
    if (Object.keys(priceFilter).length > 0) {
      query.price = priceFilter;
    }

    let sortSpec = { createdAt: -1 };
    if (sort === "price_asc") {
      sortSpec = { price: 1, createdAt: -1 };
    } else if (sort === "price_desc") {
      sortSpec = { price: -1, createdAt: -1 };
    }

    const pageNum = Math.max(1, Number.parseInt(String(page || "1"), 10) || 1);
    const hasPagination = page !== undefined || limit !== undefined;
    const limitNum = hasPagination
      ? Math.min(48, Math.max(1, Number.parseInt(String(limit || "9"), 10) || 9))
      : 50;
    const skip = hasPagination ? (pageNum - 1) * limitNum : 0;

    const [list, total] = await Promise.all([
      pizzasCol()
        .find(query)
        .sort(sortSpec)
        .skip(skip)
        .limit(limitNum)
        .toArray(),
      pizzasCol().countDocuments(query),
    ]);

    return res.status(200).json({
      success: true,
      data: list,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.max(1, Math.ceil(total / limitNum)),
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

async function getPizzaById(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid pizza ID." });
    }

    const pizza = await pizzasCol().findOne({
      _id: new mongoose.Types.ObjectId(id),
    });

    if (!pizza) {
      return res
        .status(404)
        .json({ success: false, message: "Pizza not found." });
    }

    const isOwner = req.user && pizza.vendorId === req.user.id;
    const isAdmin = req.user && req.user.role === "admin";
    if (pizza.status !== "approved" && !isOwner && !isAdmin) {
      return res
        .status(404)
        .json({ success: false, message: "Pizza not found." });
    }

    let vendorInfo = {
      name: pizza.vendorName || "CAMPI'S Partner Kitchen",
      image: "",
      address: pizza.address || "",
    };

    if (pizza.vendorId && mongoose.Types.ObjectId.isValid(pizza.vendorId)) {
      const vendor = await usersCol().findOne(
        { _id: new mongoose.Types.ObjectId(pizza.vendorId) },
        { projection: { name: 1, image: 1, address: 1 } },
      );
      if (vendor) {
        vendorInfo = {
          name: vendor.name || vendorInfo.name,
          image: vendor.image || "",
          address: pizza.address || vendor.address || "",
        };
      }
    }

    return res.status(200).json({
      success: true,
      data: {
        ...pizza,
        vendor: vendorInfo,
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

async function createPizza(req, res) {
  try {
    const actor = await usersCol().findOne({
      _id: new mongoose.Types.ObjectId(req.user.id),
    });

    if (!actor) {
      return res
        .status(401)
        .json({ success: false, message: "Account not found." });
    }

    const isPremium = normalizePremium(actor);
    if (req.user.role === "vendor" && !isPremium) {
      return res.status(403).json({
        success: false,
        requiresPremium: true,
        message:
          "Vendor Premium membership is required before creating pizza listings.",
      });
    }

    const { name, description, price, category, image, address } = req.body;
    const cleanName = String(name || "").trim();
    const parsedPrice = Number(price);
    const cleanCategory = normalizeCategory(category);
    const cleanImage = String(image || "").trim();

    if (!cleanName) {
      return res.status(400).json({
        success: false,
        message: "Pizza name is required.",
      });
    }

    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      return res.status(400).json({
        success: false,
        message: "Price must be a positive number.",
      });
    }

    if (!PIZZA_CATEGORIES.includes(cleanCategory)) {
      return res.status(400).json({
        success: false,
        message: `Invalid category. Choose one of: ${PIZZA_CATEGORIES.join(", ")}.`,
      });
    }

    if (!isValidImageUrl(cleanImage)) {
      return res.status(400).json({
        success: false,
        message: "Image must be a valid HTTP/HTTPS URL or local path.",
      });
    }

    const now = new Date();
    const doc = {
      name: cleanName,
      description: String(description || "").trim(),
      price: Number(parsedPrice.toFixed(2)),
      category: cleanCategory,
      image: cleanImage,
      address: String(address || actor.address || "").trim(),
      vendorId: req.user.id,
      vendorName: actor.name,
      vendorEmail: actor.email,
      status: "pending",
      rejectionReason: "",
      isAvailable: true,
      createdAt: now,
      updatedAt: now,
    };

    const result = await pizzasCol().insertOne(doc);
    return res.status(201).json({
      success: true,
      message: "Pizza submitted and waiting for Admin approval.",
      data: { ...doc, _id: result.insertedId },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

async function getVendorPizzas(req, res) {
  try {
    const items = await pizzasCol()
      .find({ vendorId: req.user.id })
      .sort({ createdAt: -1 })
      .toArray();
    return res.status(200).json({ success: true, data: items });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

async function updatePizza(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid pizza ID." });
    }

    const pizza = await pizzasCol().findOne({
      _id: new mongoose.Types.ObjectId(id),
    });
    if (!pizza) {
      return res
        .status(404)
        .json({ success: false, message: "Pizza not found." });
    }

    if (req.user.role !== "admin" && pizza.vendorId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: you can only edit your own products.",
      });
    }

    if (req.user.role === "vendor") {
      const vendor = await usersCol().findOne({
        _id: new mongoose.Types.ObjectId(req.user.id),
      });
      if (!normalizePremium(vendor)) {
        return res.status(403).json({
          success: false,
          requiresPremium: true,
          message: "Vendor Premium is required to manage products.",
        });
      }
    }

    const updates = { updatedAt: new Date() };

    if (req.body.name !== undefined) {
      const cleanName = String(req.body.name).trim();
      if (!cleanName) {
        return res
          .status(400)
          .json({ success: false, message: "Pizza name cannot be empty." });
      }
      updates.name = cleanName;
    }

    if (req.body.description !== undefined) {
      updates.description = String(req.body.description).trim();
    }

    if (req.body.price !== undefined) {
      const parsedPrice = Number(req.body.price);
      if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
        return res.status(400).json({
          success: false,
          message: "Price must be a positive number.",
        });
      }
      updates.price = Number(parsedPrice.toFixed(2));
    }

    if (req.body.category !== undefined) {
      const cleanCategory = normalizeCategory(req.body.category);
      if (!PIZZA_CATEGORIES.includes(cleanCategory)) {
        return res.status(400).json({
          success: false,
          message: `Invalid category. Choose one of: ${PIZZA_CATEGORIES.join(", ")}.`,
        });
      }
      updates.category = cleanCategory;
    }

    if (req.body.image !== undefined) {
      const cleanImage = String(req.body.image).trim();
      if (!isValidImageUrl(cleanImage)) {
        return res.status(400).json({
          success: false,
          message: "Image must be a valid HTTP/HTTPS URL or local path.",
        });
      }
      updates.image = cleanImage;
    }

    if (req.body.address !== undefined) {
      updates.address = String(req.body.address).trim();
    }

    if (req.body.isAvailable !== undefined) {
      updates.isAvailable = Boolean(req.body.isAvailable);
    }

    // Editing an approved or rejected product as vendor resets status to pending for re-approval
    if (req.user.role === "vendor") {
      updates.status = "pending";
      updates.rejectionReason = "";
    }

    await pizzasCol().updateOne(
      { _id: new mongoose.Types.ObjectId(id) },
      { $set: updates },
    );

    const updatedPizza = await pizzasCol().findOne({
      _id: new mongoose.Types.ObjectId(id),
    });

    return res.status(200).json({
      success: true,
      message:
        req.user.role === "vendor"
          ? "Product updated and submitted for Admin re-approval."
          : "Product updated successfully.",
      data: updatedPizza,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

async function deletePizza(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid pizza ID." });
    }

    const pizza = await pizzasCol().findOne({
      _id: new mongoose.Types.ObjectId(id),
    });
    if (!pizza) {
      return res
        .status(404)
        .json({ success: false, message: "Pizza not found." });
    }

    if (req.user.role !== "admin" && pizza.vendorId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: you can only delete your own products.",
      });
    }

    if (req.user.role === "vendor") {
      const vendor = await usersCol().findOne({
        _id: new mongoose.Types.ObjectId(req.user.id),
      });
      if (!normalizePremium(vendor)) {
        return res.status(403).json({
          success: false,
          requiresPremium: true,
          message: "Vendor Premium is required to delete products.",
        });
      }
    }

    await pizzasCol().deleteOne({ _id: new mongoose.Types.ObjectId(id) });
    return res
      .status(200)
      .json({ success: true, message: "Product deleted successfully." });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

async function getAdminAllPizzas(req, res) {
  try {
    const { status, search } = req.query;
    const query = {};
    if (status && status !== "all" && PIZZA_STATUSES.includes(status)) {
      query.status = status;
    }
    if (search && String(search).trim()) {
      const q = escapeRegex(String(search).trim());
      query.$or = [
        { name: { $regex: q, $options: "i" } },
        { vendorName: { $regex: q, $options: "i" } },
        { category: { $regex: q, $options: "i" } },
      ];
    }

    const items = await pizzasCol().find(query).sort({ createdAt: -1 }).toArray();
    return res.status(200).json({ success: true, data: items });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

async function reviewPizzaStatus(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid pizza ID." });
    }

    const { status, rejectionReason } = req.body;
    if (!["approved", "rejected"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be 'approved' or 'rejected'.",
      });
    }

    const existing = await pizzasCol().findOne({
      _id: new mongoose.Types.ObjectId(id),
    });
    if (!existing) {
      return res
        .status(404)
        .json({ success: false, message: "Pizza not found." });
    }

    const now = new Date();
    const updateDoc = {
      status,
      rejectionReason:
        status === "rejected" ? String(rejectionReason || "").trim() : "",
      reviewedBy: req.user.id,
      reviewedAt: now,
      updatedAt: now,
    };

    await pizzasCol().updateOne(
      { _id: new mongoose.Types.ObjectId(id) },
      { $set: updateDoc },
    );

    const updated = await pizzasCol().findOne({
      _id: new mongoose.Types.ObjectId(id),
    });

    return res.status(200).json({
      success: true,
      message: `Product ${status}.`,
      data: updated,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

module.exports = {
  getPublicPizzas,
  getPizzaById,
  createPizza,
  getVendorPizzas,
  updatePizza,
  deletePizza,
  getAdminAllPizzas,
  reviewPizzaStatus,
};
