// Shared dropdown options and sample data inspired by Buddy4Study

export const CATEGORIES = ["General", "OBC", "SC", "ST", "EWS", "Minority", "Other"];

export const COURSES = [
  "Class 11 & 12",
  "Diploma / Polytechnic",
  "B.Tech / B.E.",
  "B.Sc",
  "B.Com",
  "B.A",
  "M.Tech / M.E.",
  "MBA",
  "Medical (MBBS)",
];

export const SCHOLARSHIP_TYPES = [
  "Government",
  "Private / CSR",
  "Merit-Based",
  "Girls / Women",
];

export const STATES = [
  "All India",
  "Delhi",
  "Gujarat",
  "Karnataka",
  "Maharashtra",
  "Tamil Nadu",
  "Uttar Pradesh",
  "West Bengal",
  "Other",
];

export const GENDERS = ["All", "Female", "Male", "Transgender"];

export const STATUS_TAGS = ["Live", "Always Open", "Upcoming"];

// Tailwind badge classes for application status
export const STATUS_STYLES = {
  pending: "bg-amber-100 text-amber-800 border-amber-200",
  approved: "bg-emerald-100 text-emerald-800 border-emerald-200",
  rejected: "bg-rose-100 text-rose-800 border-rose-200",
};

// Format numbers as INR currency
export function formatCurrency(amount) {
  if (amount === undefined || amount === null || amount === "") return "—";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(amount));
}

// Compute days remaining until deadline for Buddy4Study-style urgency tags
export function getDeadlineBadge(deadline, statusTag) {
  if (statusTag === "Always Open") {
    return { label: "Always Open", style: "bg-sky-100 text-sky-800" };
  }
  if (!deadline) {
    return { label: "Open", style: "bg-slate-100 text-slate-700" };
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(deadline);
  const diffDays = Math.ceil((target - today) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) return { label: "Closed", style: "bg-rose-100 text-rose-700" };
  if (diffDays <= 15) return { label: `${diffDays} days left`, style: "bg-orange-100 text-orange-800" };
  return { label: `Last Date: ${deadline}`, style: "bg-emerald-100 text-emerald-800" };
}

// Buddy4Study-inspired sample scholarships for instant demo & admin seeding
export const SAMPLE_SCHOLARSHIPS = [
  {
    title: "National Merit STEM Scholarship",
    provider: "Ministry of Education (Govt. of India)",
    scholarshipType: "Government",
    statusTag: "Live",
    state: "All India",
    gender: "All",
    amount: 75000,
    deadline: "2027-03-31",
    description:
      "Central government scheme supporting high-achieving undergraduate engineering and science students from low-to-middle income households.",
    minMarks: 80,
    maxIncome: 600000,
    eligibleCategories: ["All"],
    eligibleCourses: ["B.Tech / B.E.", "B.Sc"],
    requiredDocuments: ["Latest Marksheet", "Income Certificate", "College ID", "Aadhaar Card"],
    isActive: true,
  },
  {
    title: "Pragati Scholarship for Girls in Tech",
    provider: "AICTE & CSR Foundation",
    scholarshipType: "Girls / Women",
    statusTag: "Live",
    state: "All India",
    gender: "Female",
    amount: 50000,
    deadline: "2027-02-28",
    description:
      "Empowering young women pursuing technical degree or diploma courses with annual tuition and device support.",
    minMarks: 65,
    maxIncome: 800000,
    eligibleCategories: ["All"],
    eligibleCourses: ["B.Tech / B.E.", "Diploma / Polytechnic"],
    requiredDocuments: ["Latest Marksheet", "Income Certificate", "Bonafide Certificate"],
    isActive: true,
  },
  {
    title: "Badhte Kadam Inclusive Education Grant",
    provider: "FinServe Social Welfare Trust",
    scholarshipType: "Private / CSR",
    statusTag: "Live",
    state: "All India",
    gender: "All",
    amount: 45000,
    deadline: "2027-04-15",
    description:
      "CSR financial assistance for Class 11–12 and undergraduate students from reserved and economically weaker backgrounds.",
    minMarks: 60,
    maxIncome: 500000,
    eligibleCategories: ["OBC", "SC", "ST", "EWS", "Minority"],
    eligibleCourses: ["All"],
    requiredDocuments: ["Latest Marksheet", "Income Certificate", "Category Certificate"],
    isActive: true,
  },
  {
    title: "Future Tech Innovators Fellowship",
    provider: "Cloud & AI Foundation",
    scholarshipType: "Merit-Based",
    statusTag: "Always Open",
    state: "All India",
    gender: "All",
    amount: 100000,
    deadline: "2027-06-30",
    description:
      "Rolling merit scholarship for top-performing engineering and postgraduate tech scholars across India.",
    minMarks: 85,
    maxIncome: 1000000,
    eligibleCategories: ["All"],
    eligibleCourses: ["B.Tech / B.E.", "M.Tech / M.E."],
    requiredDocuments: ["Latest Marksheet", "Bonafide Certificate", "Fee Receipt"],
    isActive: true,
  },
  {
    title: "MedCare Healthcare Scholars Award",
    provider: "MedCare Foundation",
    scholarshipType: "Private / CSR",
    statusTag: "Live",
    state: "Maharashtra",
    gender: "All",
    amount: 90000,
    deadline: "2027-03-20",
    description:
      "Supports aspiring doctors and allied science students studying in Maharashtra with tuition and hostel expenses.",
    minMarks: 70,
    maxIncome: 600000,
    eligibleCategories: ["All"],
    eligibleCourses: ["Medical (MBBS)", "B.Sc", "Diploma / Polytechnic"],
    requiredDocuments: ["Latest Marksheet", "Income Certificate", "Domicile Certificate"],
    isActive: true,
  },
  {
    title: "Post-Matric Commerce & Arts Upliftment Grant",
    provider: "State Higher Education Board",
    scholarshipType: "Government",
    statusTag: "Upcoming",
    state: "All India",
    gender: "All",
    amount: 30000,
    deadline: "2027-05-15",
    description:
      "Annual scholarship covering books, exam fees, and tuition for undergraduate Commerce, Arts, and MBA students.",
    minMarks: 55,
    maxIncome: 400000,
    eligibleCategories: ["All"],
    eligibleCourses: ["B.Com", "B.A", "MBA", "Class 11 & 12"],
    requiredDocuments: ["Latest Marksheet", "Income Certificate"],
    isActive: true,
  },
  {
    title: "Ujjivan Small Finance Bank Transgender Scholarship Program",
    provider: "Ujjivan Small Finance Bank Limited",
    scholarshipType: "Private / CSR",
    statusTag: "Live",
    state: "All India",
    gender: "Transgender",
    amount: 40000,
    deadline: "2027-03-31",
    description:
      "A CSR initiative by Ujjivan Small Finance Bank Limited to support transgender students across India in Classes 9–12, undergraduate, and postgraduate programs, helping reduce financial dropouts and promote inclusive education.",
    minMarks: 35,
    maxIncome: 1000000,
    eligibleCategories: ["All"],
    eligibleCourses: ["All"],
    requiredDocuments: [
      "Passport-sized Photograph",
      "Class 10 / 12 or Previous Year Marksheet",
      "Government ID / Transgender ID Certificate",
      "Proof of Admission / College ID",
      "Fee Receipt or Cost Estimate",
    ],
    isActive: true,
  },
];
