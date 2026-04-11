const express = require('express');
const router = express.Router();
const Chat = require('../models/Chat');
const User = require('../models/User');
const Message = require('../models/Message');
const { protect } = require('../middleware/authMiddleware');

router.post('/access', protect, async (req, res) => {
  const { currentUserId, targetUserId } = req.body;

  try {
    const currentUser = await User.findOne({ username: currentUserId });
    const targetUser = await User.findOne({ username: targetUserId });

    if (!currentUser || !targetUser) {
      return res.status(404).json({ error: "One or both users do not exist." });
    }

    const currentMongoId = currentUser._id;
    const targetMongoId = targetUser._id;

    let isChat = await Chat.find({
      $and: [
        { participants: { $elemMatch: { $eq: currentMongoId } } },
        { participants: { $elemMatch: { $eq: targetMongoId } } }
      ]
    }).populate('participants', '-password');

    if (isChat.length > 0) {
      return res.status(200).json(isChat[0]);
    } else {
      const chatData = { participants: [currentMongoId, targetMongoId] };
      const createdChat = await Chat.create(chatData);
      const fullChat = await Chat.findOne({ _id: createdChat._id }).populate('participants', '-password');
      return res.status(200).json(fullChat);
    }
  } catch (error) {
    res.status(500).json({ error: "Server Error" });
  }
});


// Route: GET /api/chat
router.get('/', protect, async (req, res) => {
  try {
    // 1. Add .lean() to the query! This returns pure JavaScript objects,
    // allowing us to safely attach new variables without Express stripping them.
    const chats = await Chat.find({
      participants: { $elemMatch: { $eq: req.user.id } }
    })
    .populate('participants', '-password')
    .sort({ updatedAt: -1 })
    .lean(); // <--- THE CRITICAL ADDITION

    // 2. Loop through every chat and count the unread messages
    const chatsWithUnreadCounts = await Promise.all(chats.map(async (chat) => {
      const unreadCount = await Message.countDocuments({
        chatId: chat._id,
        sender: { $ne: req.user.id }, // Messages NOT sent by me
        isRead: false                 // That are marked unread
      });
      
      // 3. Safely attach the count directly to the object
      chat.unreadCount = unreadCount;
      return chat;
    }));

    res.status(200).json(chatsWithUnreadCounts);
  } catch (error) {
    console.error("Error fetching contacts:", error);
    res.status(500).json({ error: "Failed to fetch chat history" });
  }
});

module.exports = router;