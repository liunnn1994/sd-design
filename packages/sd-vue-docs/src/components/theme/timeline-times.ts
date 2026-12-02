export function workspaceTimelineTimes(now = new Date()) {
  let latest = now;
  return [
    [10, 32],
    [9, 15],
    [18, 40],
  ].map(([hour, minute]) => {
    const date = new Date(latest);
    date.setHours(hour, minute, 0, 0);
    if (date > latest) date.setDate(date.getDate() - 1);
    latest = date;
    return date.toISOString();
  });
}
