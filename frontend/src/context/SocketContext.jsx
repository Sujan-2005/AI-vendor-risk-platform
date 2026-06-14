import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext.jsx';
import { useDispatch } from 'react-redux';
import { addAlert } from '../redux/slices/notificationSlice.js';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);
  const dispatch = useDispatch();

  useEffect(() => {
    if (!user) {
      if (socket) {
        socket.disconnect();
        setSocket(null);
      }
      return;
    }

    const token = localStorage.getItem('accessToken');
    const newSocket = io('http://localhost:5000', {
      auth: { token },
      transports: ['websocket'],
    });

    newSocket.on('connect', () => {
      console.log('[Socket] Connected to server.');
    });

    // Real-time listener: Vendor actions (created, questionnaires)
    newSocket.on('vendor_activity', (data) => {
      console.log('[Socket Event] Vendor activity:', data);
      dispatch(addAlert({
        type: 'vendor',
        category: data.action,
        message: data.message,
      }));
    });

    // Real-time listener: Document OCR and Analysis completed
    newSocket.on('document_activity', (data) => {
      console.log('[Socket Event] Document activity:', data);
      dispatch(addAlert({
        type: 'document',
        category: data.action,
        message: data.message,
      }));
    });

    // Real-time listener: Approval workflows state updates
    newSocket.on('workflow_activity', (data) => {
      console.log('[Socket Event] Workflow activity:', data);
      dispatch(addAlert({
        type: 'workflow',
        category: data.action,
        message: data.message,
      }));
    });

    // Collaborative workspace events
    newSocket.on('user_joined_collaboration', (data) => {
      dispatch(addAlert({
        type: 'collaboration',
        category: 'join',
        message: data.message,
      }));
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, [user, dispatch]);

  const joinVendorCollaboration = (vendorId) => {
    if (socket) {
      socket.emit('join_vendor', vendorId);
    }
  };

  const leaveVendorCollaboration = (vendorId) => {
    if (socket) {
      socket.emit('leave_vendor', vendorId);
    }
  };

  const reportTypingActivity = (vendorId, activity) => {
    if (socket) {
      socket.emit('typing_activity', { vendorId, activity });
    }
  };

  return (
    <SocketContext.Provider value={{ socket, joinVendorCollaboration, leaveVendorCollaboration, reportTypingActivity }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
