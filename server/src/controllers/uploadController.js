const multer = require("multer");

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
]);

function hasValidImageMagicBytes(buffer, mimetype) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return false;

  // JPEG: FF D8 FF
  if (
    (mimetype === "image/jpeg" || mimetype === "image/jpg") &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return true;
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    mimetype === "image/png" &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return true;
  }

  // GIF: GIF87a / GIF89a
  if (
    mimetype === "image/gif" &&
    buffer.subarray(0, 4).toString("ascii") === "GIF8"
  ) {
    return true;
  }

  // WEBP: RIFF....WEBP
  if (
    mimetype === "image/webp" &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return true;
  }

  return false;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      const err = new Error(
        "Unsupported file type. Allowed formats: JPG, PNG, WEBP, GIF.",
      );
      err.statusCode = 400;
      return cb(err);
    }
    cb(null, true);
  },
});

function handleImageMulter(req, res, next) {
  upload.single("image")(req, res, (err) => {
    if (!err) return next();

    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({
          success: false,
          message: "Image file is too large. Maximum allowed size is 5 MB.",
        });
      }
      return res.status(400).json({
        success: false,
        message: err.message || "Invalid file upload.",
      });
    }

    return res.status(err.statusCode || 400).json({
      success: false,
      message: err.message || "Invalid image file.",
    });
  });
}

async function uploadImageToImgBB(req, res) {
  try {
    const apiKey = process.env.IMGBB_API_KEY;
    if (!apiKey) {
      return res.status(500).json({
        success: false,
        message: "Image upload service is not configured (IMGBB_API_KEY missing).",
      });
    }

    if (!req.file || !req.file.buffer) {
      return res.status(400).json({
        success: false,
        message: "Please select an image file to upload (field name: image).",
      });
    }

    if (!hasValidImageMagicBytes(req.file.buffer, req.file.mimetype)) {
      return res.status(400).json({
        success: false,
        message:
          "File content does not match an allowed image format (JPG, PNG, WEBP, GIF).",
      });
    }

    const base64Image = req.file.buffer.toString("base64");
    const body = new URLSearchParams();
    body.set("key", apiKey);
    body.set("image", base64Image);
    if (req.file.originalname) {
      const baseName = req.file.originalname
        .replace(/\.[^.]+$/, "")
        .replace(/[^a-zA-Z0-9_-]/g, "_")
        .slice(0, 48);
      if (baseName) body.set("name", baseName);
    }

    const response = await fetch("https://api.imgbb.com/1/upload", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: body.toString(),
    });

    const result = await response.json().catch(() => null);
    if (!response.ok || !result?.success || !result?.data) {
      return res.status(502).json({
        success: false,
        message:
          result?.error?.message || "ImgBB upload failed. Please try again.",
      });
    }

    const imageUrl = result.data.display_url || result.data.url;
    if (!imageUrl) {
      return res.status(502).json({
        success: false,
        message: "ImgBB did not return an image URL.",
      });
    }

    return res.status(200).json({
      success: true,
      url: imageUrl,
      data: {
        url: imageUrl,
        thumbUrl: result.data.thumb?.url || imageUrl,
        width: result.data.width,
        height: result.data.height,
        size: result.data.size,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Unexpected image upload error.",
    });
  }
}

module.exports = {
  handleImageMulter,
  uploadImageToImgBB,
};
