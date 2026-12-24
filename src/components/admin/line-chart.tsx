"use client";

import { useState, type KeyboardEvent, type PointerEvent } from "react";
import { formatClock, formatDay, formatTime, formatValue, type Unit } from "./format";

type Line = { name: string; values: (number | null)[]; second?: boolean };
type Props = { title: string; lines: Line[]; since: number; step: number; unit: Unit; max?: number };

/** The next round number above the highest point, so the axis reads 0, half and full. */
function ceiling(value: number) {
  const size = 10 ** Math.floor(Math.log10(value));
  return ([1, 2, 4, 6, 8, 10].find((n) => n * size >= value) ?? 10) * size;
}

function path(values: (number | null)[], max: number) {
  let drawing = false;
  return values
    .map((value, i) => {
      if (value === null) {
        drawing = false;
        return "";
      }
      const point = `${(100 * (i + 0.5)) / values.length} ${100 - (100 * Math.min(value, max)) / max}`;
      // The h0 leaves a dot when a single measurement stands between two gaps.
      const command = drawing ? `L${point}` : `M${point}h0`;
      drawing = true;
      return command;
    })
    .join("");
}

export function LineChart({ title, lines, since, step, unit, max: fixed }: Props) {
  const [active, setActive] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const count = lines[0].values.length;
  const filled = Array.from({ length: count }, (_, i) => i).filter((i) => lines.some((l) => l.values[i] !== null));
  const max = fixed ?? ceiling(Math.max(1, ...lines.flatMap((l) => l.values.filter((v) => v !== null))));
  const long = count * step > 2 * 24 * 60 * 60_000;

  function point(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const at = ((event.clientX - box.left) / box.width) * count - 0.5;
    setActive(filled.reduce((best, i) => (Math.abs(i - at) < Math.abs(best - at) ? i : best), filled[0]));
  }
  function move(event: KeyboardEvent) {
    const position = active === null ? filled.length : filled.indexOf(active);
    if (event.key === "ArrowLeft") setActive(filled[Math.max(0, position - 1)]);
    else if (event.key === "ArrowRight") setActive(filled[Math.min(filled.length - 1, position + 1)]);
    else if (event.key === "Escape") setActive(null);
    else return;
    event.preventDefault();
  }

  const x = active === null ? 0 : (100 * (active + 0.5)) / count;
  const values = (i: number) => lines.map((l) => ({ ...l, value: l.values[i] ?? null }));

  return (
    <figure className="chart">
      <figcaption>
        <h3>{title}</h3>
        {lines.length > 1 && (
          <ul className="legend">
            {lines.map((l) => (
              <li key={l.name} data-second={l.second}>
                {l.name}
              </li>
            ))}
          </ul>
        )}
      </figcaption>
      {filled.length === 0 ? (
        <p className="empty">No measurements in this period.</p>
      ) : (
        <>
          <div className="plot">
            <div className="ticks" aria-hidden="true">
              {[max, max / 2, 0].map((v) => (
                <span key={v}>{formatValue(v, unit)}</span>
              ))}
            </div>
            <div
              className="area"
              role="group"
              tabIndex={0}
              aria-label={`${title}. Use the left and right arrow keys to read values.`}
              onPointerMove={point}
              onPointerDown={point}
              onPointerLeave={() => setActive(null)}
              onBlur={() => setActive(null)}
              onKeyDown={move}
            >
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                <path className="gridline" d="M0 0H100M0 50H100M0 100H100" />
                {lines.map((l) => (
                  <path key={l.name} className="line" data-second={l.second} d={path(l.values, max)} />
                ))}
              </svg>
              {active !== null && (
                <>
                  <span className="cross" style={{ left: `${x}%` }} />
                  {values(active).map(
                    (l) =>
                      l.value !== null && (
                        <span
                          key={l.name}
                          className="dot"
                          data-second={l.second}
                          style={{ left: `${x}%`, bottom: `${(100 * Math.min(l.value, max)) / max}%` }}
                        />
                      ),
                  )}
                  <p className="tip" role="status" style={x > 50 ? { right: `${100 - x}%` } : { left: `${x}%` }}>
                    {values(active).map((l) => (
                      <span key={l.name}>
                        <b>{l.value === null ? "No data" : formatValue(l.value, unit)}</b> {lines.length > 1 && l.name}
                      </span>
                    ))}
                    <span>{formatTime(since + active * step)}</span>
                  </p>
                </>
              )}
            </div>
            <div className="times" aria-hidden="true">
              {[0, 0.25, 0.5, 0.75, 1].map((part) => {
                const at = since + part * count * step;
                return <span key={part}>{part === 1 ? "Now" : long ? formatDay(at) : formatClock(at)}</span>;
              })}
            </div>
          </div>
          <details className="as-table" onToggle={(event) => setTable(event.currentTarget.open)}>
            <summary>Show as table</summary>
            {table && (
              <div className="scroll">
                <table>
                  <thead>
                    <tr>
                      <th>From</th>
                      {lines.map((l) => (
                        <th key={l.name}>{l.name}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filled.toReversed().map((i) => (
                      <tr key={i}>
                        <td>{formatTime(since + i * step)}</td>
                        {values(i).map((l) => (
                          <td key={l.name}>{l.value === null ? "No data" : formatValue(l.value, unit)}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </details>
        </>
      )}
    </figure>
  );
}
