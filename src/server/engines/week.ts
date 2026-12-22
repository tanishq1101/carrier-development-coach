/** Takes tasks from the top of the plan until the hours run out. The first one always counts, however long it is. */
export function thisWeek<T extends { hours: number }>(tasks: T[], hoursPerWeek: number): T[] {
  const week: T[] = [];
  let left = hoursPerWeek;
  for (const t of tasks) {
    if (week.length && t.hours > left) continue;
    week.push(t);
    left -= t.hours;
  }
  return week;
}
