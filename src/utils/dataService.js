import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
} from "firebase/firestore";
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
import { db, isFirebaseConfigured } from "../lib/firebase";
import { uploadToCloudinary } from "./cloudinary";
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
 * Unified data service: delegates to src/lib/db.js (Firestore + onSnapshot) when
 * configured, and falls back to localStorage Demo Mode when .env is missing.
 */

function subscribeDemoStore(getter, callback) {
  callback(getter());
  const handler = () => callback(getter());
  window.addEventListener("demo-store-updated", handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener("demo-store-updated", handler);
    window.removeEventListener("storage", handler);
  };
}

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

export function subscribeScholarships(callback, onError) {
  if (!isFirebaseConfigured) {
    return subscribeDemoStore(getDemoScholarships, callback);
  }
  return onSnapshot(
    collection(db, "scholarships"),
    (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      callback(list);
    },
    (err) => {
      onError?.(err);
    }
  );
}

export async function getScholarshipById(id) {
  if (!isFirebaseConfigured) {
    return getDemoScholarships().find((s) => s.id === id) || null;
  }
  return getScholarship(id);
}

export function subscribeScholarshipById(id, callback, onError) {
  if (!isFirebaseConfigured) {
    return subscribeDemoStore(
      () => getDemoScholarships().find((s) => s.id === id) || null,
      callback
    );
  }
  return onSnapshot(
    doc(db, "scholarships", id),
    (snap) => {
      callback(snap.exists() ? { id: snap.id, ...snap.data() } : null);
    },
    (err) => onError?.(err)
  );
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

/**
 * Deletes a scholarship and clears any stale links to it in banners (and demo saved lists).
 */
export async function deleteScholarship(id) {
  if (!isFirebaseConfigured) {
    saveDemoScholarships(getDemoScholarships().filter((s) => s.id !== id));
    // Clean up savedScholarships & banners in Demo Mode so deletions reflect everywhere
    const users = getDemoUsers().map((u) =>
      Array.isArray(u.savedScholarships)
        ? { ...u, savedScholarships: u.savedScholarships.filter((sid) => sid !== id) }
        : u
    );
    saveDemoUsers(users);

    const banners = getDemoBanners().map((b) =>
      b.scholarshipId === id ? { ...b, scholarshipId: "" } : b
    );
    saveDemoBanners(banners);
    return;
  }

  await deleteScholarshipDoc(id);

  // Unlink deleted scholarship from any banner slide cleanly
  try {
    const bannerSnap = await getDoc(doc(db, "settings", "banners"));
    if (bannerSnap.exists() && Array.isArray(bannerSnap.data().slides)) {
      const cleaned = bannerSnap
        .data()
        .slides.map((s) => (s.scholarshipId === id ? { ...s, scholarshipId: "" } : s));
      await setDoc(doc(db, "settings", "banners"), { slides: cleaned });
    }
  } catch {
    // Non-fatal if banner cleanup has no custom slides yet
  }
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

function sortAppsNewest(list, isDemo) {
  if (isDemo) {
    return [...list].sort(
      (a, b) => (b.submittedAtMs || b.appliedAtMs || 0) - (a.submittedAtMs || a.appliedAtMs || 0)
    );
  }
  return [...list].sort((a, b) => getAppTimestampSeconds(b) - getAppTimestampSeconds(a));
}

export async function getStudentApplications(studentId) {
  if (!isFirebaseConfigured) {
    return sortAppsNewest(
      getDemoApplications().filter((a) => a.studentId === studentId),
      true
    );
  }
  const list = await listApplications({ studentId });
  return sortAppsNewest(list, false);
}

export function subscribeStudentApplications(studentId, callback, onError) {
  if (!isFirebaseConfigured) {
    return subscribeDemoStore(
      () =>
        sortAppsNewest(
          getDemoApplications().filter((a) => a.studentId === studentId),
          true
        ),
      callback
    );
  }
  const q = query(collection(db, "applications"), where("studentId", "==", studentId));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      callback(sortAppsNewest(list, false));
    },
    (err) => onError?.(err)
  );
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
    return sortAppsNewest(getDemoApplications(), true);
  }
  const list = await listApplications();
  return sortAppsNewest(list, false);
}

export function subscribeAllApplications(callback, onError) {
  if (!isFirebaseConfigured) {
    return subscribeDemoStore(() => sortAppsNewest(getDemoApplications(), true), callback);
  }
  return onSnapshot(
    collection(db, "applications"),
    (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      callback(sortAppsNewest(list, false));
    },
    (err) => onError?.(err)
  );
}

export async function deleteApplication(appId) {
  if (!isFirebaseConfigured) {
    saveDemoApplications(getDemoApplications().filter((a) => a.id !== appId));
    return;
  }
  await deleteDoc(doc(db, "applications", appId));
}

export async function uploadDocument(userId, scholarshipId, file, onProgress) {
  const url = await uploadToCloudinary(
    file,
    `scholarships/documents/${userId}/${scholarshipId}`,
    onProgress
  );
  return {
    name: file.name,
    url,
    uploadedAt: new Date().toISOString(),
  };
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

export function subscribeBanners(callback, onError) {
  if (!isFirebaseConfigured) {
    return subscribeDemoStore(getDemoBanners, callback);
  }
  return onSnapshot(
    doc(db, "settings", "banners"),
    (snap) => {
      if (snap.exists() && Array.isArray(snap.data().slides) && snap.data().slides.length > 0) {
        callback(snap.data().slides);
      } else {
        callback(DEFAULT_BANNERS);
      }
    },
    (err) => {
      onError?.(err);
      callback(DEFAULT_BANNERS);
    }
  );
}

export async function saveBanners(slides) {
  if (!isFirebaseConfigured) {
    saveDemoBanners(slides);
    return;
  }
  await setDoc(doc(db, "settings", "banners"), { slides });
}

export function uploadBannerImage(file, onProgress) {
  return uploadToCloudinary(file, "scholarships/banners", onProgress);
}
