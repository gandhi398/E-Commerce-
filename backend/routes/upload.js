const express = require('express');
const multer = require('multer');
const cloudinary = require('../config/cloudinary');
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 999 * 1024 * 1024 }, // 999MB limit
});

router.post('/', auth, admin, upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'No image file provided' });

  const stream = cloudinary.uploader.upload_stream(
    { folder: 'ecommerce_products' },
    (err, result) => {
      if (err) {
        console.error('Cloudinary error:', err);
        return res.status(500).json({ message: err.message || 'Image upload failed' });
      }
      res.json({ imageUrl: result.secure_url });
    }
  );

  stream.end(req.file.buffer);
});

module.exports = router;