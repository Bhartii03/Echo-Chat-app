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

mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('📦 Connected to MongoDB Successfully!'))
  .catch((err) => console.error('❌ MongoDB connection error:', err));

app.use('/api/auth', authRoutes);
app.use('/api/chat', chatRoutes); 
app.use('/api/message', messageRoutes); 
app.use('/api/upload', uploadRoutes);

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: ["http://localhost:5173", "https://echo-chat-app-beta.vercel.app"], methods: ["GET", "POST"] }
});

const onlineUsers = new Map();

io.on('connection', (socket) => {
  console.log(`🟢 Socket Connected: ${socket.id}`);

  socket.on('user_login', (userId) => {
    onlineUsers.set(userId, socket.id);
    io.emit('update_online_users', Array.from(onlineUsers.keys()));
  });

  socket.on('join_room', (room) => {
    socket.join(room);
  });

  socket.on('send_message', (data) => {
    socket.to(data.room).emit('receive_message', data); 
  });

  socket.on('disconnect', () => {
    let disconnectedUser = null;
    for (let [userId, socketId] of onlineUsers.entries()) {
      if (socketId === socket.id) {
        disconnectedUser = userId;
        onlineUsers.delete(userId);
        break;
      }
    }
    if (disconnectedUser) {
      io.emit('update_online_users', Array.from(onlineUsers.keys()));
    }
  });

  socket.on('typing', (data) => {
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