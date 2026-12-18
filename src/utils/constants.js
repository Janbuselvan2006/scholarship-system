// Shared dropdown options and sample data used across pages

export const CATEGORIES = ["General", "OBC", "SC", "ST", "EWS", "Other"];

export const GENDERS = ["Male", "Female", "Non-binary", "Prefer not to say"];

export const YEARS_OF_STUDY = [1, 2, 3, 4, 5];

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

// Sample scholarships using the structured rules[], requiredDocs[], and active schema
export const SAMPLE_SCHOLARSHIPS = [
  {
    title: "National Merit STEM Scholarship",
    provider: "Ministry of Education",
    amount: 75000,
    deadline: "2027-03-31",
    description:
      "Supports high-achieving undergraduate engineering and science students from low-to-middle income households.",
    requiredDocs: ["Latest Marksheet", "Income Certificate", "College ID"],
    rules: [
      { field: "percentage", op: ">=", value: 80, label: "Minimum 80% marks" },
      { field: "familyIncome", op: "<=", value: 600000, label: "Annual income <= 6,00,000" },
      {
        field: "course",
        op: "in",
        value: ["B.Tech / B.E.", "B.Sc"],
        label: "Courses: B.Tech / B.E., B.Sc",
      },
    ],
    active: true,
  },
  {
    title: "Inclusive Higher Education Grant",
    provider: "Social Welfare Foundation",
    amount: 50000,
    deadline: "2027-04-15",
    description:
      "Financial assistance for students from reserved and economically weaker sections across all degree programs.",
    requiredDocs: ["Latest Marksheet", "Income Certificate", "Category Certificate"],
    rules: [
      { field: "percentage", op: ">=", value: 60, label: "Minimum 60% marks" },
      { field: "familyIncome", op: "<=", value: 450000, label: "Annual income <= 4,50,000" },
      {
        field: "category",
        op: "in",
        value: ["OBC", "SC", "ST", "EWS"],
        label: "Categories: OBC, SC, ST, EWS",
      },
    ],
    active: true,
  },
  {
    title: "Future Tech Innovators Award",
    provider: "Cloud & AI Fellowship",
    amount: 100000,
    deadline: "2027-05-01",
    description:
      "Merit-based scholarship for engineering and postgraduate tech students demonstrating strong academic performance.",
    requiredDocs: ["Latest Marksheet", "Bonafide Certificate"],
    rules: [
      { field: "percentage", op: ">=", value: 85, label: "Minimum 85% marks" },
      { field: "familyIncome", op: "<=", value: 1000000, label: "Annual income <= 10,00,000" },
      {
        field: "course",
        op: "in",
        value: ["B.Tech / B.E.", "M.Tech / M.E."],
        label: "Courses: B.Tech / B.E., M.Tech / M.E.",
      },
    ],
    active: true,
  },
  {
    title: "Community Healthcare Scholars Program",
    provider: "MedCare Trust",
    amount: 90000,
    deadline: "2027-03-20",
    description:
      "Assists aspiring doctors and allied diploma students with tuition and textbook expenses.",
    requiredDocs: ["Latest Marksheet", "Income Certificate"],
    rules: [
      { field: "percentage", op: ">=", value: 70, label: "Minimum 70% marks" },
      { field: "familyIncome", op: "<=", value: 500000, label: "Annual income <= 5,00,000" },
      {
        field: "course",
        op: "in",
        value: ["Medical (MBBS)", "Diploma", "B.Sc"],
        label: "Courses: Medical (MBBS), Diploma, B.Sc",
      },
    ],
    active: true,
  },
];
