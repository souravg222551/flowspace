const test = require('node:test');
const assert = require('node:assert/strict');
const { parseExtraction, cleanTask } = require('../src/services/extraction');

const today = '2027-01-01';
const message = 'Capgemini test on 12 Jan, 10 am.\nRegister by  8 Jan.';
// Dates the AI missed are tested in dates.test.js
const parse = (tasks) =>
  parseExtraction(JSON.stringify({ tasks }), message, today).filter((t) => !t.isMissedDate);

test('keeps a date that is supported by the message', () => {
  const [t] = parse([{ title: 'Register', dueDate: '2027-01-08', sourceQuote: 'register by 8 jan' }]);
  assert.equal(t.dueDate, '2027-01-08');
  assert.equal(t.warning, '');
});

test('warns when the quote is not in the message', () => {
  const [t] = parse([{ title: 'Pay fee', dueDate: '2027-01-09', sourceQuote: 'pay by 9 Jan' }]);
  assert.match(t.warning, /Check this date/);
  assert.equal(t.sourceQuote, '');
});

test('warns about past dates', () => {
  const [t] = parse([{ title: 'Register', dueDate: '2026-01-08', sourceQuote: 'Register by 8 Jan' }]);
  assert.match(t.warning, /already passed/);
});

test('removes impossible dates, bad values and empty titles', () => {
  const tasks = parse([
    { title: 'A', dueDate: '2027-02-30', isFixed: true, priority: 'urgent', estimateMinutes: -5 },
    { title: '  ' },
    null,
  ]);
  assert.equal(tasks.length, 1);
  assert.deepEqual(
    [tasks[0].dueDate, tasks[0].isFixed, tasks[0].priority, tasks[0].estimateMinutes],
    [null, false, 'medium', 30]
  );
});

test('reads JSON inside a code block and rejects other replies', () => {
  assert.equal(parseExtraction('```json\n{"tasks":[]}\n```', 'Hello', today).length, 0);
  assert.throws(() => parseExtraction('Sorry, no.', message, today));
  assert.throws(() => parseExtraction('{"items":[]}', message, today));
});

test('objects cannot be passed where text is expected', () => {
  assert.equal(cleanTask({ title: { $ne: '' } }).title, '');
});
