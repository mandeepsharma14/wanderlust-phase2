const cloudinary = require("cloudinary").v2;
const { CloudinaryStorage } = require("multer-storage-cloudinary");

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key:    process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const storage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: "wanderlust",
    allowed_formats: ["jpeg", "jpg", "png", "webp"],
    transformation: [{ width: 1200, height: 800, crop: "fill", quality: "auto" }],
  },
});

module.exports = { cloudinary, storage };
