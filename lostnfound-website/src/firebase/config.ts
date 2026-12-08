import { initializeApp } from 'firebase/app'
import { connectAuthEmulator, getAuth } from 'firebase/auth'
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore'
import { connectFunctionsEmulator, getFunctions } from 'firebase/functions'
import { connectStorageEmulator, getStorage } from 'firebase/storage'

const env: Record<string, string | undefined> =
  (typeof import.meta !== 'undefined' && import.meta.env) || {}

const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_APIKEY || 'demo-key',
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || 'demo.firebaseapp.com',
  projectId: env.VITE_FIREBASE_PROJECTID || 'demo-lost-n-found',
  storageBucket:
    env.VITE_FIREBASE_STORAGE_BUCKET || 'demo-lostnfound-website.firebasestorage.app',
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDERID || '',
  appId: env.VITE_FIREBASE_APPID || 'demo-app-id',
  measurementId: env.VITE_FIREBASE_MEASUREMENTID || '',
}

console.log(
  "Firebase API key loaded:",
  Boolean(env.VITE_FIREBASE_APIKEY)
);

const app = initializeApp(firebaseConfig)

const auth = getAuth(app)

const db = getFirestore(app)

const functions = getFunctions(app)
const storage = getStorage(app)

if (env.VITE_FIREBASE_USE_EMULATORS === 'true') {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
  connectFunctionsEmulator(functions, '127.0.0.1', 5001)
  connectStorageEmulator(storage, '127.0.0.1', 9199)
}

export { auth, db, functions, storage }
