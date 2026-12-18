const OPERATORS = {
  ">=": (actual, expected) => Number(actual) >= Number(expected),
  "<=": (actual, expected) => Number(actual) <= Number(expected),
  "==": (actual, expected) => actual === expected,
  in: (actual, expected) =>
    Array.isArray(expected) &&
    (expected.includes("All") || expected.includes("All India") || expected.includes(actual)),
};

function hasValue(val) {
  return val !== "" && val !== undefined && val !== null;
}

/** Read percentage from students/{uid}, falling back to legacy marks field. */
export function getStudentPercentage(student) {
  return student?.percentage ?? student?.marks ?? "";
}

/** Read active flag from scholarships/{id}, falling back to legacy isActive. */
export function isScholarshipActive(scholarship) {
  return (scholarship?.active ?? scholarship?.isActive) !== false;
}

/** Read requiredDocs[] from scholarships/{id}, falling back to legacy requiredDocuments[]. */
export function getScholarshipDocs(scholarship) {
  return scholarship?.requiredDocs || scholarship?.requiredDocuments || [];
}

/**
 * Return structured eligibility rules[] for a scholarship, synthesizing them from
 * legacy flat fields (minMarks, maxIncome, eligibleCategories, eligibleCourses, state, gender) if needed.
 */
export function getScholarshipRules(scholarship) {
  if (Array.isArray(scholarship?.rules) && scholarship.rules.length > 0) {
    return scholarship.rules;
  }

  const rules = [];
  if (hasValue(scholarship?.minMarks)) {
    rules.push({
      field: "percentage",
      op: ">=",
      value: Number(scholarship.minMarks),
      label: `Minimum ${scholarship.minMarks}% marks`,
    });
  }
  if (hasValue(scholarship?.maxIncome)) {
    rules.push({
      field: "familyIncome",
      op: "<=",
      value: Number(scholarship.maxIncome),
      label: `Annual income <= ${Number(scholarship.maxIncome).toLocaleString("en-IN")}`,
    });
  }
  if (
    Array.isArray(scholarship?.eligibleCategories) &&
    !scholarship.eligibleCategories.includes("All")
  ) {
    rules.push({
      field: "category",
      op: "in",
      value: scholarship.eligibleCategories,
      label: `Categories: ${scholarship.eligibleCategories.join(", ")}`,
    });
  }
  if (
    Array.isArray(scholarship?.eligibleCourses) &&
    !scholarship.eligibleCourses.includes("All")
  ) {
    rules.push({
      field: "course",
      op: "in",
      value: scholarship.eligibleCourses,
      label: `Courses: ${scholarship.eligibleCourses.join(", ")}`,
    });
  }
  if (scholarship?.state && scholarship.state !== "All India") {
    rules.push({
      field: "state",
      op: "in",
      value: [scholarship.state],
      label: `State: ${scholarship.state}`,
    });
  }
  if (scholarship?.gender && scholarship.gender !== "All") {
    rules.push({
      field: "gender",
      op: "==",
      value: scholarship.gender,
      label: `Gender: ${scholarship.gender}`,
    });
  }
  return rules;
}

/**
 * Extract display/form summary values from a scholarship's rules[] array and metadata.
 */
export function extractScholarshipCriteria(scholarship) {
  const rules = getScholarshipRules(scholarship);
  const byField = new Map(rules.map((r) => [r.field, r]));

  const stateRule = byField.get("state")?.value;
  const eligibleStates = Array.isArray(stateRule)
    ? stateRule
    : scholarship?.state && scholarship.state !== "All India"
      ? [scholarship.state]
      : [];

  return {
    minPercentage: byField.get("percentage")?.value ?? "",
    maxIncome: byField.get("familyIncome")?.value ?? "",
    eligibleCategories: byField.get("category")?.value ?? ["All"],
    eligibleCourses: byField.get("course")?.value ?? ["All"],
    eligibleStates,
    state: eligibleStates[0] || scholarship?.state || "All India",
    gender: byField.get("gender")?.value || scholarship?.gender || "All",
    requireDisability: byField.get("disability")?.value === true,
    requireFirstGen: byField.get("firstGenLearner")?.value === true,
  };
}

/**
 * Check whether a student has completed the 4 core eligibility fields.
 */
export function isProfileComplete(student) {
  if (!student) return false;
  return (
    hasValue(getStudentPercentage(student)) &&
    hasValue(student.familyIncome) &&
    Boolean(student.category) &&
    Boolean(student.course)
  );
}

function getStudentFieldValue(student, field) {
  if (field === "percentage") return getStudentPercentage(student);
  return student?.[field];
}

function evaluateSingleRule(student, rule) {
  const actual = getStudentFieldValue(student, rule.field);

  // If scholarship explicitly restricts state or gender, require the student's profile to match
  if (rule.field === "state") {
    const allowed = Array.isArray(rule.value) ? rule.value : [rule.value];
    if (allowed.includes("All") || allowed.includes("All India")) return true;
    if (!actual || actual === "All India") return false;
    return allowed.includes(actual);
  }

  if (rule.field === "gender") {
    if (!rule.value || rule.value === "All") return true;
    if (!actual || actual === "All") return false;
    return actual === rule.value;
  }

  const evaluate = OPERATORS[rule.op];
  if (!evaluate) return true;

  if ((rule.op === ">=" || rule.op === "<=") && !hasValue(actual)) {
    return false;
  }
  return evaluate(actual, rule.value);
}

function formatFailReason(rule, actual) {
  switch (rule.field) {
    case "percentage":
      return `Requires at least ${rule.value}% marks (yours: ${actual}%).`;
    case "familyIncome":
      return `Family income must be <= ₹${Number(rule.value).toLocaleString(
        "en-IN"
      )} (yours: ₹${Number(actual).toLocaleString("en-IN")}).`;
    case "category":
      return `Restricted to categories: ${rule.value.join(", ")}.`;
    case "course":
      return `Restricted to courses: ${rule.value.join(", ")}.`;
    case "state":
      return !actual || actual === "All India"
        ? `Set your State in Profile (restricted to ${rule.value.join(", ")}).`
        : `Restricted to students from ${rule.value.join(", ")} (yours: ${actual}).`;
    case "gender":
      return !actual || actual === "All"
        ? `Set your Gender in Profile (open only for ${rule.value} applicants).`
        : `Open only for ${rule.value} applicants (yours: ${actual}).`;
    case "yearOfStudy":
      return !hasValue(actual)
        ? "Update your Year of Study in your profile to check this rule."
        : `Requires year of study ${rule.op} ${
            Array.isArray(rule.value) ? rule.value.join(", ") : rule.value
          }.`;
    case "disability":
      return "Restricted to students with disability status.";
    case "firstGenLearner":
      return "Restricted to first-generation learners.";
    default:
      return rule.label || `Does not meet requirement for ${rule.field}.`;
  }
}

/**
 * Evaluate a student's eligibility against a scholarship's rules[].
 */
export function checkEligibility(student, scholarship) {
  if (!isProfileComplete(student)) {
    return {
      eligible: false,
      profileIncomplete: true,
      reasons: ["Complete your profile (percentage, family income, category, course) first."],
      checks: {
        percentage: false,
        familyIncome: false,
        category: false,
        course: false,
        state: true,
        gender: true,
      },
    };
  }

  const rules = getScholarshipRules(scholarship);
  const checks = {
    percentage: true,
    familyIncome: true,
    category: true,
    course: true,
    state: true,
    gender: true,
  };
  const reasons = [];

  for (const rule of rules) {
    const passed = evaluateSingleRule(student, rule);
    checks[rule.field] = passed;
    if (!passed) {
      reasons.push(formatFailReason(rule, getStudentFieldValue(student, rule.field)));
    }
  }

  return {
    eligible: reasons.length === 0,
    profileIncomplete: false,
    reasons,
    checks,
  };
}

/**
 * Compute a profile-based match score (0–100%) for any scholarship when profile is complete.
 * Eligible scholarships score 70–100%; partially matching scholarships score proportionally lower.
 */
export function computeProfileMatchScore(student, scholarship, eligibilityResult) {
  if (!isProfileComplete(student)) return undefined;

  const eligibility = eligibilityResult || checkEligibility(student, scholarship);
  const studentPct = Number(getStudentPercentage(student));
  const studentIncome = Number(student.familyIncome);
  const criteria = extractScholarshipCriteria(scholarship);

  const coreChecks = [
    eligibility.checks.percentage,
    eligibility.checks.familyIncome,
    eligibility.checks.category,
    eligibility.checks.course,
    eligibility.checks.state,
    eligibility.checks.gender,
  ];
  const passedCount = coreChecks.filter(Boolean).length;

  // Base 0–70 points strictly from rule alignment
  let score = Math.round((passedCount / coreChecks.length) * 70);

  // Academic margin bonus (0–15 pts)
  if (eligibility.checks.percentage) {
    if (hasValue(criteria.minPercentage)) {
      const pctBuffer = Math.max(0, studentPct - Number(criteria.minPercentage));
      score += Math.min(15, 5 + Math.round(pctBuffer * 0.4));
    } else {
      score += Math.min(15, Math.round((studentPct / 100) * 15));
    }
  }

  // Financial need alignment bonus (0–15 pts)
  if (eligibility.checks.familyIncome) {
    const maxInc = Number(criteria.maxIncome || 0);
    if (maxInc > 0) {
      const incomeRatio = Math.max(0, (maxInc - studentIncome) / maxInc);
      score += Math.min(15, 3 + Math.round(incomeRatio * 12));
    } else {
      score += 10;
    }
  }

  return Math.max(5, Math.min(100, score));
}

/**
 * Score and rank active, non-expired, eligible scholarships for recommendations.
 */
export function getRecommendedScholarships(student, scholarships) {
  if (!isProfileComplete(student) || !scholarships?.length) return [];

  const today = new Date().toISOString().split("T")[0];
  const scored = [];

  for (const scholarship of scholarships) {
    if (!isScholarshipActive(scholarship)) continue;
    if (
      scholarship.statusTag !== "Always Open" &&
      scholarship.deadline &&
      scholarship.deadline < today
    ) {
      continue;
    }

    const eligibility = checkEligibility(student, scholarship);
    if (!eligibility.eligible) continue;

    scored.push({
      scholarship,
      eligibility,
      matchScore: computeProfileMatchScore(student, scholarship, eligibility),
    });
  }

  return scored.sort((a, b) => b.matchScore - a.matchScore);
}
