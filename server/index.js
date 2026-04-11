require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const mongoose = require('mongoose');

const authRoutes = require('./routes/authRoutes');
const chatRoutes = require('./routes/chatRoutes');
const messageRoutes = require('./routes/messageRoutes');
const uploadRoutes = require('./routes/uploadRoutes');

process.env.PORT = process.env.PORT || 3001;

const app = express();
app.use(cors());
app.use(express.json()); 

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('📦 Connected to MongoDB Successfully!'))
  .catch((err) => console.error('❌ MongoDB connection error:', err));

// Mount REST Routes
app.use('/api/auth', authRoutes);
app.use('/api/chat', chatRoutes); 
app.use('/api/message', messageRoutes); 
app.use('/api/upload', uploadRoutes);

// Socket.io Setup
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: ["http://localhost:5173", "https://echo-chat-app-beta.vercel.app"], methods: ["GET", "POST"] }
});

const onlineUsers = new Map();

io.on('connection', (socket) => {
  console.log(`🟢 Socket Connected: ${socket.id}`);

  // When a user logs in or refreshes, they tell the server who they are
  socket.on('user_login', (userId) => {
    onlineUsers.set(userId, socket.id);
    // Broadcast the updated list of online user IDs to everyone
    io.emit('update_online_users', Array.from(onlineUsers.keys()));
  });

  socket.on('join_room', (room) => {
    socket.join(room);
  });

  socket.on('send_message', (data) => {
    socket.to(data.room).emit('receive_message', data); 
  });

  socket.on('disconnect', () => {
    // Find which user disconnected and remove them from the Map
    let disconnectedUser = null;
    for (let [userId, socketId] of onlineUsers.entries()) {
      if (socketId === socket.id) {
        disconnectedUser = userId;
        onlineUsers.delete(userId);
        break;
      }
    }
    // Tell everyone else to update their online list
    if (disconnectedUser) {
      io.emit('update_online_users', Array.from(onlineUsers.keys()));
    }
  });

  socket.on('typing', (data) => {
    // Tell everyone in the room (except the sender) who is typing
    socket.to(data.room).emit('display_typing', data.username);
  });

  socket.on('stop_typing', (room) => {
    socket.to(room).emit('hide_typing');
  });
  
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});