import { formatMinutes } from '../utils/format';

const SHADES = ['bg-pen', 'bg-[#4d5fd3]'];

/** One day as a bar: each block is a task, and its width is its time. Empty space is free time. */
export default function DayBar({ items, titleOf, dailyMinutes, workedMinutes = 0, tall = false }) {
  const used = workedMinutes + items.reduce((sum, item) => sum + item.minutes, 0);
  const full = Math.max(used, dailyMinutes);
  const width = (minutes) => ({ width: `${(minutes / full) * 100}%` });
  const label = [
    workedMinutes > 0 && `Done: ${formatMinutes(workedMinutes)}`,
    ...items.map((item) => `${titleOf(item.id)}: ${formatMinutes(item.minutes)}`),
    used < dailyMinutes && `Free: ${formatMinutes(dailyMinutes - used)}`,
  ].filter(Boolean).join(', ');

  return (
    <div role="img" aria-label={label} className={`flex w-full gap-0.5 overflow-hidden rounded-md bg-pen-soft ${tall ? 'h-12' : 'h-6'}`}>
      {workedMinutes > 0 && (
        <div style={width(workedMinutes)} className="flex items-center overflow-hidden bg-[#bfe3d0] px-2 text-sm font-semibold text-ok">{tall && <span className="truncate">Done</span>}</div>
      )}
      {items.map((item, i) => (
        <div
          key={item.id}
          title={`${titleOf(item.id)}, ${formatMinutes(item.minutes)}`}
          style={width(item.minutes)}
          className={`flex min-w-1 items-center overflow-hidden text-sm font-semibold text-white ${item.isFixed ? 'bg-ink' : SHADES[i % 2]}`}
        >
          {tall && item.minutes / full > 0.12 && <span className="truncate px-2">{titleOf(item.id)}</span>}
        </div>
      ))}
    </div>
  );
}
