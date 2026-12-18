import { getDeadlineBadge } from "./constants";
import { getProfileCompletion } from "./eligibility";

const READ_STORAGE_PREFIX = "scholarmatch_read_notifications_";

/**
 * Loads the set of notification IDs already read by a student.
 */
export function getReadNotificationIds(uid) {
  if (!uid) return new Set();
  try {
    const raw = localStorage.getItem(`${READ_STORAGE_PREFIX}${uid}`);
    return new Set(raw ? JSON.parse(raw) : []);
  } catch {
    return new Set();
  }
}

/**
 * Persists read notification IDs in localStorage.
 */
export function markNotificationsRead(uid, ids) {
  if (!uid) return new Set();
  const current = getReadNotificationIds(uid);
  for (const id of ids) {
    current.add(id);
  }
  try {
    localStorage.setItem(`${READ_STORAGE_PREFIX}${uid}`, JSON.stringify([...current]));
  } catch {
    // Ignore storage quota errors
  }
  return current;
}

/**
 * Builds dynamic notifications from available scholarships, application updates, and profile status.
 */
export function buildStudentNotifications(profile, scholarships = [], applications = [], readIds = new Set()) {
  const notifications = [];

  // 1. Last-date warning signs for scholarships closing within 30 days
  const activeScholarships = scholarships.filter((s) => s.isActive !== false);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (const schol of activeScholarships) {
    if (schol.statusTag === "Always Open" || !schol.deadline) continue;
    const target = new Date(schol.deadline);
    const diffDays = Math.ceil((target - today) / (1000 * 60 * 60 * 24));

    if (diffDays >= 0 && diffDays <= 30) {
      const id = `deadline-warn-${schol.id}`;
      notifications.push({
        id,
        title: `⚠️ Last Date Warning: ${schol.title}`,
        message:
          diffDays === 0
            ? `Closes today (${schol.deadline})! Submit your application immediately.`
            : `Only ${diffDays} day${diffDays === 1 ? "" : "s"} left (Last Date: ${schol.deadline}).`,
        timeLabel: diffDays === 0 ? "Closes today" : `${diffDays}d left`,
        type: "warning",
        category: "deadline",
        link: `/scholarship/${schol.id}`,
        unread: !readIds.has(id),
      });
    }
  }

  // 2. Newly arrived active scholarships
  for (const schol of activeScholarships.slice(0, 4)) {
    const badge = getDeadlineBadge(schol.deadline, schol.statusTag);
    const id = `new-schol-${schol.id}`;
    notifications.push({
      id,
      title: `New Scholarship Arrived: ${schol.title}`,
      message: `${schol.provider} • ${badge.label}`,
      timeLabel: "New",
      type: "new",
      category: "new",
      link: `/scholarship/${schol.id}`,
      unread: !readIds.has(id),
    });
  }

  // 3. Application status updates
  for (const app of applications) {
    const id = `app-${app.id}-${app.status}`;
    const title =
      app.status === "approved"
        ? "Application Approved!"
        : app.status === "rejected"
          ? "Application Update"
          : "Application Under Review";
    const message =
      app.status === "approved"
        ? `${app.scholarshipTitle} has been approved.`
        : app.status === "rejected"
          ? `${app.scholarshipTitle} was not selected.`
          : `${app.scholarshipTitle} is currently pending review.`;

    notifications.push({
      id,
      title,
      message,
      timeLabel: app.appliedAtFormatted || "Recent",
      type: app.status === "approved" ? "success" : app.status === "rejected" ? "warning" : "info",
      category: "application",
      link: "/applications",
      unread: !readIds.has(id),
    });
  }

  // 3. Profile completion reminder if incomplete
  const completion = getProfileCompletion(profile);
  if (completion.percentage < 100) {
    const id = `profile-incomplete-${completion.percentage}`;
    notifications.push({
      id,
      title: "Complete Your Profile",
      message: `Your profile is ${completion.percentage}% complete. Fill remaining details to unlock all matches.`,
      timeLabel: "Action needed",
      type: "info",
      link: "/profile",
      unread: !readIds.has(id),
    });
  }

  return notifications;
}
