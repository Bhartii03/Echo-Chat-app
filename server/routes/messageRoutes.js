const express = require('express');
const router = express.Router();
const Message = require('../models/Message');
const User = require('../models/User');
const { protect } = require('../middleware/authMiddleware');

router.get('/:chatId', protect, async (req, res) => {
  try {
    // 1. Get pagination variables (default to page 1, limit 20)
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    // 2. Fetch the newest messages first using sort({ createdAt: -1 })
    const messages = await Message.find({ chatId: req.params.chatId })
      .sort({ createdAt: -1 }) 
      .skip(skip)
      .limit(limit)
      .populate('sender', 'username'); 
    
    // 3. Reverse them back to chronological order for the UI (oldest at top)
    const formattedMessages = messages.reverse().map(msg => ({
      room: msg.chatId,
      sender: msg.sender.username,
      content: msg.content,
      imageUrl: msg.imageUrl,
      time: new Date(msg.createdAt).toISOString() 
    }));

    // 4. Send back the messages AND a boolean telling React if there are more left
    res.status(200).json({
      messages: formattedMessages,
      hasMore: messages.length === limit // If we got exactly 20, there are likely more.
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch messages" });
  }
});
router.post('/', protect, async (req, res) => {
  const { room, sender, content, imageUrl } = req.body;
  try {
    const user = await User.findOne({ username: sender });
    if (!user) return res.status(404).json({ error: "User not found" });

    const newMessage = await Message.create({
      chatId: room,
      sender: user._id,
      content: content,
      imageUrl: imageUrl || ""
    });

    res.status(200).json(newMessage);
  } catch (error) {
    res.status(500).json({ error: "Failed to save message" });
  }
});

// Add this below your other routes in messageRoutes.js
router.put('/mark-read/:chatId', protect, async (req, res) => {
  try {
    // Find all messages in this chat, sent by the OTHER person, that are unread, and mark them read
    await Message.updateMany(
      { chatId: req.params.chatId, sender: { $ne: req.user.id }, isRead: false },
      { $set: { isRead: true } }
    );
    res.status(200).json({ success: true });
  } catch (error) {
    res.status(500).json({ error: "Failed to update read status" });
  }
});

module.exports = router;