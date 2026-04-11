const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs'); // Using bcryptjs to prevent Windows installation errors
const jwt = require('jsonwebtoken');
const User = require('../models/User');
require('dotenv').config();

// Register New User
router.post('/register', async (req, res) => {
  const { username, password } = req.body;
  try {
    const existingUser = await User.findOne({ username });
    if (existingUser) return res.status(400).json({ error: "Username already taken" });

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = await User.create({ username, password: hashedPassword });
    const token = jwt.sign({ id: newUser._id, username: newUser.username }, process.env.JWT_SECRET, { expiresIn: '24h' });

    res.status(201).json({ token, userId: newUser.username });
  } catch (error) {
    res.status(500).json({ error: "Registration failed" });
  }
});

// Login Existing User
router.post('/login', async (req, res) => {
  const { username, password } = req.body;
  try {
    const user = await User.findOne({ username });
    if (!user) return res.status(404).json({ error: "User not found" });

    if (!user.password) {
      return res.status(401).json({ error: "Legacy account detected. Clear DB or use new username." });
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) return res.status(401).json({ error: "Invalid credentials" });

    const token = jwt.sign({ id: user._id, username: user.username }, process.env.JWT_SECRET, { expiresIn: '24h' });

    res.status(200).json({ token, userId: user.username });
  } catch (error) {
    res.status(500).json({ error: "Login failed" });
  }
});

module.exports = router;