const { Router } = require("express");
const {
  handleImageMulter,
  uploadImageToImgBB,
} = require("../controllers/uploadController");

const router = Router();

router.post("/image", handleImageMulter, uploadImageToImgBB);

module.exports = router;
