const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
require('dotenv').config();

const roomRoutes = require('./src/routes/roomRoutes');
const SocketService = require('./src/services/socketService');

const app = express();
const server = http.createServer(app);
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || 'http://localhost:3000';

const io = new Server(server, {
  cors: {
    origin: ALLOWED_ORIGIN,
    methods: ['GET', 'POST'],
  },
});

const PORT = process.env.PORT || 5000;

app.use(cors({ origin: ALLOWED_ORIGIN }));
app.use(express.json());

// Routes
app.use('/api/rooms', roomRoutes);

app.get('/', (req, res) => {
  res.json({ message: 'CollabBoard API' });
});

// Initialize Socket.io
const socketService = new SocketService(io);
socketService.initialize();

server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});