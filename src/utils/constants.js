// Shared dropdown options and sample data used across pages

export const CATEGORIES = ["General", "OBC", "SC", "ST", "EWS", "Other"];

export const COURSES = [
  "B.Tech / B.E.",
  "B.Sc",
  "B.Com",
  "B.A",
  "M.Tech / M.E.",
  "MBA",
  "Medical (MBBS)",
  "Diploma",
];

// Tailwind badge classes for application status
export const STATUS_STYLES = {
  pending: "bg-amber-100 text-amber-800 border-amber-200",
  approved: "bg-emerald-100 text-emerald-800 border-emerald-200",
  rejected: "bg-rose-100 text-rose-800 border-rose-200",
};

// Format numbers as currency (INR by default; easy to switch to USD)
export function formatCurrency(amount) {
  if (amount === undefined || amount === null || amount === "") return "—";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(amount));
}

// Sample scholarships for quick hackathon demo seeding by Admin
export const SAMPLE_SCHOLARSHIPS = [
  {
    title: "National Merit STEM Scholarship",
    provider: "Ministry of Education",
    amount: 75000,
    deadline: "2027-03-31",
    description:
      "Supports high-achieving undergraduate engineering and science students from low-to-middle income households.",
    minMarks: 80,
    maxIncome: 600000,
    eligibleCategories: ["All"],
    eligibleCourses: ["B.Tech / B.E.", "B.Sc"],
    requiredDocuments: ["Latest Marksheet", "Income Certificate", "College ID"],
    isActive: true,
  },
  {
    title: "Inclusive Higher Education Grant",
    provider: "Social Welfare Foundation",
    amount: 50000,
    deadline: "2027-04-15",
    description:
      "Financial assistance for students from reserved and economically weaker sections across all degree programs.",
    minMarks: 60,
    maxIncome: 450000,
    eligibleCategories: ["OBC", "SC", "ST", "EWS"],
    eligibleCourses: ["All"],
    requiredDocuments: ["Latest Marksheet", "Income Certificate", "Category Certificate"],
    isActive: true,
  },
  {
    title: "Future Tech Innovators Award",
    provider: "Cloud & AI Fellowship",
    amount: 100000,
    deadline: "2027-05-01",
    description:
      "Merit-based scholarship for engineering and postgraduate tech students demonstrating strong academic performance.",
    minMarks: 85,
    maxIncome: 1000000,
    eligibleCategories: ["All"],
    eligibleCourses: ["B.Tech / B.E.", "M.Tech / M.E."],
    requiredDocuments: ["Latest Marksheet", "Bonafide Certificate"],
    isActive: true,
  },
  {
    title: "Community Healthcare Scholars Program",
    provider: "MedCare Trust",
    amount: 90000,
    deadline: "2027-03-20",
    description:
      "Assists aspiring doctors and allied diploma students with tuition and textbook expenses.",
    minMarks: 70,
    maxIncome: 500000,
    eligibleCategories: ["All"],
    eligibleCourses: ["Medical (MBBS)", "Diploma", "B.Sc"],
    requiredDocuments: ["Latest Marksheet", "Income Certificate"],
    isActive: true,
  },
];
