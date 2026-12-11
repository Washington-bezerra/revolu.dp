import type { Segment } from "../../domain/time";

// Janela mínima: 06:00 às 22:00. A janela cresce para caber batidas antes ou depois dela,
// com uma folga de uma hora. Limite: o dia termina em 24:00; jornada que cruza a meia-noite
// ainda não é representada (atalho: o cálculo de ponto precisa de datas, não só minutos).
const MIN_START = 6 * 60;
const MIN_END = 22 * 60;
const DAY_END = 24 * 60;

export interface TimelineWindow {
  start: number;
  end: number;
}

export function timelineWindow(points: number[]): TimelineWindow {
  const lo = Math.min(MIN_START, ...points.map((p) => Math.floor(p / 60) * 60 - 60));
  const hi = Math.max(MIN_END, ...points.map((p) => Math.ceil(p / 60) * 60 + 60));
  return { start: Math.max(0, lo), end: Math.min(DAY_END, hi) };
}

interface DayTimelineProps {
  work: Segment[];
  rest: Segment[];
  now: number;
  exit: number | null;
}

export function DayTimeline({ work, rest, now, exit }: DayTimelineProps) {
  const remainingEnd = exit !== null && exit > now ? exit : null;
  const points = [now, ...work.flat(), ...rest.flat(), ...(remainingEnd !== null ? [remainingEnd] : [])];
  const { start, end } = timelineWindow(points);
  const span = end - start;

  const pos = (minute: number) => ((Math.min(Math.max(minute, start), end) - start) / span) * 100;
  const hours: number[] = [];
  for (let h = Math.ceil(start / 60); h * 60 <= end; h++) {
    if (h % 2 === 0) hours.push(h);
  }

  // Função, não componente: evita recriar um componente a cada render.
  const bar = (from: number, to: number, className: string, key: string) => {
    const left = pos(from);
    const width = Math.max(0, pos(to) - left);
    return (
      <div
        key={key}
        className={`absolute inset-y-2 rounded-lg transition-[left,width] duration-700 ease-out ${className}`}
        style={{ left: `${left}%`, width: `${width}%` }}
      />
    );
  };

  return (
    <figure aria-label="Linha do dia" className="select-none">
      <div className="relative h-16 overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
        {rest.map(([s, e]) => bar(s, e, "bg-muted/35", `r-${s}`))}
        {work.map(([s, e]) =>
          bar(s, e, "bg-accent shadow-[0_0_24px_-6px_var(--color-accent)]", `w-${s}`),
        )}
        {remainingEnd !== null && bar(now, remainingEnd, "border border-dashed border-accent/60 bg-accent/10", "remaining")}
        <div
          className="absolute inset-y-0 w-px bg-text transition-[left] duration-700 ease-out"
          style={{ left: `${pos(now)}%` }}
        />
      </div>
      <div className="relative mt-2 h-4 text-xs text-muted">
        {hours.map((h) => (
          <span key={h} className="tnum absolute -translate-x-1/2" style={{ left: `${pos(h * 60)}%` }}>
            {String(h).padStart(2, "0")}
          </span>
        ))}
      </div>
    </figure>
  );
}
