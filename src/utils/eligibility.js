/**
 * Checks whether a student has completed the 4 core eligibility fields.
 */
export function isProfileComplete(profile) {
  if (!profile) return false;
  return (
    profile.marks !== "" &&
    profile.marks !== undefined &&
    profile.marks !== null &&
    profile.familyIncome !== "" &&
    profile.familyIncome !== undefined &&
    profile.familyIncome !== null &&
    Boolean(profile.category) &&
    Boolean(profile.course)
  );
}

/**
 * Evaluates a student's eligibility for a single scholarship.
 * Checks marks, family income, category, course, plus optional state & gender rules.
 */
export function checkEligibility(profile, scholarship) {
  if (!isProfileComplete(profile)) {
    return {
      eligible: false,
      profileIncomplete: true,
      reasons: ["Complete your profile (marks, income, category, course) first."],
      checks: {
        marks: false,
        income: false,
        category: false,
        course: false,
        state: true,
        gender: true,
      },
    };
  }

  const studentMarks = Number(profile.marks);
  const studentIncome = Number(profile.familyIncome);

  const minMarks = Number(scholarship.minMarks ?? 0);
  const maxIncome = Number(scholarship.maxIncome ?? Infinity);
  const categories = scholarship.eligibleCategories || ["All"];
  const courses = scholarship.eligibleCourses || ["All"];
  const requiredState = scholarship.state || "All India";
  const requiredGender = scholarship.gender || "All";

  const marksOk = studentMarks >= minMarks;
  const incomeOk = studentIncome <= maxIncome;
  const categoryOk =
    categories.includes("All") || categories.includes(profile.category);
  const courseOk = courses.includes("All") || courses.includes(profile.course);

  // Check state & gender only if scholarship restricts them and student filled them
  const stateOk =
    requiredState === "All India" ||
    !profile.state ||
    profile.state === "All India" ||
    profile.state === requiredState;

  const genderOk =
    requiredGender === "All" ||
    !profile.gender ||
    profile.gender === requiredGender;

  const reasons = [];
  if (!marksOk) {
    reasons.push(`Requires at least ${minMarks}% marks (yours: ${studentMarks}%).`);
  }
  if (!incomeOk) {
    reasons.push(
      `Family income must be <= ₹${maxIncome.toLocaleString("en-IN")} (yours: ₹${studentIncome.toLocaleString("en-IN")}).`
    );
  }
  if (!categoryOk) {
    reasons.push(`Restricted to categories: ${categories.join(", ")}.`);
  }
  if (!courseOk) {
    reasons.push(`Restricted to courses: ${courses.join(", ")}.`);
  }
  if (!stateOk) {
    reasons.push(`Restricted to students from ${requiredState}.`);
  }
  if (!genderOk) {
    reasons.push(`Open only for ${requiredGender} applicants.`);
  }

  return {
    eligible: marksOk && incomeOk && categoryOk && courseOk && stateOk && genderOk,
    profileIncomplete: false,
    reasons,
    checks: {
      marks: marksOk,
      income: incomeOk,
      category: categoryOk,
      course: courseOk,
      state: stateOk,
      gender: genderOk,
    },
  };
}

/**
 * Scores and ranks eligible scholarships for personalized recommendations.
 * Returns { scholarship, eligibility, matchScore } sorted highest first.
 */
export function getRecommendedScholarships(profile, scholarships) {
  if (!isProfileComplete(profile) || !scholarships?.length) return [];

  const studentMarks = Number(profile.marks);
  const studentIncome = Number(profile.familyIncome);
  const today = new Date().toISOString().split("T")[0];

  const scored = [];

  for (const scholarship of scholarships) {
    if (scholarship.isActive === false) continue;
    if (
      scholarship.statusTag !== "Always Open" &&
      scholarship.deadline &&
      scholarship.deadline < today
    ) {
      continue;
    }

    const eligibility = checkEligibility(profile, scholarship);
    if (!eligibility.eligible) continue;

    let score = 60;

    const marksBuffer = Math.max(0, studentMarks - Number(scholarship.minMarks ?? 0));
    score += Math.min(15, Math.round(marksBuffer * 0.5));

    const maxInc = Number(scholarship.maxIncome ?? 0);
    if (maxInc > 0) {
      const incomeRatio = Math.max(0, (maxInc - studentIncome) / maxInc);
      score += Math.round(incomeRatio * 15);
    }

    const categories = scholarship.eligibleCategories || ["All"];
    const courses = scholarship.eligibleCourses || ["All"];
    if (!categories.includes("All") && categories.includes(profile.category)) {
      score += 5;
    }
    if (!courses.includes("All") && courses.includes(profile.course)) {
      score += 5;
    }

    scored.push({
      scholarship,
      eligibility,
      matchScore: Math.min(100, score),
    });
  }

  return scored.sort((a, b) => b.matchScore - a.matchScore);
}

/**
 * Calculates student profile completion percentage across key profile fields.
 */
export function getProfileCompletion(profile) {
  const fields = [
    { key: "name", label: "Full Name" },
    { key: "marks", label: "Latest Marks (%)" },
    { key: "familyIncome", label: "Annual Family Income" },
    { key: "category", label: "Category" },
    { key: "course", label: "Current Course" },
    { key: "institution", label: "Institution" },
    { key: "phone", label: "Phone Number" },
  ];

  if (!profile) {
    return {
      percentage: 0,
      completedCount: 0,
      totalCount: fields.length,
      missingFields: fields.map((f) => f.label),
    };
  }

  const missingFields = [];
  let completedCount = 0;

  for (const field of fields) {
    const val = profile[field.key];
    const filled = val !== "" && val !== undefined && val !== null;
    if (filled) {
      completedCount += 1;
    } else {
      missingFields.push(field.label);
    }
  }

  const percentage = Math.round((completedCount / fields.length) * 100);
  return {
    percentage,
    completedCount,
    totalCount: fields.length,
    missingFields,
  };
}
