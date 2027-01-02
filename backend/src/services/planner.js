// Builds a day-by-day plan. Pure functions only: no database and no clock,
// so the same input always gives the same plan and it is easy to test.
// Dates are 'YYYY-MM-DD' strings, which also sort correctly as text.

const PRIORITY_RANK = { high: 0, medium: 1, low: 2 };
const MAX_DAYS = 365;
const MAX_DAILY_MINUTES = 720;

const addDays = (date, days) => {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

const daysBetween = (from, to) =>
  Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000);

// Earliest deadline first. Tasks without a deadline go last.
const byDeadline = (a, b) =>
  (a.dueDate || '9999-12-31').localeCompare(b.dueDate || '9999-12-31') ||
  PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] ||
  a.estimateMinutes - b.estimateMinutes ||
  String(a.id).localeCompare(String(b.id));

const buildSchedule = (tasks, today, dailyMinutes, workedToday) => {
  const days = new Map();
  const dayFor = (date) => {
    if (!days.has(date)) days.set(date, { date, fixedMinutes: 0, usedMinutes: 0, items: [] });
    return days.get(date);
  };
  const missed = [];
  const late = [];
  const unscheduled = [];

  // 1. Events happen on their own date, so they take their time first.
  for (const task of tasks.filter((t) => t.isFixed && t.dueDate)) {
    if (task.dueDate < today) {
      missed.push({ id: task.id, date: task.dueDate });
      continue;
    }
    const day = dayFor(task.dueDate);
    day.items.push({ id: task.id, minutes: task.estimateMinutes, isFixed: true });
    day.fixedMinutes += task.estimateMinutes;
    day.usedMinutes += task.estimateMinutes;
  }

  // 2. Other tasks fill the free time that is left. Long tasks can span days.
  let offset = 0;
  for (const task of tasks.filter((t) => !(t.isFixed && t.dueDate)).sort(byDeadline)) {
    let remaining = task.estimateMinutes;
    let finishDate = null;

    while (remaining > 0 && offset < MAX_DAYS) {
      const date = addDays(today, offset);
      const worked = date === today ? workedToday : 0;
      const free = dailyMinutes - worked - (days.get(date)?.usedMinutes || 0);
      if (free <= 0) {
        offset += 1;
        continue;
      }
      const minutes = Math.min(free, remaining);
      const day = dayFor(date);
      day.items.push({ id: task.id, minutes, isFixed: false });
      day.usedMinutes += minutes;
      remaining -= minutes;
      finishDate = date;
    }

    if (remaining > 0) {
      unscheduled.push({ id: task.id });
    } else if (task.dueDate && finishDate > task.dueDate) {
      late.push({
        id: task.id,
        dueDate: task.dueDate,
        finishDate,
        daysLate: daysBetween(task.dueDate, finishDate),
        alreadyOverdue: task.dueDate < today,
      });
    }
  }

  return {
    days: [...days.values()].sort((a, b) => a.date.localeCompare(b.date)),
    missed,
    late,
    unscheduled,
  };
};

const buildPlan = ({ tasks, today, dailyMinutes, workedToday = 0 }) => {
  const plan = buildSchedule(tasks, today, dailyMinutes, workedToday);

  // Find the smallest daily time that saves every deadline that can still be met.
  const canStillBeLate = (p) => p.late.some((t) => !t.alreadyOverdue);
  let suggestedDailyMinutes = null;
  if (canStillBeLate(plan)) {
    for (let m = dailyMinutes + 15; m <= MAX_DAILY_MINUTES; m += 15) {
      if (!canStillBeLate(buildSchedule(tasks, today, m, workedToday))) {
        suggestedDailyMinutes = m;
        break;
      }
    }
  }

  return { ...plan, suggestedDailyMinutes };
};

module.exports = { buildPlan, addDays };
