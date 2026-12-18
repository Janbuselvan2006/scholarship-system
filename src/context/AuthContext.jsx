import { createContext, useContext, useEffect, useState } from "react";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { auth, db, isFirebaseConfigured } from "../firebase/config";
import {
  getDemoSession,
  getDemoUsers,
  saveDemoUsers,
  setDemoSession,
} from "../utils/demoStore";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  // Load user's profile from Firestore or localStorage demo store
  async function loadUserProfile(uid) {
    if (!isFirebaseConfigured) {
      const found = getDemoUsers().find((u) => u.uid === uid) || null;
      setProfile(found);
      return;
    }
    const snap = await getDoc(doc(db, "users", uid));
    setProfile(snap.exists() ? snap.data() : null);
  }

  // Listen for Firebase Auth login/logout changes (or restore demo session)
  useEffect(() => {
    if (!isFirebaseConfigured) {
      const session = getDemoSession();
      if (session) {
        const fresh = getDemoUsers().find((u) => u.uid === session.uid) || session;
        setUser({ uid: fresh.uid, email: fresh.email });
        setProfile(fresh);
      }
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

  // Register a new user and save their role & profile
  async function register({ name, email, password, role = "student" }) {
    if (!isFirebaseConfigured) {
      const users = getDemoUsers();
      if (users.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
        throw new Error("An account with this email already exists in Demo Mode.");
      }
      const newProfile = {
        uid: `demo-${Date.now()}`,
        name,
        email,
        password,
        role,
        marks: "",
        familyIncome: "",
        category: "",
        course: "",
        institution: "",
        phone: "",
      };
      saveDemoUsers([...users, newProfile]);
      setDemoSession(newProfile);
      setUser({ uid: newProfile.uid, email: newProfile.email });
      setProfile(newProfile);
      return newProfile;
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
    if (!isFirebaseConfigured) {
      const match = getDemoUsers().find(
        (u) =>
          u.email.toLowerCase() === email.trim().toLowerCase() &&
          u.password === password
      );
      if (!match) {
        throw new Error(
          "Invalid demo credentials. Try student@demo.com / 123456 or admin@demo.com / 123456."
        );
      }
      setDemoSession(match);
      setUser({ uid: match.uid, email: match.email });
      setProfile(match);
      return match;
    }

    const cred = await signInWithEmailAndPassword(auth, email, password);
    await loadUserProfile(cred.user.uid);
    return cred.user;
  }

  // Sign out
  async function logout() {
    if (!isFirebaseConfigured) {
      setDemoSession(null);
      setUser(null);
      setProfile(null);
      return;
    }
    await signOut(auth);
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
