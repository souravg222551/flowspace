// The user's own calendar date, not the UTC date.
export const localToday = () => {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

/** Accepts '2027-01-12' or a full date from the server. */
export const formatDate = (date) =>
  new Date(`${date.slice(0, 10)}T00:00:00`).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });

export const formatMinutes = (minutes) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h && `${h}h`, m && `${m}m`].filter(Boolean).join(' ') || '0m';
};

export const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

export const errorText = (err) => err.response?.data?.message || 'Cannot reach the server. Please try again.';
