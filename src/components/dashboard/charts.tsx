"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { formatNumber } from "@/lib/format";
import { useGrow } from "@/components/ui/motion";

/**
 * A number that counts up from 0 to its value when it appears, and from the old value to the new one when it changes (a new filter).
 * Text that is not a number (a dash) is shown as it is. Driven from script, so it also plays where Windows animation effects are off.
 */
export function CountText({ text }: { text: string }) {
  const target = Number(text.replace(/,/g, ""));
  const places = text.split(".")[1]?.length ?? 0;
  const [value, setValue] = useState(0);
  const shown = useRef(0);
  useEffect(() => {
    if (!Number.isFinite(target)) return;
    const from = shown.current;
    let frame = 0;
    let start: number | null = null;
    const step = (now: number) => {
      start ??= now;
      const t = Math.min(1, (now - start) / 1600);
      shown.current = from + (target - from) * (1 - (1 - t) ** 3); // fast at first, easing into the final figure
      setValue(shown.current);
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target]);
  if (!Number.isFinite(target)) return <>{text}</>;
  return (
    <span className="tabular" role="img" aria-label={text}>
      {value === target ? text : value.toLocaleString("en-US", { minimumFractionDigits: places, maximumFractionDigits: places })}
    </span>
  );
}

/** A ring split by status, the total in the middle, and a legend that carries the numbers. */
export function StatusDonut({ segments }: { segments: { label: string; value: number; dot: string; stroke: string; href?: string }[] }) {
  const ring = useGrow<SVGSVGElement>(segments.map((s) => s.value).join());
  const total = segments.reduce((a, s) => a + s.value, 0);
  const R = 46;
  const C = 2 * Math.PI * R;
  const gap = segments.filter((s) => s.value > 0).length > 1 ? 3 : 0;
  let offset = 0;
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-6">
      <div className="relative size-48 shrink-0 sm:size-56" role="img" aria-label={segments.map((s) => `${s.label} ${s.value}`).join(", ")}>
        <svg ref={ring} viewBox="0 0 120 120" className="size-full -rotate-90">
          <circle cx="60" cy="60" r={R} fill="none" strokeWidth="13" style={{ stroke: "var(--muted)" }} />
          {total > 0 &&
            segments
              .filter((s) => s.value > 0)
              .map((s) => {
                const len = (s.value / total) * C;
                const dash = Math.max(0, len - gap);
                const el = (
                  <circle
                    key={s.label}
                    cx="60"
                    cy="60"
                    r={R}
                    fill="none"
                    strokeWidth="13"
                    strokeLinecap={gap ? "round" : "butt"}
                    className={s.stroke}
                    data-grow="arc"
                    strokeDasharray={`${dash} ${C}`}
                    strokeDashoffset={-offset}
                  />
                );
                offset += len;
                return el;
              })}
        </svg>
        <div className="absolute inset-0 grid place-content-center text-center">
          <span className="tabular text-5xl font-bold leading-none tracking-[-0.02em]">
            <CountText text={formatNumber(total)} />
          </span>
          <span className="mt-1.5 text-sm text-muted-foreground">รายการ</span>
        </div>
      </div>
      <ul className="grid w-full gap-1.5 text-sm">
        {segments.map((s) => (
          <li key={s.label}>
            {(() => {
              const body = (
                <>
                  <span className="inline-flex items-center gap-2">
                    <i className={`size-2.5 rounded-full ${s.dot}`} aria-hidden="true" />
                    {s.label}
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <b className="tabular">{formatNumber(s.value)}</b>
                    <span className="tabular w-10 text-right text-xs text-muted-foreground">{total ? Math.round((s.value / total) * 100) : 0}%</span>
                  </span>
                </>
              );
              const row = "grow flex items-center justify-between gap-3 rounded-xl bg-muted/50 px-3 py-1.5";
              // a status with something in it opens the register filtered to it; an empty one is not a link
              return s.href && s.value > 0 ? (
                <Link href={s.href} className={`${row} hover:bg-primary-soft hover:text-primary`}>{body}</Link>
              ) : (
                <div className={`${row} ${s.value === 0 ? "opacity-60" : ""}`}>{body}</div>
              );
            })()}
          </li>
        ))}
      </ul>
    </div>
  );
}
