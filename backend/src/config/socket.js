const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const { FRONTEND_URL, JWT_SECRET } = require('./env');

let io;

function initSocket(server) {
  try {
    const allowedOrigins = FRONTEND_URL
      ? FRONTEND_URL.split(',').map(url => url.trim()).filter(Boolean)
      : ['http://localhost:5173', 'http://localhost:3000', 'https://myml.gp3411349.workers.dev'];

    io = new Server(server, {
      cors: {
        origin: allowedOrigins,
        methods: ["GET", "POST"],
        credentials: true
      },
      transports: ['websocket', 'polling'],
      pingTimeout: 60000,
      pingInterval: 25000
    });

    io.use((socket, next) => {
      try {
        const token = socket.handshake.auth?.token;
        if (!token) return next(new Error('Unauthorized'));
        const decoded = jwt.verify(token, JWT_SECRET);
        if (!decoded.userId) return next(new Error('Unauthorized'));
        socket.data.userId = decoded.userId.toString();
        return next();
      } catch {
        return next(new Error('Unauthorized'));
      }
    });

    io.on('connection', (socket) => {
      const userId = socket.data.userId;
      console.log('Client connected:', socket.id, 'User:', userId);

      socket.join(userId);
      console.log(`User ${userId} joined room ${userId}`);

      socket.on('disconnect', (reason) => {
        console.log('Client disconnected:', socket.id, 'Reason:', reason);
      });

      socket.on('error', (err) => {
        console.error('Socket error:', err);
      });
    });

    return io;
  } catch (err) {
    console.error('Socket init error:', err);
  }
}

function getIO() {
  return io;
}

module.exports = { initSocket, getIO };
