/**
 * Checks whether a student has completed the 4 required eligibility fields.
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
 * Returns detailed check results and human-readable reasons.
 */
export function checkEligibility(profile, scholarship) {
  if (!isProfileComplete(profile)) {
    return {
      eligible: false,
      profileIncomplete: true,
      reasons: ["Complete your profile (marks, income, category, course) first."],
      checks: { marks: false, income: false, category: false, course: false },
    };
  }

  const studentMarks = Number(profile.marks);
  const studentIncome = Number(profile.familyIncome);

  const minMarks = Number(scholarship.minMarks ?? 0);
  const maxIncome = Number(scholarship.maxIncome ?? Infinity);
  const categories = scholarship.eligibleCategories || ["All"];
  const courses = scholarship.eligibleCourses || ["All"];

  // Individual rule checks
  const marksOk = studentMarks >= minMarks;
  const incomeOk = studentIncome <= maxIncome;
  const categoryOk =
    categories.includes("All") || categories.includes(profile.category);
  const courseOk = courses.includes("All") || courses.includes(profile.course);

  const reasons = [];
  if (!marksOk) {
    reasons.push(`Requires at least ${minMarks}% marks (yours: ${studentMarks}%).`);
  }
  if (!incomeOk) {
    reasons.push(
      `Family income must be <= ${maxIncome.toLocaleString()} (yours: ${studentIncome.toLocaleString()}).`
    );
  }
  if (!categoryOk) {
    reasons.push(`Restricted to categories: ${categories.join(", ")}.`);
  }
  if (!courseOk) {
    reasons.push(`Restricted to courses: ${courses.join(", ")}.`);
  }

  return {
    eligible: marksOk && incomeOk && categoryOk && courseOk,
    profileIncomplete: false,
    reasons,
    checks: {
      marks: marksOk,
      income: incomeOk,
      category: categoryOk,
      course: courseOk,
    },
  };
}

/**
 * Scores and ranks eligible scholarships for personalized recommendations.
 * Returns an array of { scholarship, eligibility, matchScore } sorted highest first.
 */
export function getRecommendedScholarships(profile, scholarships) {
  if (!isProfileComplete(profile) || !scholarships?.length) return [];

  const studentMarks = Number(profile.marks);
  const studentIncome = Number(profile.familyIncome);
  const today = new Date().toISOString().split("T")[0];

  const scored = [];

  for (const scholarship of scholarships) {
    if (scholarship.isActive === false) continue;
    if (scholarship.deadline && scholarship.deadline < today) continue;

    const eligibility = checkEligibility(profile, scholarship);
    if (!eligibility.eligible) continue;

    // Base score of 60 for meeting all eligibility criteria
    let score = 60;

    // + up to 15 pts for exceeding minimum marks
    const marksBuffer = Math.max(0, studentMarks - Number(scholarship.minMarks ?? 0));
    score += Math.min(15, Math.round(marksBuffer * 0.5));

    // + up to 15 pts for financial need alignment (income well under cap)
    const maxInc = Number(scholarship.maxIncome ?? 0);
    if (maxInc > 0) {
      const incomeRatio = Math.max(0, (maxInc - studentIncome) / maxInc);
      score += Math.round(incomeRatio * 15);
    }

    // + 5 pts each if the scholarship specifically targets student's course or category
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
