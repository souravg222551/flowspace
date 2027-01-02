const test = require('node:test');
const assert = require('node:assert/strict');
const { findDates } = require('../src/services/dates');
const { parseExtraction } = require('../src/services/extraction');

const today = '2027-01-02';
const dates = (message) => findDates(message, today).map((d) => d.date);

test('reads common ways to write a date', () => {
  for (const text of ['12 January', '12th Jan', '12 of January 2027', 'January 12', 'Jan. 12th, 2027', '12-Jan', '12/01/2027', '12 JAN 2027']) {
    assert.deepEqual(dates(`Test on ${text} at 10 am.`), ['2027-01-12'], text);
  }
});

test('ignores text that is not a coming date', () => {
  for (const text of ['You may 5 times retry', '31 February', 'Posted on 28 December', '12 January 2026', 'Room 12, 10 am', 'Version 1.2.3', 'In March 2027', 'Call 98765 43210', 'We march 10:30 am']) {
    assert.deepEqual(dates(text), [], text);
  }
});

// The real message and reply that showed the problem
const message = 'Capgemini test on 12 January at 10 am. Register by 8 January. Practise aptitude for 5 hours before the test. Bring your resume and ID card.';
const reply = (tasks) => JSON.stringify({ tasks });
const register = { title: 'Register', dueDate: '2027-01-08', sourceQuote: 'Register by 8 January.' };

test('adds an event the AI missed', () => {
  const tasks = parseExtraction(reply([register]), message, today);
  assert.equal(tasks.length, 2);
  assert.equal(tasks[0].title, 'Capgemini test on 12 January at 10 am');
  assert.deepEqual([tasks[0].dueDate, tasks[0].isFixed, tasks[0].isMissedDate], ['2027-01-12', true, true]);
});

test('adds a missed deadline as work, not as an event', () => {
  const [task] = parseExtraction(reply([{ title: 'Attend test', dueDate: '2027-01-12', isFixed: true, sourceQuote: 'test on 12 January' }]), message, today);
  assert.deepEqual([task.dueDate, task.isFixed], ['2027-01-08', false]);
});

test('adds nothing when every date has a task', () => {
  const event = { title: 'Attend test', dueDate: '2027-01-12', isFixed: true, sourceQuote: 'test on 12 January' };
  assert.equal(parseExtraction(reply([register, event]), message, today).length, 2);
});
