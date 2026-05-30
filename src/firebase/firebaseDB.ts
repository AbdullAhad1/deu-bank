/**
 * Firebase Database Layer
 * Replaces localStorage with Firestore for persistent cloud storage.
 * Falls back to localStorage if Firebase is not configured.
 */

import {
  doc, getDoc, setDoc, updateDoc, collection, query, where, getDocs
} from 'firebase/firestore'
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  User as FirebaseUser
} from 'firebase/auth'
import { auth, db } from './config'
import { UserProfile, BankAccount, Transaction, TransferContact } from '../utils/database'

// Check if Firebase is configured (not placeholder values)
export function isFirebaseConfigured(): boolean {
  try {
    return auth.app.options.apiKey !== 'YOUR_API_KEY' && !!auth.app.options.apiKey
  } catch {
    return false
  }
}

// ============ AUTH ============

export async function firebaseRegister(email: string, password: string): Promise<FirebaseUser> {
  const result = await createUserWithEmailAndPassword(auth, email, password)
  return result.user
}

export async function firebaseLogin(email: string, password: string): Promise<FirebaseUser> {
  const result = await signInWithEmailAndPassword(auth, email, password)
  return result.user
}

export async function firebaseLogout(): Promise<void> {
  await signOut(auth)
}

export function onAuthChange(callback: (user: FirebaseUser | null) => void) {
  return onAuthStateChanged(auth, callback)
}

// ============ FIRESTORE USER PROFILE ============

export async function createUserProfile(uid: string, data: Omit<UserProfile, 'id'>): Promise<void> {
  await setDoc(doc(db, 'users', uid), { ...data, id: uid })
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const snap = await getDoc(doc(db, 'users', uid))
  if (snap.exists()) {
    return snap.data() as UserProfile
  }
  return null
}

export async function updateUserProfile(uid: string, updates: Partial<UserProfile>): Promise<void> {
  await updateDoc(doc(db, 'users', uid), updates as any)
}

export async function findUserByUsername(username: string): Promise<UserProfile | null> {
  const q = query(collection(db, 'users'), where('username', '==', username))
  const snap = await getDocs(q)
  if (!snap.empty) {
    return snap.docs[0].data() as UserProfile
  }
  return null
}

// ============ TRANSACTIONS ============

export async function addFirebaseTransaction(
  uid: string,
  accountId: string,
  transaction: Transaction,
  updatedAccounts: BankAccount[]
): Promise<void> {
  const userRef = doc(db, 'users', uid)
  const userSnap = await getDoc(userRef)
  if (!userSnap.exists()) return

  const userData = userSnap.data() as UserProfile
  const updatedTransactions = [transaction, ...userData.transactions]

  await updateDoc(userRef, {
    accounts: updatedAccounts,
    transactions: updatedTransactions,
  })
}

// ============ FULL SYNC ============

/**
 * Save entire user profile to Firestore (for bulk updates)
 */
export async function syncUserToFirebase(user: UserProfile): Promise<void> {
  await setDoc(doc(db, 'users', user.id), user)
}

/**
 * Load user profile from Firestore
 */
export async function loadUserFromFirebase(uid: string): Promise<UserProfile | null> {
  return getUserProfile(uid)
}
