import { createSlice } from '@reduxjs/toolkit';

const notificationSlice = createSlice({
  name: 'notifications',
  initialState: {
    alerts: [],
    unreadCount: 0,
  },
  reducers: {
    addAlert: (state, action) => {
      state.alerts.unshift({
        id: Date.now().toString(),
        timestamp: new Date().toISOString(),
        read: false,
        ...action.payload,
      });
      state.unreadCount += 1;
    },
    markAsRead: (state, action) => {
      const alert = state.alerts.find(a => a.id === action.payload);
      if (alert && !alert.read) {
        alert.read = true;
        state.unreadCount = Math.max(0, state.unreadCount - 1);
      }
    },
    markAllAsRead: (state) => {
      state.alerts.forEach(a => {
        a.read = true;
      });
      state.unreadCount = 0;
    },
    clearAlerts: (state) => {
      state.alerts = [];
      state.unreadCount = 0;
    },
  },
});

export const { addAlert, markAsRead, markAllAsRead, clearAlerts } = notificationSlice.actions;
export default notificationSlice.reducer;
