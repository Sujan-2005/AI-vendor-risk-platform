import { createClient } from 'redis';
import { env } from './env.js';

let redisClient = null;
let isRedisConnected = false;

// Mock client for in-memory fallback
const mockRedisClient = {
  connect: async () => {
    console.log('[Redis] Initialized mock in-memory store.');
    return true;
  },
  get: async (key) => {
    return mockStore[key] || null;
  },
  set: async (key, value, options) => {
    mockStore[key] = value;
    if (options && options.EX) {
      setTimeout(() => {
        delete mockStore[key];
      }, options.EX * 1000);
    }
    return 'OK';
  },
  del: async (key) => {
    const exists = key in mockStore;
    delete mockStore[key];
    return exists ? 1 : 0;
  },
  quit: async () => {
    return 'OK';
  },
  on: () => {}
};

const mockStore = {};

const initializeRedis = async () => {
  if (env.NODE_ENV === 'test') {
    redisClient = mockRedisClient;
    return;
  }

  try {
    redisClient = createClient({
      url: env.REDIS_URL,
      socket: {
        reconnectStrategy: (retries) => {
          if (retries > 1) {
            // Stop retrying after 1 failure to avoid console flooding
            return false;
          }
          return 500; // retry once after 500ms
        }
      }
    });

    redisClient.on('error', (err) => {
      console.warn(`[Redis] Client Error: ${err.message}. Switching to in-memory mock client.`);
      redisClient = mockRedisClient;
      isRedisConnected = false;
    });

    redisClient.on('connect', () => {
      console.log('[Redis] Client connected to server.');
      isRedisConnected = true;
    });

    await redisClient.connect();
  } catch (error) {
    console.warn(`[Redis] Connection failed: ${error.message}. Switching to in-memory mock client.`);
    redisClient = mockRedisClient;
    isRedisConnected = false;
  }
};

await initializeRedis();

export const getRedisClient = () => redisClient;
export const getIsRedisConnected = () => isRedisConnected;
