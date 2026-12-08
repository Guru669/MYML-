const { Server } = require('socket.io');
const { FRONTEND_URL } = require('./env');

let io;

function initSocket(server) {
  try {
    const allowedOrigins = FRONTEND_URL
      ? FRONTEND_URL.split(',').map(url => url.trim())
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

    io.on('connection', (socket) => {
      const userId = socket.handshake.query.userId;
      console.log('Client connected:', socket.id, 'User:', userId);

      if (userId && userId !== 'undefined' && userId !== 'null') {
        socket.join(userId.toString());
        console.log(`User ${userId} joined room ${userId}`);
      }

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
