import { verifyAccessToken } from '../utils/token.js';

export const setupSocketHandlers = (io) => {
  io.use((socket, next) => {
    // Authenticate socket connections
    const token = socket.handshake.auth?.token || socket.handshake.query?.token;
    if (!token) {
      return next(new Error('Authentication error: Token missing'));
    }

    const decoded = verifyAccessToken(token);
    if (!decoded) {
      return next(new Error('Authentication error: Token invalid/expired'));
    }

    // Attach user information to socket context
    socket.userId = decoded.id;
    socket.tenantId = decoded.tenantId;
    socket.role = decoded.role;
    next();
  });

  io.on('connection', (socket) => {
    console.log(`[Socket] Authenticated user connected: ${socket.userId} (Tenant: ${socket.tenantId})`);

    // 1. Join Tenant Room (for tenant-level system alerts)
    const tenantRoom = `tenant_${socket.tenantId}`;
    socket.join(tenantRoom);
    console.log(`[Socket] User ${socket.userId} joined room ${tenantRoom}`);

    // 2. Join specific Vendor Room (for collaboration on a vendor assessment)
    socket.on('join_vendor', (vendorId) => {
      const vendorRoom = `vendor_${vendorId}`;
      socket.join(vendorRoom);
      console.log(`[Socket] User ${socket.userId} joined collaborative vendor room: ${vendorRoom}`);
      
      // Notify other room members
      socket.to(vendorRoom).emit('user_joined_collaboration', {
        userId: socket.userId,
        message: 'A colleague has joined this assessment session.',
      });
    });

    socket.on('leave_vendor', (vendorId) => {
      const vendorRoom = `vendor_${vendorId}`;
      socket.leave(vendorRoom);
      console.log(`[Socket] User ${socket.userId} left collaborative vendor room: ${vendorRoom}`);
    });

    // 3. User cursor / typing indicators for contract collaboration
    socket.on('typing_activity', ({ vendorId, activity }) => {
      const vendorRoom = `vendor_${vendorId}`;
      socket.to(vendorRoom).emit('colleague_typing_activity', {
        userId: socket.userId,
        activity, // e.g. 'editing_questionnaire', 'reading_soc2'
      });
    });

    socket.on('disconnect', () => {
      console.log(`[Socket] User disconnected: ${socket.userId}`);
    });
  });
};

// Global helper to emit real-time event notifications to a tenant
export const notifyTenant = (tenantId, eventName, payload) => {
  if (global.io) {
    const room = `tenant_${tenantId}`;
    global.io.to(room).emit(eventName, payload);
    console.log(`[Socket Broadcast] Event '${eventName}' sent to room: ${room}`);
  }
};

// Global helper to emit collaboration events within a vendor workspace
export const notifyVendorWorkspace = (vendorId, eventName, payload) => {
  if (global.io) {
    const room = `vendor_${vendorId}`;
    global.io.to(room).emit(eventName, payload);
    console.log(`[Socket Broadcast] Event '${eventName}' sent to workspace room: ${room}`);
  }
};
