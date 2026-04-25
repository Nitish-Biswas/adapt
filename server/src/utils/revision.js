export function getDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export function isRevisionWindowActive(revisionTime, now = new Date()) {
  const [hours, minutes] = String(revisionTime || "18:00").split(":").map(Number);

  if (Number.isNaN(hours) || Number.isNaN(minutes)) {
    return false;
  }

  const start = new Date(now);
  start.setHours(hours, minutes, 0, 0);
  const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);

  return now >= start && now <= end;
}
