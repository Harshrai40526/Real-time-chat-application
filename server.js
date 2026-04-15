const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

app.use(cors());
app.use(express.json());

// DB Connection
const PORT = process.env.PORT || 5000;
const DB_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/chatapp';

mongoose.connect(DB_URI)
  .then(() => console.log('Connected to MongoDB'))
  .catch((err) => console.error('MongoDB connection error:', err));

// Temporary basic route for testing
app.get('/', (req, res) => {
  res.send('Chat App API is running');
});

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const chatRoutes = require('./routes/chatRoutes');

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/messages', chatRoutes);

// Socket.IO Logic
io.on('connection', (socket) => {
  console.log(`User connected: ${socket.id}`);

  // When a user logs in / connects, they send their DB user ID
  socket.on('register_user', async (userId) => {
    // Link socket id to user if needed
    socket.join(userId); // Use user's own ID as a room for private messaging
    socket.broadcast.emit('user_online', userId);
  });

  socket.on('send_message', (data) => {
    // data = { senderId, receiverId, text, timestamp }
    io.to(data.receiverId).emit('receive_message', data);
  });

  socket.on('typing', (data) => {
    io.to(data.receiverId).emit('typing', { senderId: data.senderId });
  });

  socket.on('disconnect', () => {
    console.log(`User disconnected: ${socket.id}`);
  });
});

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
