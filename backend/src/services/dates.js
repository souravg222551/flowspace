// Finds written dates in a message without AI, so that a date the AI missed is never lost.
// Understands "12 January", "12th Jan 2027", "January 12" and "12/01/2027" (day first).

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const MONTH = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
const YEAR = '(?:,?\\s+(\\d{4}))?';

// In the second pattern, small "may" and "march" are usually verbs, as in "you may 2 times".
const PATTERNS = [
  { regex: new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?(?:\\s+of)?[\\s-]+${MONTH}\\b\\.?${YEAR}`, 'gi'), read: (m) => [m[1], m[2], m[3]] },
  { regex: new RegExp(`\\b${MONTH}\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b(?!:)${YEAR}`, 'gi'), read: (m) => (/^(may|march|mar)$/.test(m[1]) ? null : [m[2], m[1], m[3]]) },
  { regex: /\b(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})\b/g, read: (m) => [m[1], Number(m[2]), m[3]] },
];

// A date with no year is the next time it comes. If that is this far away, it was probably in the past.
const MAX_DAYS_AHEAD = 300;

const toDate = (year, month, day) => {
  const d = new Date(Date.UTC(year, month - 1, day));
  return d.getUTCMonth() === month - 1 && d.getUTCDate() === day ? d.toISOString().slice(0, 10) : null;
};

const resolve = ([dayText, monthText, yearText], today) => {
  const day = Number(dayText);
  const month = typeof monthText === 'number' ? monthText : MONTHS.indexOf(monthText.slice(0, 3).toLowerCase()) + 1;
  if (yearText) return toDate(Number(yearText), month, day);

  const thisYear = Number(today.slice(0, 4));
  const date = [thisYear, thisYear + 1].map((year) => toDate(year, month, day)).find((d) => d && d >= today);
  const daysAhead = date && (Date.parse(date) - Date.parse(today)) / 86400000;
  return date && daysAhead <= MAX_DAYS_AHEAD ? date : null;
};

/** Returns each date from today on, with the sentence it is in. */
const findDates = (message, today) => {
  const found = new Map();
  for (const sentence of message.split(/(?<=[.!?])\s+(?=[A-Z])|\n+/)) {
    for (const { regex, read } of PATTERNS) {
      for (const match of sentence.matchAll(regex)) {
        const parts = read(match);
        const date = parts && resolve(parts, today);
        if (date && date >= today && !found.has(date)) found.set(date, sentence.trim());
      }
    }
  }
  return [...found].map(([date, sentence]) => ({ date, sentence }));
};

module.exports = { findDates };
