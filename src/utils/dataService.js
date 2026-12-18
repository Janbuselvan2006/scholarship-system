import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { getDownloadURL, ref, uploadBytesResumable } from "firebase/storage";
import { db, isFirebaseConfigured, storage } from "../firebase/config";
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
 * Unified data layer: uses Firebase Firestore/Storage when configured,
 * and falls back to localStorage Demo Mode when .env is missing.
 */

export async function saveUserProfile(uid, updates) {
  if (!isFirebaseConfigured) {
    const users = getDemoUsers();
    const updated = users.map((u) => (u.uid === uid ? { ...u, ...updates } : u));
    saveDemoUsers(updated);
    return;
  }
  await setDoc(doc(db, "users", uid), updates, { merge: true });
}

export async function toggleSavedScholarship(uid, currentSaved = [], scholarshipId) {
  const exists = currentSaved.includes(scholarshipId);
  const nextSaved = exists
    ? currentSaved.filter((id) => id !== scholarshipId)
    : [...currentSaved, scholarshipId];
  await saveUserProfile(uid, { savedScholarships: nextSaved });
  return nextSaved;
}

export async function getScholarships() {
  if (!isFirebaseConfigured) {
    return getDemoScholarships();
  }
  const snap = await getDocs(collection(db, "scholarships"));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function getScholarshipById(id) {
  if (!isFirebaseConfigured) {
    return getDemoScholarships().find((s) => s.id === id) || null;
  }
  const snap = await getDoc(doc(db, "scholarships", id));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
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
    await updateDoc(doc(db, "scholarships", id), data);
  } else {
    await addDoc(collection(db, "scholarships"), {
      ...data,
      createdAt: serverTimestamp(),
    });
  }
}

export async function deleteScholarship(id) {
  if (!isFirebaseConfigured) {
    saveDemoScholarships(getDemoScholarships().filter((s) => s.id !== id));
    return;
  }
  await deleteDoc(doc(db, "scholarships", id));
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
    await addDoc(collection(db, "scholarships"), {
      ...sample,
      createdAt: serverTimestamp(),
    });
  }
}

export async function getStudentApplications(studentId) {
  if (!isFirebaseConfigured) {
    return getDemoApplications()
      .filter((a) => a.studentId === studentId)
      .sort((a, b) => (b.appliedAtMs || 0) - (a.appliedAtMs || 0));
  }
  const q = query(collection(db, "applications"), where("studentId", "==", studentId));
  const snap = await getDocs(q);
  const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  return list.sort((a, b) => (b.appliedAt?.seconds || 0) - (a.appliedAt?.seconds || 0));
}

export async function hasAppliedToScholarship(studentId, scholarshipId) {
  if (!isFirebaseConfigured) {
    return getDemoApplications().some(
      (a) => a.studentId === studentId && a.scholarshipId === scholarshipId
    );
  }
  const existing = await getDocs(
    query(
      collection(db, "applications"),
      where("studentId", "==", studentId),
      where("scholarshipId", "==", scholarshipId)
    )
  );
  return !existing.empty;
}

export async function getAllApplications() {
  if (!isFirebaseConfigured) {
    return getDemoApplications().sort(
      (a, b) => (b.appliedAtMs || 0) - (a.appliedAtMs || 0)
    );
  }
  const snap = await getDocs(collection(db, "applications"));
  const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  return list.sort((a, b) => (b.appliedAt?.seconds || 0) - (a.appliedAt?.seconds || 0));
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

  const storagePath = `applications/${userId}/${scholarshipId}/${Date.now()}_${file.name}`;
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
      appliedAtMs: Date.now(),
      appliedAtFormatted: new Date().toLocaleDateString(),
    };
    saveDemoApplications([record, ...list]);
    return;
  }
  await addDoc(collection(db, "applications"), {
    ...applicationData,
    appliedAt: serverTimestamp(),
    reviewedAt: null,
  });
}

export async function reviewApplication(appId, status, adminRemarks) {
  if (!isFirebaseConfigured) {
    const updated = getDemoApplications().map((app) =>
      app.id === appId
        ? { ...app, status, adminRemarks, reviewedAtMs: Date.now() }
        : app
    );
    saveDemoApplications(updated);
    return;
  }
  await updateDoc(doc(db, "applications", appId), {
    status,
    adminRemarks,
    reviewedAt: serverTimestamp(),
  });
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
