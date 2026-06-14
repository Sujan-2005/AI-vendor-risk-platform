import http from 'http';
import app from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';
import { Server } from 'socket.io';

import { setupSocketHandlers } from './services/socket.service.js';

const PORT = env.PORT || 5000;

// Connect to MongoDB
await connectDB();

const server = http.createServer(app);

// Initialize Socket.IO
const io = new Server(server, {
  cors: {
    origin: env.CLIENT_URL,
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

// Bind advanced authenticated Socket.IO handlers
setupSocketHandlers(io);

// Attach Socket.IO to global process memory or export it for services
global.io = io;

server.listen(PORT, () => {
  console.log(`[Server] Running in ${env.NODE_ENV} mode on port ${PORT}`);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  console.error(`[Unhandled Rejection] Shutting down due to error: ${err.message}`);
  if (err.stack) console.error(err.stack);
  server.close(() => {
    process.exit(1);
  });
});
