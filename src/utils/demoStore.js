import { SAMPLE_SCHOLARSHIPS } from "./constants";

// LocalStorage keys used only when Firebase (.env) is not configured
const KEYS = {
  USERS: "demo_scholarship_users",
  SESSION: "demo_scholarship_session",
  SCHOLARSHIPS: "demo_scholarship_list",
  APPLICATIONS: "demo_scholarship_applications",
};

// Default dummy accounts for instant hackathon testing
const DEFAULT_DEMO_USERS = [
  {
    uid: "demo-student-1",
    name: "Aarav Sharma (Demo)",
    email: "student@demo.com",
    password: "123456",
    role: "student",
    marks: 86,
    familyIncome: 320000,
    category: "OBC",
    course: "B.Tech / B.E.",
    state: "All India",
    gender: "All",
    savedScholarships: [],
    institution: "Demo Institute of Technology",
    phone: "9876543210",
  },
  {
    uid: "demo-admin-1",
    name: "Admin Reviewer (Demo)",
    email: "admin@demo.com",
    password: "123456",
    role: "admin",
    marks: "",
    familyIncome: "",
    category: "",
    course: "",
    institution: "",
    phone: "",
  },
];

export function readList(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      localStorage.setItem(key, JSON.stringify(fallback));
      return fallback;
    }
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function writeList(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

export function getDemoUsers() {
  return readList(KEYS.USERS, DEFAULT_DEMO_USERS);
}

export function saveDemoUsers(users) {
  writeList(KEYS.USERS, users);
}

export function getDemoSession() {
  try {
    const raw = localStorage.getItem(KEYS.SESSION);
    if (raw === null) {
      const defaultStudent = getDemoUsers().find((u) => u.role === "student") || null;
      if (defaultStudent) {
        localStorage.setItem(KEYS.SESSION, JSON.stringify(defaultStudent));
      }
      return defaultStudent;
    }
    if (raw === "logged_out") {
      return null;
    }
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function setDemoSession(user) {
  if (!user) {
    localStorage.setItem(KEYS.SESSION, "logged_out");
  } else {
    localStorage.setItem(KEYS.SESSION, JSON.stringify(user));
  }
}

export function getDemoScholarships() {
  const initial = SAMPLE_SCHOLARSHIPS.map((s, idx) => ({
    ...s,
    id: `demo-schol-${idx + 1}`,
  }));
  return readList(KEYS.SCHOLARSHIPS, initial);
}

export function saveDemoScholarships(list) {
  writeList(KEYS.SCHOLARSHIPS, list);
}

export function getDemoApplications() {
  return readList(KEYS.APPLICATIONS, []);
}

export function saveDemoApplications(list) {
  writeList(KEYS.APPLICATIONS, list);
}
