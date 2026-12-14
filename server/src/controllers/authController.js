const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { getDB, mongoose } = require("../config/db");
const {
  getJwtSecret,
  isValidImageUrl,
  normalizeRole,
  sanitizeUser,
} = require("../utils/userHelpers");

function getUsersCollection() {
  return getDB().collection("users");
}

function signToken(user) {
  const secret = getJwtSecret();
  const expiresIn = process.env.JWT_EXPIRES_IN || "7d";
  return jwt.sign(
    {
      id: user._id.toString(),
      email: user.email,
      role: normalizeRole(user.role),
    },
    secret,
    { expiresIn },
  );
}

async function registerUser(req, res) {
  try {
    const {
      name,
      email,
      password,
      role: requestedRole,
      image,
      phone,
      address,
    } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, email, and password are required.",
      });
    }

    if (String(password).length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters.",
      });
    }

    const normalizedRequestedRole = String(requestedRole || "")
      .trim()
      .toLowerCase();
    if (normalizedRequestedRole === "admin") {
      return res.status(403).json({
        success: false,
        message:
          "Admin accounts cannot be created via public registration.",
      });
    }

    const cleanImage = image ? String(image).trim() : "";
    if (!isValidImageUrl(cleanImage)) {
      return res.status(400).json({
        success: false,
        message: "Profile image must be a valid HTTP/HTTPS URL.",
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const users = getUsersCollection();

    const existing = await users.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    // Signup only allows "user" or "vendor"
    const assignedRole =
      normalizedRequestedRole === "vendor" ? "vendor" : "user";
    const hashedPassword = await bcrypt.hash(password, 10);
    const now = new Date();

    const newDoc = {
      name: String(name).trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: assignedRole,
      premium: false,
      isPremium: false,
      image: cleanImage,
      phone: phone ? String(phone).trim() : "",
      address: address ? String(address).trim() : "",
      createdAt: now,
      updatedAt: now,
    };

    const insertResult = await users.insertOne(newDoc);
    const createdUser = { ...newDoc, _id: insertResult.insertedId };
    const token = signToken(createdUser);
    const sanitized = sanitizeUser(createdUser);

    return res.status(201).json({
      success: true,
      token,
      role: sanitized.role,
      user: sanitized,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Registration failed.",
    });
  }
}

async function loginUser(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const users = getUsersCollection();

    const user = await users.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const validPassword = await bcrypt.compare(password, user.password || "");
    if (!validPassword) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const sanitized = sanitizeUser(user);
    const token = signToken(user);

    return res.status(200).json({
      success: true,
      token,
      role: sanitized.role,
      user: sanitized,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Login failed.",
    });
  }
}

async function getMe(req, res) {
  try {
    const users = getUsersCollection();
    const user = await users.findOne(
      { _id: new mongoose.Types.ObjectId(req.user.id) },
      { projection: { password: 0 } },
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    const sanitized = sanitizeUser(user);
    return res.status(200).json({
      success: true,
      role: sanitized.role,
      user: sanitized,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch profile.",
    });
  }
}

async function updateProfile(req, res) {
  try {
    const { name, phone, address, image } = req.body;
    const updates = { updatedAt: new Date() };

    if (name !== undefined) {
      const cleanName = String(name).trim();
      if (!cleanName) {
        return res.status(400).json({
          success: false,
          message: "Name cannot be empty.",
        });
      }
      updates.name = cleanName;
    }

    if (phone !== undefined) {
      updates.phone = String(phone).trim();
    }

    if (address !== undefined) {
      updates.address = String(address).trim();
    }

    if (image !== undefined) {
      const cleanImage = String(image).trim();
      if (!isValidImageUrl(cleanImage)) {
        return res.status(400).json({
          success: false,
          message: "Profile image must be a valid HTTP/HTTPS URL.",
        });
      }
      updates.image = cleanImage;
    }

    const users = getUsersCollection();
    await users.updateOne(
      { _id: new mongoose.Types.ObjectId(req.user.id) },
      { $set: updates },
    );

    const freshUser = await users.findOne(
      { _id: new mongoose.Types.ObjectId(req.user.id) },
      { projection: { password: 0 } },
    );

    const sanitized = sanitizeUser(freshUser);
    return res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      user: sanitized,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to update profile.",
    });
  }
}

module.exports = {
  registerUser,
  loginUser,
  getMe,
  updateProfile,
};
