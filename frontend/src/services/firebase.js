import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';

const REQUIRED_FIREBASE_ENV = {
  apiKey: {
    envName: 'VITE_FIREBASE_API_KEY',
    value: import.meta.env.VITE_FIREBASE_API_KEY,
  },
  authDomain: {
    envName: 'VITE_FIREBASE_AUTH_DOMAIN',
    value: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  },
  projectId: {
    envName: 'VITE_FIREBASE_PROJECT_ID',
    value: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  },
  storageBucket: {
    envName: 'VITE_FIREBASE_STORAGE_BUCKET',
    value: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  },
  messagingSenderId: {
    envName: 'VITE_FIREBASE_MESSAGING_SENDER_ID',
    value: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  },
  appId: {
    envName: 'VITE_FIREBASE_APP_ID',
    value: import.meta.env.VITE_FIREBASE_APP_ID,
  },
};

function buildFirebaseConfig() {
  const missingVars = [];
  const config = {};

  for (const [key, entry] of Object.entries(REQUIRED_FIREBASE_ENV)) {
    const trimmed = typeof entry.value === 'string' ? entry.value.trim() : '';
    if (!trimmed) {
      missingVars.push(entry.envName);
    } else {
      config[key] = trimmed;
    }
  }

  if (missingVars.length > 0) {
    throw new Error(
      `Missing required Firebase environment variable(s): ${missingVars.join(', ')}. ` +
        'Copy frontend/.env.example to frontend/.env, fill in your Firebase web app config, and restart Vite.',
    );
  }

  return config;
}

const firebaseConfig = buildFirebaseConfig();
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);

export { app, auth };
