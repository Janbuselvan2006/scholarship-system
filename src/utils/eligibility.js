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

  // State and gender rules only restrict students when specified, matching Buddy4Study defaults
  if (rule.field === "state" && (!actual || actual === "All India")) {
    return true;
  }
  if (rule.field === "gender" && (!actual || actual === "All")) {
    return true;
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
      return `Restricted to students from ${rule.value.join(", ")}.`;
    case "gender":
      return `Open only for ${rule.value} applicants.`;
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
 * Score and rank active, non-expired, eligible scholarships for recommendations.
 */
export function getRecommendedScholarships(student, scholarships) {
  if (!isProfileComplete(student) || !scholarships?.length) return [];

  const studentPct = Number(getStudentPercentage(student));
  const studentIncome = Number(student.familyIncome);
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

    const criteria = extractScholarshipCriteria(scholarship);
    let score = 60;

    if (hasValue(criteria.minPercentage)) {
      const pctBuffer = Math.max(0, studentPct - Number(criteria.minPercentage));
      score += Math.min(15, Math.round(pctBuffer * 0.5));
    }

    const maxInc = Number(criteria.maxIncome || 0);
    if (maxInc > 0) {
      const incomeRatio = Math.max(0, (maxInc - studentIncome) / maxInc);
      score += Math.round(incomeRatio * 15);
    }

    if (!criteria.eligibleCategories.includes("All")) score += 5;
    if (!criteria.eligibleCourses.includes("All")) score += 5;
    if (criteria.eligibleStates.length > 0) score += 5;
    if (criteria.requireDisability || criteria.requireFirstGen) score += 5;

    scored.push({
      scholarship,
      eligibility,
      matchScore: Math.min(100, score),
    });
  }

  return scored.sort((a, b) => b.matchScore - a.matchScore);
}
