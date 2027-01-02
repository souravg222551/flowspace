/** Shows a message with the given quotes marked in yellow, so people can see where each task came from. */
export default function MarkedText({ text, quotes }) {
  const lower = text.toLowerCase();
  const spots = quotes
    .map((quote) => ({ start: lower.indexOf(quote.toLowerCase()), length: quote.length }))
    .filter((spot) => spot.length > 0 && spot.start >= 0)
    .sort((a, b) => a.start - b.start);

  const parts = [];
  let end = 0;
  for (const { start, length } of spots) {
    if (start + length <= end) continue; // already marked
    const from = Math.max(start, end);
    parts.push(text.slice(end, from), <mark key={from}>{text.slice(from, start + length)}</mark>);
    end = start + length;
  }
  return <>{parts}{text.slice(end)}</>;
}
