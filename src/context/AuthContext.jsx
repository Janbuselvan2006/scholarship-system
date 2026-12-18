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
import { createStudent, createUser, getStudent, getUser } from "../lib/db";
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

function buildEmptyStudentProfile(firebaseUser, name = "") {
  return {
    name: name || firebaseUser.displayName || "",
    dob: "",
    gender: "All",
    category: "",
    course: "",
    yearOfStudy: "",
    percentage: "",
    familyIncome: "",
    state: "All India",
    disability: false,
    firstGenLearner: false,
    savedScholarships: [],
  };
}

async function ensureAccountDocs(firebaseUser, { name = "", role = "student" } = {}) {
  let userDoc = await getUser(firebaseUser.uid);
  const resolvedRole = userDoc?.role || role;

  if (!userDoc) {
    userDoc = await createUser(firebaseUser.uid, {
      uid: firebaseUser.uid,
      email: firebaseUser.email || "",
      name: name || firebaseUser.displayName || "",
      role: resolvedRole,
    });
  }

  if (resolvedRole === "student") {
    const existingStudent = await getStudent(firebaseUser.uid);
    if (!existingStudent) {
      await createStudent(firebaseUser.uid, buildEmptyStudentProfile(firebaseUser, name));
    }
  }
}

/**
 * Create a new email/password user and store users/{uid} (and students/{uid} for students).
 */
export async function registerUser(email, password, name, role = "student") {
  ensureConfigured({ requireDb: true });
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  if (name) {
    await updateProfile(cred.user, { displayName: name });
  }
  await ensureAccountDocs(cred.user, { name, role });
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
 * Sign in with Google popup and initialize users/{uid} + students/{uid} on first login.
 */
export async function loginWithGoogle() {
  ensureConfigured({ requireDb: true });
  const cred = await signInWithPopup(auth, googleProvider);
  await ensureAccountDocs(cred.user, { role: "student" });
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
  const [userDoc, setUserDoc] = useState(null);
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);

  // Load user & student profile from Firestore or localStorage demo store
  async function loadUserProfile(uid) {
    if (!isFirebaseConfigured) {
      const found = getDemoUsers().find((u) => u.uid === uid) || null;
      setUserDoc(found);
      setStudent(found?.role === "student" ? found : null);
      return;
    }

    const loadedUser = await getUser(uid);
    if (!loadedUser) {
      // Avoid overwriting locally initialized state during registration/first Google login
      setUserDoc((prev) => (prev?.uid === uid ? prev : null));
      setStudent((prev) => (prev?.id === uid ? prev : null));
      return;
    }

    setUserDoc(loadedUser);
    if (loadedUser.role === "student") {
      const loadedStudent = await getStudent(uid);
      setStudent((prev) => loadedStudent ?? (prev?.id === uid ? prev : null));
    } else {
      setStudent(null);
    }
  }

  // Listen for Firebase Auth login/logout changes (or restore demo session)
  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      const session = getDemoSession();
      if (session) {
        const fresh = getDemoUsers().find((u) => u.uid === session.uid) || session;
        setUser({ uid: fresh.uid, email: fresh.email });
        setUserDoc(fresh);
        setStudent(fresh.role === "student" ? fresh : null);
      }
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        await loadUserProfile(firebaseUser.uid);
      } else {
        setUserDoc(null);
        setStudent(null);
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
        dob: "",
        percentage: "",
        familyIncome: "",
        category: "",
        course: "",
        yearOfStudy: "",
        state: "All India",
        gender: "All",
        disability: false,
        firstGenLearner: false,
        savedScholarships: [],
        institution: "",
        phone: "",
      };
      saveDemoUsers([...users, newProfile]);
      setDemoSession(newProfile);
      setUser({ uid: newProfile.uid, email: newProfile.email });
      setUserDoc(newProfile);
      setStudent(role === "student" ? newProfile : null);
      return newProfile;
    }

    const firebaseUser = await registerUser(email, password, name, role);
    await loadUserProfile(firebaseUser.uid);
    return firebaseUser;
  }

  // Object-parameter wrapper kept for convenience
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
      setUserDoc(match);
      setStudent(match.role === "student" ? match : null);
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
      setUserDoc(null);
      setStudent(null);
      return;
    }
    await logout();
    setUserDoc(null);
    setStudent(null);
  }

  // Re-fetch profile after the student updates their details
  async function refreshProfile() {
    if (user) {
      await loadUserProfile(user.uid);
    }
  }

  const profile = userDoc ? { ...userDoc, ...(student || {}) } : null;

  const value = {
    user,
    role: userDoc?.role ?? null,
    userDoc,
    student,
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
