const http = require('http');
require('dotenv').config();
const app = require('./src/app');
const { connectDB } = require('./src/config/db');
const { initSocket } = require('./src/config/socket');

const { PORT } = require('./src/config/env');
const server = http.createServer(app);

// Initialize Socket.IO
initSocket(server);

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  console.error('--- UNHANDLED REJECTION ---');
  console.error(err.stack || err);
  console.error('---------------------------');
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  console.error('--- UNCAUGHT EXCEPTION ---');
  console.error(err.stack || err);
  console.error('--------------------------');
  // In a real app, you might want to exit after some cleanup
});

connectDB().then(() => {
  server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
});
