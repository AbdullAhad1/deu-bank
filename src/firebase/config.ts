import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

/**
 * Firebase Configuration
 * 
 * TO SET UP:
 * 1. Go to https://console.firebase.google.com
 * 2. Create a new project (e.g., "DEU Bank")
 * 3. Enable Authentication → Email/Password sign-in method
 * 4. Create a Firestore Database (start in test mode)
 * 5. Go to Project Settings → Your Apps → Add Web App
 * 6. Copy the config values below
 */
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID"
}

const app = initializeApp(firebaseConfig)
export const auth = getAuth(app)
export const db = getFirestore(app)
export default app
