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
import {
  getDemoSession,
  getDemoUsers,
  saveDemoUsers,
  setDemoSession,
} from "../utils/demoStore";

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
    state: "All India",
    gender: "All",
    savedScholarships: [],
    institution: "",
    phone: "",
    createdAt: serverTimestamp(),
  };
}

/**
 * Create a new email/password user and store users/{uid} in Firestore.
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

  // Load user's profile from Firestore or localStorage demo store
  async function loadUserProfile(uid) {
    if (!isFirebaseConfigured) {
      const found = getDemoUsers().find((u) => u.uid === uid) || null;
      setProfile(found);
      return;
    }
    const snap = await getDoc(doc(db, "users", uid));
    if (snap.exists()) {
      setProfile(snap.data());
    } else {
      // Avoid overwriting a profile just set locally during registration/first Google login
      setProfile((prev) => (prev?.uid === uid ? prev : null));
    }
  }

  // Listen for Firebase Auth login/logout changes (or restore demo session)
  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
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

  async function handleRegisterUser(email, password, name, role = "student") {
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
        state: "All India",
        gender: "All",
        savedScholarships: [],
        institution: "",
        phone: "",
      };
      saveDemoUsers([...users, newProfile]);
      setDemoSession(newProfile);
      setUser({ uid: newProfile.uid, email: newProfile.email });
      setProfile(newProfile);
      return newProfile;
    }

    const firebaseUser = await registerUser(email, password, name, role);
    await loadUserProfile(firebaseUser.uid);
    return firebaseUser;
  }

  // Object-parameter wrapper kept for pages like Register.jsx
  async function register({ name, email, password, role = "student" }) {
    return handleRegisterUser(email, password, name, role);
  }

  async function handleLoginUser(email, password) {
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

    const firebaseUser = await loginUser(email, password);
    await loadUserProfile(firebaseUser.uid);
    return firebaseUser;
  }

  async function handleLoginWithGoogle() {
    if (!isFirebaseConfigured) {
      throw new Error(
        "Google Sign-In requires Firebase credentials in .env. Use Demo Login below or add .env."
      );
    }
    const firebaseUser = await loginWithGoogle();
    await loadUserProfile(firebaseUser.uid);
    return firebaseUser;
  }

  async function handleLogout() {
    if (!isFirebaseConfigured) {
      setDemoSession(null);
      setUser(null);
      setProfile(null);
      return;
    }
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
