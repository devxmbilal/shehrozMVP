
// firebase.ts
import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

/**
 * FIRESTORE SECURITY RULES
 * 
 * IMPORTANT: You MUST paste these rules into your Firebase Console 
 * (Firestore Database -> Rules tab) to fix the "Missing or insufficient permissions" error.
 * 
 * rules_version = '2';
 * service cloud.firestore {
 *   match /databases/{database}/documents {
 *     // This rule allows authenticated users to read and write any document 
 *     // located within their own user folder (identified by their UID).
 *     match /users/{userId} {
 *       allow read, write: if request.auth != null && request.auth.uid == userId;
 *       
 *       // This nested match ensures that all sub-collections (like 'jobs')
 *       // are also covered by the same security check.
 *       match /{allPaths=**} {
 *         allow read, write: if request.auth != null && request.auth.uid == userId;
 *       }
 *     }
 *   }
 * }
 */

const firebaseConfig = {
  apiKey: "AIzaSyCcXKLQkyMaqSlWDcXGLtzSGKLPE7EM_10",
  authDomain: "sahros-recruitment-app.firebaseapp.com",
  projectId: "sahros-recruitment-app",
  storageBucket: "sahros-recruitment-app.firebasestorage.app",
  messagingSenderId: "429053131149",
  appId: "1:429053131149:web:df964611bbca8e047565c4",
  measurementId: "G-JBWVGEG7YZ"
};

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

export const auth = getAuth(app);
export const db = getFirestore(app);
