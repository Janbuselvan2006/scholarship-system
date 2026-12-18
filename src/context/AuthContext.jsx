import { createContext, useContext, useEffect, useState } from "react";
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from "firebase/auth";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { auth, db, isFirebaseConfigured } from "../lib/firebase";

const AuthContext = createContext(null);
const googleProvider = new GoogleAuthProvider();

function ensureConfigured({ requireDb = false } = {}) {
  if (!isFirebaseConfigured || !auth || (requireDb && !db)) {
    throw new Error("Firebase is not configured yet. Add your keys in .env first.");
  }
}

function buildUserProfile(firebaseUser, { name = "", role = "student" } = {}) {
  return {
    uid: firebaseUser.uid,
    name: name || firebaseUser.displayName || "",
    email: firebaseUser.email || "",
    role, // "student" or "admin"
    marks: "",
    familyIncome: "",
    category: "",
    course: "",
    institution: "",
    phone: "",
    createdAt: serverTimestamp(),
  };
}

/**
 * Create a new email/password user and store users/{uid} in Firestore with role "student".
 */
export async function registerUser(email, password, name, role = "student") {
  ensureConfigured({ requireDb: true });
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  if (name) {
    await updateProfile(cred.user, { displayName: name });
  }
  const newProfile = buildUserProfile(cred.user, { name, role });
  await setDoc(doc(db, "users", cred.user.uid), newProfile);
  return cred.user;
}

/**
 * Sign in an existing user with email and password.
 */
export async function loginUser(email, password) {
  ensureConfigured();
  const cred = await signInWithEmailAndPassword(auth, email, password);
  return cred.user;
}

/**
 * Sign in with Google popup and create users/{uid} with role "student" on first login.
 */
export async function loginWithGoogle() {
  ensureConfigured({ requireDb: true });
  const cred = await signInWithPopup(auth, googleProvider);
  const userRef = doc(db, "users", cred.user.uid);
  const snap = await getDoc(userRef);

  if (!snap.exists()) {
    await setDoc(userRef, buildUserProfile(cred.user, { role: "student" }));
  }

  return cred.user;
}

/**
 * Sign out the current user.
 */
export async function logout() {
  if (auth) {
    await signOut(auth);
  }
}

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
      // Avoid overwriting a profile just set locally during registration/first Google login
      setProfile((prev) => (prev?.uid === uid ? prev : null));
    }
  }

  // Listen for Firebase Auth login/logout changes
  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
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

  async function handleRegisterUser(email, password, name, role = "student") {
    const firebaseUser = await registerUser(email, password, name, role);
    await loadUserProfile(firebaseUser.uid);
    return firebaseUser;
  }

  // Object-parameter wrapper kept for existing pages like Register.jsx
  async function register({ name, email, password, role = "student" }) {
    return handleRegisterUser(email, password, name, role);
  }

  async function handleLoginUser(email, password) {
    const firebaseUser = await loginUser(email, password);
    await loadUserProfile(firebaseUser.uid);
    return firebaseUser;
  }

  async function handleLoginWithGoogle() {
    const firebaseUser = await loginWithGoogle();
    await loadUserProfile(firebaseUser.uid);
    return firebaseUser;
  }

  async function handleLogout() {
    await logout();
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
    role: profile?.role ?? null,
    profile,
    loading,
    registerUser: handleRegisterUser,
    loginUser: handleLoginUser,
    loginWithGoogle: handleLoginWithGoogle,
    logout: handleLogout,
    register,
    login: handleLoginUser,
    refreshProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
