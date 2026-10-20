import { initializeApp } from "firebase/app";
import { connectAuthEmulator, getAuth } from "firebase/auth";
import { connectFirestoreEmulator, getFirestore } from "firebase/firestore";
import { getFunctions } from "firebase/functions";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_APIKEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECTID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDERID,
  appId: import.meta.env.VITE_FIREBASE_APPID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENTID
};

//Initialize Firebase
const app = initializeApp(firebaseConfig);

//Initialize Firebase services
console.log("Firebase environment check:", {
  apiKeyLoaded: Boolean(import.meta.env.VITE_FIREBASE_APIKEY),
  projectIdLoaded: Boolean(import.meta.env.VITE_FIREBASE_PROJECTID),
  appIdLoaded: Boolean(import.meta.env.VITE_FIREBASE_APPID),
});

const auth = getAuth(app);

const db = getFirestore(app);

const functions = getFunctions(app)

if (import.meta.env.VITE_FIREBASE_USE_EMULATORS === "true") {
  connectAuthEmulator(auth, "http://127.0.0.1:9099");
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
}

export { auth, db, functions }
