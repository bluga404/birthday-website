import { countdownParts } from '../../lib/time';

type Props = { now: number; target: number };

export function Countdown({ now, target }: Props) {
  const parts = countdownParts(now, target);
  const units = [
    ['days', parts.days],
    ['hours', parts.hours],
    ['minutes', parts.minutes],
    ['seconds', parts.seconds],
  ] as const;

  return (
    <div className="countdown" role="timer" aria-label="Time until the birthday reveal">
      {units.map(([label, value]) => (
        <div className="countdown__unit" key={label}>
          <span className="countdown__number">{String(value).padStart(2, '0')}</span>
          <span className="countdown__label">{label}</span>
        </div>
      ))}
    </div>
  );
}
