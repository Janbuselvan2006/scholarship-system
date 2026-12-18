import { serverTimestamp } from "firebase/firestore";
import { getDownloadURL, ref, uploadBytesResumable } from "firebase/storage";
import {
  createApplication,
  createScholarship,
  createStudent,
  deleteScholarship as deleteScholarshipDoc,
  getScholarship,
  getStudent,
  listApplications,
  listScholarships,
  updateApplication,
  updateScholarship,
  updateStudent,
} from "../lib/db";
import { isFirebaseConfigured, storage } from "../lib/firebase";
import { SAMPLE_SCHOLARSHIPS } from "./constants";
import {
  DEFAULT_BANNERS,
  getDemoApplications,
  getDemoBanners,
  getDemoScholarships,
  getDemoUsers,
  saveDemoApplications,
  saveDemoBanners,
  saveDemoScholarships,
  saveDemoUsers,
} from "./demoStore";

/**
 * Unified data service: delegates to src/lib/db.js (Firestore + Storage) when
 * configured, and falls back to localStorage Demo Mode when .env is missing.
 */

export async function saveStudentProfile(uid, updates) {
  if (!isFirebaseConfigured) {
    const users = getDemoUsers();
    const updated = users.map((u) => (u.uid === uid ? { ...u, ...updates } : u));
    saveDemoUsers(updated);
    return;
  }

  const existing = await getStudent(uid);
  if (existing) {
    await updateStudent(uid, updates);
  } else {
    await createStudent(uid, updates);
  }
}

// Keep alias so callers using either name stay compatible
export const saveUserProfile = saveStudentProfile;

export async function toggleSavedScholarship(uid, currentSaved = [], scholarshipId) {
  const exists = currentSaved.includes(scholarshipId);
  const nextSaved = exists
    ? currentSaved.filter((id) => id !== scholarshipId)
    : [...currentSaved, scholarshipId];
  await saveStudentProfile(uid, { savedScholarships: nextSaved });
  return nextSaved;
}

export async function getScholarships() {
  if (!isFirebaseConfigured) {
    return getDemoScholarships();
  }
  return listScholarships();
}

export async function getScholarshipById(id) {
  if (!isFirebaseConfigured) {
    return getDemoScholarships().find((s) => s.id === id) || null;
  }
  return getScholarship(id);
}

export async function saveScholarship(id, data) {
  if (!isFirebaseConfigured) {
    const list = getDemoScholarships();
    if (id) {
      saveDemoScholarships(list.map((s) => (s.id === id ? { ...s, ...data } : s)));
    } else {
      saveDemoScholarships([{ ...data, id: `demo-schol-${Date.now()}` }, ...list]);
    }
    return;
  }
  if (id) {
    await updateScholarship(id, data);
  } else {
    await createScholarship(data);
  }
}

export async function deleteScholarship(id) {
  if (!isFirebaseConfigured) {
    saveDemoScholarships(getDemoScholarships().filter((s) => s.id !== id));
    return;
  }
  await deleteScholarshipDoc(id);
}

export async function seedSampleScholarships() {
  if (!isFirebaseConfigured) {
    const existing = getDemoScholarships();
    const seeded = SAMPLE_SCHOLARSHIPS.map((s, i) => ({
      ...s,
      id: `demo-schol-${Date.now()}-${i}`,
    }));
    saveDemoScholarships([...seeded, ...existing]);
    return;
  }
  for (const sample of SAMPLE_SCHOLARSHIPS) {
    await createScholarship(sample);
  }
}

function getAppTimestampSeconds(app) {
  return (app.submittedAt || app.appliedAt)?.seconds || 0;
}

export async function getStudentApplications(studentId) {
  if (!isFirebaseConfigured) {
    return getDemoApplications()
      .filter((a) => a.studentId === studentId)
      .sort((a, b) => (b.submittedAtMs || b.appliedAtMs || 0) - (a.submittedAtMs || a.appliedAtMs || 0));
  }
  const list = await listApplications({ studentId });
  return list.sort((a, b) => getAppTimestampSeconds(b) - getAppTimestampSeconds(a));
}

export async function hasAppliedToScholarship(studentId, scholarshipId) {
  if (!isFirebaseConfigured) {
    return getDemoApplications().some(
      (a) => a.studentId === studentId && a.scholarshipId === scholarshipId
    );
  }
  const existing = await listApplications({ studentId, scholarshipId });
  return existing.length > 0;
}

export async function getAllApplications() {
  if (!isFirebaseConfigured) {
    return getDemoApplications().sort(
      (a, b) => (b.submittedAtMs || b.appliedAtMs || 0) - (a.submittedAtMs || a.appliedAtMs || 0)
    );
  }
  const list = await listApplications();
  return list.sort((a, b) => getAppTimestampSeconds(b) - getAppTimestampSeconds(a));
}

export function uploadDocument(userId, scholarshipId, file, onProgress) {
  if (!isFirebaseConfigured) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        onProgress?.(100);
        resolve({
          name: file.name,
          url: reader.result,
          uploadedAt: new Date().toISOString(),
        });
      };
      reader.onerror = () => reject(new Error("Failed to read file in demo mode."));
      onProgress?.(40);
      reader.readAsDataURL(file);
    });
  }

  const storagePath = `documents/${userId}/${scholarshipId}/${Date.now()}_${file.name}`;
  const storageRef = ref(storage, storagePath);
  const task = uploadBytesResumable(storageRef, file);

  return new Promise((resolve, reject) => {
    task.on(
      "state_changed",
      (snapshot) => {
        const pct = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
        onProgress?.(pct);
      },
      (err) => reject(err),
      async () => {
        const url = await getDownloadURL(task.snapshot.ref);
        resolve({
          name: file.name,
          url,
          uploadedAt: new Date().toISOString(),
        });
      }
    );
  });
}

export async function submitApplication(applicationData) {
  if (!isFirebaseConfigured) {
    const list = getDemoApplications();
    const record = {
      ...applicationData,
      id: `demo-app-${Date.now()}`,
      submittedAtMs: Date.now(),
      submittedAtFormatted: new Date().toLocaleDateString(),
      history: [
        {
          status: applicationData.status || "SUBMITTED",
          note: "Application submitted",
          by: applicationData.studentId,
          changedAt: new Date().toISOString(),
        },
      ],
    };
    saveDemoApplications([record, ...list]);
    return record;
  }

  return createApplication(applicationData);
}

export async function reviewApplication(appId, status, adminRemarks, reviewedBy = "admin") {
  if (!isFirebaseConfigured) {
    const updated = getDemoApplications().map((app) => {
      if (app.id !== appId) return app;
      const history = [
        ...(app.history || []),
        {
          status,
          by: reviewedBy,
          note: adminRemarks || `Application ${status}`,
          changedAt: new Date().toISOString(),
        },
      ];
      return { ...app, status, adminRemarks, reviewedAtMs: Date.now(), history };
    });
    saveDemoApplications(updated);
    return;
  }

  await updateApplication(
    appId,
    {
      status,
      adminRemarks,
      reviewedAt: serverTimestamp(),
    },
    {
      by: reviewedBy,
      note: adminRemarks || `Application ${status}`,
    }
  );
}

export async function getBanners() {
  if (!isFirebaseConfigured) {
    return getDemoBanners();
  }
  const snap = await getDoc(doc(db, "settings", "banners"));
  if (snap.exists() && Array.isArray(snap.data().slides) && snap.data().slides.length > 0) {
    return snap.data().slides;
  }
  return DEFAULT_BANNERS;
}

export async function saveBanners(slides) {
  if (!isFirebaseConfigured) {
    saveDemoBanners(slides);
    return;
  }
  await setDoc(doc(db, "settings", "banners"), { slides });
}

export function uploadBannerImage(file, onProgress) {
  if (!isFirebaseConfigured) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        onProgress?.(100);
        resolve(reader.result);
      };
      reader.onerror = () => reject(new Error("Failed to read banner image."));
      onProgress?.(50);
      reader.readAsDataURL(file);
    });
  }

  const storageRef = ref(storage, `banners/${Date.now()}_${file.name}`);
  const task = uploadBytesResumable(storageRef, file);

  return new Promise((resolve, reject) => {
    task.on(
      "state_changed",
      (snapshot) => {
        const pct = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
        onProgress?.(pct);
      },
      (err) => reject(err),
      async () => {
        const url = await getDownloadURL(task.snapshot.ref);
        resolve(url);
      }
    );
  });
}
