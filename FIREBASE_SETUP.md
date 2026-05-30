# Firebase Setup Guide for DEU Bank

## Step 1: Create Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Click "Create a project"
3. Name it "DEU Bank" (or anything you want)
4. Disable Google Analytics (optional, not needed)
5. Click "Create project"

## Step 2: Enable Authentication

1. In your Firebase project, go to **Build → Authentication**
2. Click "Get started"
3. Go to **Sign-in method** tab
4. Enable **Email/Password**
5. Click Save

## Step 3: Create Firestore Database

1. Go to **Build → Firestore Database**
2. Click "Create database"
3. Choose **Start in test mode** (for development)
4. Select a location close to you
5. Click "Enable"

## Step 4: Get Your Config

1. Go to **Project Settings** (gear icon at top left)
2. Scroll down to "Your apps"
3. Click the **Web** icon (</>) to add a web app
4. Name it "DEU Bank Web"
5. Click "Register app"
6. Copy the `firebaseConfig` object

## Step 5: Add Config to the App

Open `src/firebase/config.ts` and replace the placeholder values:

```typescript
const firebaseConfig = {
  apiKey: "AIzaSy...",           // Your actual API key
  authDomain: "deu-bank-xxxxx.firebaseapp.com",
  projectId: "deu-bank-xxxxx",
  storageBucket: "deu-bank-xxxxx.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abcdef"
}
```

## Step 6: Done!

The app automatically detects if Firebase is configured:
- **Not configured** → Uses localStorage (current behavior)
- **Configured** → Uses Firebase Auth + Firestore (cloud database)

Your data will then be stored in the cloud and accessible from any device/browser.

## Firestore Security Rules (for production)

Once you're ready for production, update Firestore rules:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

This ensures users can only read/write their own data.
