import fs from "node:fs";
import path from "node:path";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { FieldValue, getFirestore } from "firebase-admin/firestore";

const SCHOLARSHIPS = [
  {
    id: "nsp-central-sector-csss",
    title: "NSP Central Sector Scheme of Scholarship (CSSS)",
    provider: "Ministry of Education (Govt. of India)",
    scholarshipType: "Government",
    statusTag: "Live",
    state: "All India",
    gender: "All",
    amount: 20000,
    deadline: "2027-03-31",
    description:
      "Central merit-cum-means scheme supporting top-performing Class 12 graduates pursuing regular undergraduate degrees.",
    requiredDocs: ["Latest Marksheet", "Income Certificate", "Aadhaar Card", "Bank Passbook"],
    rules: [
      { field: "percentage", op: ">=", value: 80, label: "Minimum 80% in Class 12", mandatory: true },
      { field: "familyIncome", op: "<=", value: 450000, label: "Annual income <= ₹4,50,000", mandatory: true },
      {
        field: "course",
        op: "in",
        value: ["B.Tech / B.E.", "B.Sc", "B.Com", "B.A", "Medical (MBBS)"],
        label: "Eligible regular UG degree",
        mandatory: true,
      },
    ],
    active: true,
  },
  {
    id: "aicte-pragati-girls",
    title: "AICTE Pragati Scholarship for Girls",
    provider: "AICTE (Ministry of Education)",
    scholarshipType: "Girls / Women",
    statusTag: "Live",
    state: "All India",
    gender: "Female",
    amount: 50000,
    deadline: "2027-02-28",
    description:
      "Encourages young women to pursue technical diploma and undergraduate engineering education across AICTE-approved institutions.",
    requiredDocs: ["Latest Marksheet", "Income Certificate", "Bonafide Certificate", "Aadhaar Card"],
    rules: [
      { field: "gender", op: "==", value: "Female", label: "Female applicants only", mandatory: true },
      { field: "percentage", op: ">=", value: 65, label: "Minimum 65% marks", mandatory: true },
      { field: "familyIncome", op: "<=", value: 800000, label: "Annual income <= ₹8,00,000", mandatory: true },
      {
        field: "course",
        op: "in",
        value: ["B.Tech / B.E.", "Diploma / Polytechnic"],
        label: "Technical degree or diploma",
        mandatory: true,
      },
    ],
    active: true,
  },
  {
    id: "aicte-saksham-pwd",
    title: "AICTE Saksham Scholarship for Differently-Abled Students",
    provider: "AICTE (Ministry of Education)",
    scholarshipType: "Government",
    statusTag: "Live",
    state: "All India",
    gender: "All",
    amount: 50000,
    deadline: "2027-03-15",
    description:
      "Supports differently-abled students pursuing technical degree or diploma courses with annual tuition and study expenses.",
    requiredDocs: ["Latest Marksheet", "Income Certificate", "Disability Certificate", "Admission Letter"],
    rules: [
      { field: "disability", op: "==", value: true, label: "Person with disability (PwD)", mandatory: true },
      { field: "percentage", op: ">=", value: 60, label: "Minimum 60% marks", mandatory: false },
      { field: "familyIncome", op: "<=", value: 800000, label: "Annual income <= ₹8,00,000", mandatory: true },
      {
        field: "course",
        op: "in",
        value: ["B.Tech / B.E.", "Diploma / Polytechnic"],
        label: "Technical degree or diploma",
        mandatory: true,
      },
    ],
    active: true,
  },
  {
    id: "post-matric-sc-scholarship",
    title: "Post-Matric Scholarship for SC Students",
    provider: "Ministry of Social Justice & Empowerment",
    scholarshipType: "Government",
    statusTag: "Live",
    state: "All India",
    gender: "All",
    amount: 35000,
    deadline: "2027-04-10",
    description:
      "Covers tuition fees and maintenance allowance for Scheduled Caste students enrolled in post-matric and undergraduate courses.",
    requiredDocs: ["Caste Certificate", "Income Certificate", "Latest Marksheet", "Fee Receipt"],
    rules: [
      { field: "category", op: "in", value: ["SC"], label: "SC category students", mandatory: true },
      { field: "percentage", op: ">=", value: 55, label: "Minimum 55% marks", mandatory: false },
      { field: "familyIncome", op: "<=", value: 250000, label: "Annual income <= ₹2,50,000", mandatory: true },
      {
        field: "course",
        op: "in",
        value: ["Class 11 & 12", "Diploma / Polytechnic", "B.Tech / B.E.", "B.Sc", "B.Com", "B.A"],
        label: "Post-matric or UG course",
        mandatory: true,
      },
    ],
    active: true,
  },
  {
    id: "post-matric-obc-ews-grant",
    title: "Post-Matric Scholarship for OBC & EWS Students",
    provider: "State Social Welfare Board",
    scholarshipType: "Government",
    statusTag: "Live",
    state: "All India",
    gender: "All",
    amount: 25000,
    deadline: "2027-04-20",
    description:
      "Financial assistance for OBC and Economically Weaker Section students pursuing higher secondary or college degrees.",
    requiredDocs: ["Category / EWS Certificate", "Income Certificate", "Latest Marksheet"],
    rules: [
      { field: "category", op: "in", value: ["OBC", "EWS"], label: "OBC or EWS category", mandatory: true },
      { field: "percentage", op: ">=", value: 60, label: "Minimum 60% marks", mandatory: true },
      { field: "familyIncome", op: "<=", value: 300000, label: "Annual income <= ₹3,00,000", mandatory: true },
      {
        field: "course",
        op: "in",
        value: ["Class 11 & 12", "B.Tech / B.E.", "B.Sc", "B.Com", "B.A"],
        label: "Eligible higher secondary or UG program",
        mandatory: true,
      },
    ],
    active: true,
  },
  {
    id: "minority-merit-cum-means",
    title: "Merit-cum-Means Scholarship for Minority Students",
    provider: "Ministry of Minority Affairs",
    scholarshipType: "Government",
    statusTag: "Live",
    state: "All India",
    gender: "All",
    amount: 30000,
    deadline: "2027-03-25",
    description:
      "Supports students from notified minority communities pursuing professional and technical undergraduate or postgraduate programs.",
    requiredDocs: ["Minority Community Certificate", "Income Certificate", "Latest Marksheet", "Fee Receipt"],
    rules: [
      { field: "category", op: "in", value: ["Minority"], label: "Minority category", mandatory: true },
      { field: "percentage", op: ">=", value: 55, label: "Minimum 55% marks", mandatory: true },
      { field: "familyIncome", op: "<=", value: 250000, label: "Annual income <= ₹2,50,000", mandatory: true },
      {
        field: "course",
        op: "in",
        value: ["B.Tech / B.E.", "Medical (MBBS)", "M.Tech / M.E.", "MBA"],
        label: "Professional / technical degree",
        mandatory: true,
      },
    ],
    active: true,
  },
  {
    id: "reliance-foundation-ug",
    title: "Reliance Foundation Undergraduate Scholarship",
    provider: "Reliance Foundation",
    scholarshipType: "Private / CSR",
    statusTag: "Always Open",
    state: "All India",
    gender: "All",
    amount: 200000,
    deadline: "2027-06-30",
    description:
      "Merit-cum-means CSR award supporting high-potential first-year undergraduate students across all streams in India.",
    requiredDocs: ["Latest Marksheet", "Income Certificate", "College ID", "Statement of Purpose"],
    rules: [
      { field: "percentage", op: ">=", value: 75, label: "Minimum 75% marks", mandatory: true },
      { field: "familyIncome", op: "<=", value: 1500000, label: "Annual income <= ₹15,00,000", mandatory: true },
      {
        field: "course",
        op: "in",
        value: ["B.Tech / B.E.", "B.Sc", "B.Com", "B.A", "Medical (MBBS)"],
        label: "Full-time undergraduate degree",
        mandatory: true,
      },
    ],
    active: true,
  },
  {
    id: "hdfc-parivartan-ecss",
    title: "HDFC Bank Parivartan's ECSS Programme",
    provider: "HDFC Bank CSR",
    scholarshipType: "Private / CSR",
    statusTag: "Live",
    state: "All India",
    gender: "All",
    amount: 75000,
    deadline: "2027-04-30",
    description:
      "Supports meritorious students from underprivileged families facing financial crisis to continue school or college education.",
    requiredDocs: ["Latest Marksheet", "Income Certificate", "Identity Proof", "Fee Receipt"],
    rules: [
      { field: "percentage", op: ">=", value: 55, label: "Minimum 55% marks", mandatory: true },
      { field: "familyIncome", op: "<=", value: 250000, label: "Annual income <= ₹2,50,000", mandatory: true },
      {
        field: "course",
        op: "in",
        value: ["Class 11 & 12", "Diploma / Polytechnic", "B.Tech / B.E.", "B.Sc", "B.Com", "B.A"],
        label: "School, diploma, or UG degree",
        mandatory: true,
      },
    ],
    active: true,
  },
  {
    id: "kotak-kanya-scholarship",
    title: "Kotak Kanya Scholarship",
    provider: "Kotak Education Foundation",
    scholarshipType: "Girls / Women",
    statusTag: "Live",
    state: "All India",
    gender: "Female",
    amount: 150000,
    deadline: "2027-03-20",
    description:
      "Empowers meritorious girl students from low-income families to pursue professional undergraduate degrees at reputed institutes.",
    requiredDocs: ["Latest Marksheet", "Income Certificate", "Admission Proof", "Aadhaar Card"],
    rules: [
      { field: "gender", op: "==", value: "Female", label: "Female applicants only", mandatory: true },
      { field: "percentage", op: ">=", value: 75, label: "Minimum 75% marks", mandatory: true },
      { field: "familyIncome", op: "<=", value: 600000, label: "Annual income <= ₹6,00,000", mandatory: true },
      {
        field: "course",
        op: "in",
        value: ["B.Tech / B.E.", "Medical (MBBS)", "B.Sc", "B.Com", "B.A"],
        label: "Eligible undergraduate degree",
        mandatory: true,
      },
    ],
    active: true,
  },
  {
    id: "dst-inspire-she",
    title: "INSPIRE Scholarship for Higher Education (SHE)",
    provider: "Department of Science & Technology",
    scholarshipType: "Merit-Based",
    statusTag: "Upcoming",
    state: "All India",
    gender: "All",
    amount: 80000,
    deadline: "2027-05-31",
    description:
      "Attracts top-ranking science students toward basic and natural sciences research degrees at recognized Indian universities.",
    requiredDocs: ["Class 12 Marksheet", "Endorsement Certificate", "Admission Letter"],
    rules: [
      { field: "percentage", op: ">=", value: 85, label: "Minimum 85% marks", mandatory: true },
      { field: "familyIncome", op: "<=", value: 1000000, label: "Annual income <= ₹10,00,000", mandatory: false },
      {
        field: "course",
        op: "in",
        value: ["B.Sc", "M.Tech / M.E."],
        label: "Science & research degree",
        mandatory: true,
      },
    ],
    active: true,
  },
];

function resolveServiceAccountPath() {
  const candidate =
    process.argv[2] ||
    process.env.FIREBASE_SERVICE_ACCOUNT_PATH ||
    process.env.GOOGLE_APPLICATION_CREDENTIALS ||
    path.resolve(process.cwd(), "serviceAccountKey.json");

  if (!fs.existsSync(candidate)) {
    throw new Error(
      `Service account key not found at "${candidate}". Download it from Firebase Console and save as serviceAccountKey.json (or pass its path as an argument).`
    );
  }
  return candidate;
}

async function seed() {
  const keyPath = resolveServiceAccountPath();
  const serviceAccount = JSON.parse(fs.readFileSync(keyPath, "utf8"));

  if (getApps().length === 0) {
    initializeApp({ credential: cert(serviceAccount) });
  }

  const db = getFirestore();
  const batch = db.batch();

  for (const item of SCHOLARSHIPS) {
    const { id, ...data } = item;
    const ref = db.collection("scholarships").doc(id);
    batch.set(
      ref,
      {
        ...data,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
  }

  await batch.commit();
  console.log(`Seeded ${SCHOLARSHIPS.length} Indian scholarships into Firestore.`);
}

seed().catch((err) => {
  console.error("Failed to seed scholarships:", err.message);
  process.exit(1);
});
