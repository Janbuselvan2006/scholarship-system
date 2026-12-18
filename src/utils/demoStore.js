import { SAMPLE_SCHOLARSHIPS } from "./constants";

// LocalStorage keys used only when Firebase (.env) is not configured
const KEYS = {
  USERS: "demo_scholarship_users",
  SESSION: "demo_scholarship_session",
  SCHOLARSHIPS: "demo_scholarship_list",
  APPLICATIONS: "demo_scholarship_applications",
  BANNERS: "demo_scholarship_banners",
};

export const DEFAULT_BANNERS = [
  {
    id: "banner-1",
    title: "National Merit STEM Scholarship 2026–27",
    subtitle: "For Undergraduate Engineering, Science & STEM Students",
    awardText: "Financial Support of Up to INR 75,000",
    imageUrl:
      "https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=900&q=80",
    scholarshipId: "demo-schol-1",
  },
  {
    id: "banner-2",
    title: "Pragati Scholarship for Girls in Tech",
    subtitle: "Empowering Women in Degree & Diploma Technical Courses",
    awardText: "Annual Support of INR 50,000",
    imageUrl:
      "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=900&q=80",
    scholarshipId: "demo-schol-2",
  },
  {
    id: "banner-3",
    title: "Future Tech Innovators Fellowship",
    subtitle: "Rolling Merit Award for B.Tech & M.Tech Scholars",
    awardText: "Merit Fellowship of Up to INR 1,00,000",
    imageUrl:
      "https://images.unsplash.com/photo-1517486808906-6ca8b3f04846?auto=format&fit=crop&w=900&q=80",
    scholarshipId: "demo-schol-4",
  },
];

// Default dummy accounts for instant hackathon testing
const DEFAULT_DEMO_USERS = [
  {
    uid: "demo-student-1",
    name: "Aarav Sharma (Demo)",
    email: "student@demo.com",
    password: "123456",
    role: "student",
    dob: "2006-05-14",
    percentage: 86,
    familyIncome: 320000,
    category: "OBC",
    course: "B.Tech / B.E.",
    yearOfStudy: 2,
    state: "All India",
    gender: "All",
    disability: false,
    firstGenLearner: true,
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
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("demo-store-updated", { detail: { key } }));
  }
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
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setDemoSession(user) {
  if (!user) {
    localStorage.removeItem(KEYS.SESSION);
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

export function getDemoBanners() {
  return readList(KEYS.BANNERS, DEFAULT_BANNERS);
}

export function saveDemoBanners(list) {
  writeList(KEYS.BANNERS, list);
}
