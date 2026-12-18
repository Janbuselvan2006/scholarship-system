import { createContext, useContext, useEffect, useState } from "react";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { auth, db, isFirebaseConfigured } from "../firebase/config";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  // Load user's Firestore profile document
  async function loadUserProfile(uid) {
    const snap = await getDoc(doc(db, "users", uid));
    if (snap.exists()) {
      setProfile(snap.data());
    } else {
      setProfile(null);
    }
  }

  // Listen for Firebase Auth login/logout changes
  useEffect(() => {
    if (!isFirebaseConfigured) {
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        await loadUserProfile(firebaseUser.uid);
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Register a new user and save their role & profile in Firestore
  async function register({ name, email, password, role = "student" }) {
    if (!isFirebaseConfigured || !auth || !db) {
      throw new Error("Firebase is not configured yet. Add your keys in .env first.");
    }
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    const newProfile = {
      uid: cred.user.uid,
      name,
      email,
      role, // "student" or "admin"
      marks: "",
      familyIncome: "",
      category: "",
      course: "",
      institution: "",
      phone: "",
      createdAt: serverTimestamp(),
    };
    await setDoc(doc(db, "users", cred.user.uid), newProfile);
    setProfile(newProfile);
    return cred.user;
  }

  // Sign in an existing user
  async function login(email, password) {
    if (!isFirebaseConfigured || !auth) {
      throw new Error("Firebase is not configured yet. Add your keys in .env first.");
    }
    const cred = await signInWithEmailAndPassword(auth, email, password);
    await loadUserProfile(cred.user.uid);
    return cred.user;
  }

  // Sign out
  async function logout() {
    if (auth) {
      await signOut(auth);
    }
    setProfile(null);
  }

  // Re-fetch profile after the student updates their details
  async function refreshProfile() {
    if (user) {
      await loadUserProfile(user.uid);
    }
  }

  const value = {
    user,
    profile,
    loading,
    register,
    login,
    logout,
    refreshProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
