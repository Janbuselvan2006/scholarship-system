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
import { auth, db, isFirebaseConfigured } from "../lib/firebase";
import { createStudent, createUser, getStudent, getUser } from "../lib/db";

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
    gender: "",
    category: "",
    course: "",
    yearOfStudy: "",
    percentage: "",
    familyIncome: "",
    state: "",
    disability: false,
    firstGenLearner: false,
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

  // Load users/{uid} and (for students) students/{uid}
  async function loadUserProfile(uid) {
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
      setStudent(loadedStudent);
    } else {
      setStudent(null);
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
        setUserDoc(null);
        setStudent(null);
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

  // Object-parameter wrapper kept for convenience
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
