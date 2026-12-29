import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getAuth, type Auth } from "firebase/auth";

import { IS_DEMO, demoFlagOn } from "@/demo/mode";

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID
};

// Initialize Firebase (it only holds the settings above; it reads no account and no data).
export const app = initializeApp(firebaseConfig);

// Visit counting is not started in the demo, so the demo sends nothing to Firebase.
if (!IS_DEMO) getAnalytics(app);

let auth: Auth | null = null;

/**
 * getAppAuth
 *
 * Firebase Authentication, started on first use. In the demo it throws instead, so the
 * demo never starts Firebase sign-in and never reads a saved sign-in on this browser.
 *
 * @returns {Auth} The Firebase Auth instance.
 */
export function getAppAuth(): Auth {
  if (IS_DEMO || demoFlagOn()) throw new Error("Demo mode: Firebase sign-in is blocked");
  return (auth ??= getAuth(app));
}
