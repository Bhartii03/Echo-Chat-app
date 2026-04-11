const express = require('express');
const router = express.Router();
const Message = require('../models/Message');
const User = require('../models/User');
const { protect } = require('../middleware/authMiddleware');

router.get('/:chatId', protect, async (req, res) => {
  try {

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    
    const messages = await Message.find({ chatId: req.params.chatId })
      .sort({ createdAt: -1 }) 
      .skip(skip)
      .limit(limit)
      .populate('sender', 'username'); 
    

    const formattedMessages = messages.reverse().map(msg => ({
      room: msg.chatId,
      sender: msg.sender.username,
      content: msg.content,
      imageUrl: msg.imageUrl,
      time: new Date(msg.createdAt).toISOString() 
    }));


    res.status(200).json({
      messages: formattedMessages,
      hasMore: messages.length === limit 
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

router.put('/mark-read/:chatId', protect, async (req, res) => {
  try {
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