import {
  Timestamp,
  addDoc,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "./firebase";

const COLLECTIONS = {
  USERS: "users",
  STUDENTS: "students",
  SCHOLARSHIPS: "scholarships",
  APPLICATIONS: "applications",
};

function requireDb() {
  if (!db) {
    throw new Error("Firestore is not initialized. Check your .env configuration.");
  }
  return db;
}

function mapDoc(snap) {
  return { id: snap.id, ...snap.data() };
}

function buildCollectionQuery(collectionName, options = {}) {
  const firestore = requireDb();
  const colRef = collection(firestore, collectionName);

  if (Array.isArray(options)) {
    return query(colRef, ...options);
  }

  const {
    filters = {},
    orderByField,
    orderDirection = "desc",
    limitCount,
    constraints = [],
  } = options;

  const queryConstraints = [];

  for (const [field, value] of Object.entries(filters)) {
    if (value !== undefined) {
      queryConstraints.push(where(field, "==", value));
    }
  }

  if (orderByField) {
    queryConstraints.push(orderBy(orderByField, orderDirection));
  }

  if (typeof limitCount === "number") {
    queryConstraints.push(limit(limitCount));
  }

  return query(colRef, ...queryConstraints, ...constraints);
}

async function createWithId(collectionName, id, data) {
  const firestore = requireDb();
  const ref = doc(firestore, collectionName, id);
  await setDoc(ref, data);
  return { id, ...data };
}

async function createWithAutoId(collectionName, data) {
  const firestore = requireDb();
  const ref = await addDoc(collection(firestore, collectionName), data);
  return { id: ref.id, ...data };
}

async function readById(collectionName, id) {
  const firestore = requireDb();
  const snap = await getDoc(doc(firestore, collectionName, id));
  return snap.exists() ? mapDoc(snap) : null;
}

async function updateById(collectionName, id, updates) {
  const firestore = requireDb();
  const payload = { ...updates, updatedAt: serverTimestamp() };
  await updateDoc(doc(firestore, collectionName, id), payload);
  return { id, ...payload };
}

async function deleteById(collectionName, id) {
  const firestore = requireDb();
  await deleteDoc(doc(firestore, collectionName, id));
}

async function listCollection(collectionName, options) {
  const q = buildCollectionQuery(collectionName, options);
  const snap = await getDocs(q);
  return snap.docs.map(mapDoc);
}

function listWithFilters(collectionName, filterKeys, options = {}) {
  if (Array.isArray(options)) {
    return listCollection(collectionName, options);
  }

  const { filters = {}, ...rest } = options;
  const extracted = {};
  const remaining = { ...rest };

  for (const key of filterKeys) {
    if (key in remaining) {
      extracted[key] = remaining[key];
      delete remaining[key];
    }
  }

  return listCollection(collectionName, {
    ...remaining,
    filters: { ...extracted, ...filters },
  });
}

// ----------------
// users/{uid}
// ----------------

/** Create or overwrite a user document keyed by Auth UID. */
export async function createUser(uid, data) {
  return createWithId(COLLECTIONS.USERS, uid, {
    role: "student",
    ...data,
    createdAt: data.createdAt ?? serverTimestamp(),
  });
}

/** Read a single user document by UID, or null if missing. */
export async function getUser(uid) {
  return readById(COLLECTIONS.USERS, uid);
}

/** Update fields on users/{uid}. */
export async function updateUser(uid, updates) {
  return updateById(COLLECTIONS.USERS, uid, updates);
}

/** List users, optionally filtered by role or Firestore QueryConstraints. */
export async function listUsers(options = {}) {
  return listWithFilters(COLLECTIONS.USERS, ["role"], options);
}

// ----------------
// students/{uid}
// ----------------

/** Create a student profile document keyed by Auth UID. */
export async function createStudent(uid, data) {
  return createWithId(COLLECTIONS.STUDENTS, uid, {
    ...data,
    createdAt: data.createdAt ?? serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

/** Read a single student profile by UID, or null if missing. */
export async function getStudent(uid) {
  return readById(COLLECTIONS.STUDENTS, uid);
}

/** Update fields on students/{uid}. */
export async function updateStudent(uid, updates) {
  return updateById(COLLECTIONS.STUDENTS, uid, updates);
}

/** List student profiles with optional category/course/state filters. */
export async function listStudents(options = {}) {
  return listWithFilters(
    COLLECTIONS.STUDENTS,
    ["category", "course", "state"],
    options
  );
}

// ----------------
// scholarships/{id}
// ----------------

/** Create a new scholarship with an auto-generated ID. */
export async function createScholarship(data) {
  return createWithAutoId(COLLECTIONS.SCHOLARSHIPS, {
    requiredDocs: [],
    rules: [],
    active: true,
    ...data,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

/** Read a single scholarship by ID, or null if missing. */
export async function getScholarship(id) {
  return readById(COLLECTIONS.SCHOLARSHIPS, id);
}

/** Update fields on scholarships/{id}. */
export async function updateScholarship(id, updates) {
  return updateById(COLLECTIONS.SCHOLARSHIPS, id, updates);
}

/** Delete a scholarship document by ID. */
export async function deleteScholarship(id) {
  return deleteById(COLLECTIONS.SCHOLARSHIPS, id);
}

/** List scholarships, optionally restricting to active === true. */
export async function listScholarships(options = {}) {
  if (!Array.isArray(options) && options.activeOnly) {
    const { activeOnly: _activeOnly, ...rest } = options;
    return listWithFilters(COLLECTIONS.SCHOLARSHIPS, ["active"], {
      ...rest,
      active: true,
    });
  }
  return listWithFilters(COLLECTIONS.SCHOLARSHIPS, ["active"], options);
}

// ----------------
// applications/{id}
// ----------------

/** Submit a new scholarship application and initialize its status history. */
export async function createApplication(data) {
  const initialStatus = data.status || "SUBMITTED";
  // Firestore forbids serverTimestamp() inside arrays, so history entries use Timestamp.now().
  const initialHistory = data.history ?? [
    {
      status: initialStatus,
      note: "Application submitted",
      by: data.studentId ?? null,
      changedAt: Timestamp.now(),
    },
  ];

  return createWithAutoId(COLLECTIONS.APPLICATIONS, {
    documents: [],
    ...data,
    status: initialStatus,
    submittedAt: data.submittedAt ?? serverTimestamp(),
    history: initialHistory,
  });
}

/** Read a single application by ID, or null if missing. */
export async function getApplication(id) {
  return readById(COLLECTIONS.APPLICATIONS, id);
}

/** Update an application and append to history[] when status changes. */
export async function updateApplication(id, updates, historyEntry) {
  const payload = { ...updates };

  if (updates.status && updates.history === undefined) {
    payload.history = arrayUnion({
      status: updates.status,
      ...(historyEntry || {}),
      changedAt: Timestamp.now(),
    });
  }

  return updateById(COLLECTIONS.APPLICATIONS, id, payload);
}

/** List applications with optional studentId, scholarshipId, or status filters. */
export async function listApplications(options = {}) {
  return listWithFilters(
    COLLECTIONS.APPLICATIONS,
    ["studentId", "scholarshipId", "status"],
    options
  );
}
