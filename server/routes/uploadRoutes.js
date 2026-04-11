const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const { protect } = require('../middleware/authMiddleware');


router.post('/', protect, upload.single('image'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No image provided' });
    }
    res.status(200).json({ imageUrl: req.file.path });
  } catch (error) {
    console.error("Upload Error:", error);
    res.status(500).json({ error: 'Image upload failed' });
  }
});

module.exports = router;