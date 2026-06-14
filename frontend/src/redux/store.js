import { configureStore } from '@reduxjs/toolkit';
import notificationReducer from './slices/notificationSlice.js';

export const store = configureStore({
  reducer: {
    notifications: notificationReducer,
  },
});
