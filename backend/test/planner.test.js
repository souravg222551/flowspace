const test = require('node:test');
const assert = require('node:assert/strict');
const { buildPlan, addDays } = require('../src/services/planner');

const today = '2027-01-01';
const task = (id, over = {}) => ({
  id, priority: 'medium', dueDate: null, isFixed: false, estimateMinutes: 60, ...over,
});
const plan = (tasks, dailyMinutes = 120, day = today) => buildPlan({ tasks, today: day, dailyMinutes });
const ids = (p, date) => (p.days.find((d) => d.date === date)?.items || []).map((i) => i.id);

test('earliest deadline comes first, even if priority is lower', () => {
  const p = plan([
    task('later', { dueDate: '2027-01-09', priority: 'high' }),
    task('soon', { dueDate: '2027-01-02', priority: 'low' }),
    task('none'),
  ]);
  assert.deepEqual(ids(p, today), ['soon', 'later']);
  assert.deepEqual(ids(p, '2027-01-02'), ['none']);
});

test('a long task is split across days', () => {
  const p = plan([task('big', { estimateMinutes: 300 })]);
  assert.deepEqual(p.days.map((d) => d.usedMinutes), [120, 120, 60]);
});

test('an event stays on its date and uses that day\'s time', () => {
  const p = plan([
    task('exam', { dueDate: '2027-01-02', isFixed: true, estimateMinutes: 90 }),
    task('work', { estimateMinutes: 240 }),
  ]);
  assert.deepEqual(ids(p, '2027-01-02'), ['exam', 'work']);
  assert.deepEqual(p.days.map((d) => d.usedMinutes), [120, 120, 90]);
});

test('a missed task moves to the new day', () => {
  const t = [task('a', { dueDate: '2027-01-05' })];
  assert.deepEqual(ids(plan(t, 120, '2027-01-01'), '2027-01-01'), ['a']);
  assert.deepEqual(ids(plan(t, 120, '2027-01-03'), '2027-01-03'), ['a']);
});

test('late tasks are reported, with the smallest daily time that fixes them', () => {
  const p = plan([task('a', { dueDate: '2027-01-02', estimateMinutes: 300 })]);
  assert.equal(p.late[0].daysLate, 1);
  assert.equal(p.suggestedDailyMinutes, 150);
});

test('overdue work is late but gives no impossible suggestion', () => {
  const p = plan([task('a', { dueDate: '2026-12-30' })]);
  assert.equal(p.late[0].alreadyOverdue, true);
  assert.equal(p.suggestedDailyMinutes, null);
});

test('a past event is missed, not planned', () => {
  const p = plan([task('exam', { dueDate: '2026-12-31', isFixed: true })]);
  assert.equal(p.missed.length, 1);
  assert.equal(p.days.length, 0);
});

test('more events than free time does not break the plan', () => {
  const p = plan([
    task('exam', { dueDate: today, isFixed: true, estimateMinutes: 300 }),
    task('work'),
  ]);
  assert.deepEqual(ids(p, '2027-01-02'), ['work']);
});

test('work that does not fit in a year is reported', () => {
  const p = plan([task('huge', { estimateMinutes: 15 * 400 })], 15);
  assert.equal(p.unscheduled.length, 1);
});

test('finds a plan with no late task whenever one exists', () => {
  let seed = 7;
  const rand = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
  for (let run = 0; run < 300; run += 1) {
    const tasks = Array.from({ length: 1 + rand(8) }, (_, i) =>
      task(`t${i}`, { dueDate: addDays(today, rand(6)), estimateMinutes: 15 * (1 + rand(12)) }));
    // A full plan exists only if the work due by each day fits in the time up to that day.
    const possible = [0, 1, 2, 3, 4, 5].every((d) =>
      tasks.filter((t) => t.dueDate <= addDays(today, d))
        .reduce((sum, t) => sum + t.estimateMinutes, 0) <= 120 * (d + 1));
    assert.equal(plan(tasks).late.length === 0, possible);
  }
});

test('dates cross months and leap days', () => {
  assert.equal(addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
});

test('work finished today does not free up more time today', () => {
  const p = buildPlan({ tasks: [task('a', { estimateMinutes: 150 })], today, dailyMinutes: 120, workedToday: 90 });
  assert.deepEqual(p.days.map((d) => d.usedMinutes), [30, 120]);
});
