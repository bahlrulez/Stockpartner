import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

// Your web app's Firebase configuration
// These placeholders will be updated with live credentials in Phase 3
const firebaseConfig = {
  apiKey: "PLACEHOLDER_API_KEY",
  authDomain: "stockpartner-placeholder.firebaseapp.com",
  projectId: "stockpartner-placeholder",
  storageBucket: "stockpartner-placeholder.appspot.com",
  messagingSenderId: "1234567890",
  appId: "1:1234567890:web:1234567890"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Services
export const db = getFirestore(app);
export const auth = getAuth(app);
export default app;
