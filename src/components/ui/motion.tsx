"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

// Web Animations are used below (not CSS) so they also play on PCs with Windows "animation effects" off, like the spinning numbers.
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
const SOFT = { opacity: 0, filter: "blur(16px)" };
const SHARP = { opacity: 1, filter: "blur(0px)" };
// a page between two views: faint, not gone, so a slow one never leaves an empty screen
const AWAY = { opacity: 0.1, filter: "blur(16px)" };

/**
 * One highlight that stretches and slides to the chosen item. Put it inside a `relative` box and mark the chosen item with
 * data-pill; the items themselves sit above it (`relative z-10`).
 */
export function SlidingPill({ className }: { className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const last = useRef<{ left: number; top: number; width: number; height: number } | null>(null);
  const [style, setStyle] = useState<React.CSSProperties>({ opacity: 0 });
  useLayoutEffect(() => {
    const box = ref.current?.parentElement;
    if (!box) return;
    const place = () => {
      const el = box.querySelector<HTMLElement>("[data-pill]");
      if (!el) {
        if (last.current) setStyle({ opacity: 0 });
        last.current = null;
        return;
      }
      const next = { left: el.offsetLeft, top: el.offsetTop, width: el.offsetWidth, height: el.offsetHeight };
      const prev = last.current;
      if (prev && prev.left === next.left && prev.top === next.top && prev.width === next.width && prev.height === next.height) return;
      last.current = next;
      // the edge it is heading towards leaves first and the other drags behind, so the pill stretches on the way
      let transition = "none";
      if (prev) {
        const right = next.left > prev.left;
        const fast = `320ms ${EASE}`;
        const slow = "520ms cubic-bezier(0.65, 0, 0.35, 1)";
        transition = `left ${right ? slow : fast}, width ${right ? "420ms" : "520ms"} ${EASE}, top ${fast}, height ${fast}`;
      }
      setStyle({ ...next, opacity: 1, transition });
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(box);
    return () => ro.disconnect();
  });
  return <span ref={ref} aria-hidden="true" className={cn("pointer-events-none absolute", className)} style={style} />;
}

/**
 * Old content blurs away, then the new content comes into focus. Put `ref` on the content and make the change inside `swap`.
 */
export function useBlurSwap<T extends HTMLElement = HTMLDivElement>() {
  const ref = useRef<T>(null);
  const entering = useRef(false);
  const leaving = useRef<Animation | null>(null);
  const swap = (apply: () => void) => {
    const el = ref.current;
    leaving.current?.cancel();
    if (!el) return apply();
    const out = el.animate([SHARP, SOFT], { duration: 220, easing: "ease-in", fill: "forwards" });
    leaving.current = out;
    out.onfinish = () => {
      entering.current = true;
      apply();
    };
  };
  useLayoutEffect(() => {
    if (!entering.current) return;
    entering.current = false;
    leaving.current?.cancel();
    ref.current?.animate([SOFT, SHARP], { duration: 520, easing: "ease-out" });
  });
  return [ref, swap] as const;
}

/**
 * Switching pages from a main menu: the old page blurs and fades, then the new one comes into focus.
 * No filter stays behind once the new page is shown, so fixed pop-ups are not affected.
 */
export function BlurIn({ when, children }: { when: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const leaving = useRef<Animation | null>(null);
  const router = useRouter();

  // a plain click on another page in a main menu: fade out first, then go
  useEffect(() => {
    let timer = 0;
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const href = (e.target as Element).closest('nav[aria-label="เมนูหลัก"] a')?.getAttribute("href");
      if (!href?.startsWith("/") || href === window.location.pathname || !ref.current) return;
      e.preventDefault();
      leaving.current?.cancel();
      leaving.current = ref.current.animate([SHARP, AWAY], { duration: 220, easing: "ease-in", fill: "forwards" });
      window.clearTimeout(timer);
      timer = window.setTimeout(() => router.push(href), 220);
    };
    document.addEventListener("click", onClick, true);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("click", onClick, true);
    };
  }, [router]);

  // the new page stays blurred until its data has replaced the loading placeholders, then comes into focus once
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const hold = el.animate([AWAY, AWAY], { duration: 1, fill: "forwards" });
    leaving.current?.cancel();
    let enter: Animation | null = null;
    const reveal = () => {
      if (enter) return;
      watch.disconnect();
      window.clearTimeout(limit);
      enter = el.animate([AWAY, SHARP], { duration: 520, easing: "ease-out" });
      hold.cancel();
    };
    const check = () => {
      if (el.childElementCount && !el.querySelector(".animate-pulse, .animate-spin")) reveal();
    };
    const watch = new MutationObserver(check);
    watch.observe(el, { childList: true, subtree: true });
    const limit = window.setTimeout(reveal, 1500); // a slow server: show the placeholders rather than keep the page blurred
    check();
    return () => {
      watch.disconnect();
      window.clearTimeout(limit);
      hold.cancel();
      enter?.cancel();
    };
  }, [when]);
  return <div ref={ref}>{children}</div>;
}

/**
 * Charts draw themselves once they are actually on screen, and again when `key` (their data) changes. Mark the parts with data-grow:
 * "y" bars rise, "x" bars run sideways, "arc" a ring's circle fills, "wipe" a line is drawn from left to right.
 */
export function useGrow<T extends Element = HTMLDivElement>(key: string) {
  const ref = useRef<T>(null);
  useLayoutEffect(() => {
    const box = ref.current;
    if (!box) return;
    let order = 0;
    const anims = [...box.querySelectorAll<HTMLElement | SVGElement>("[data-grow]")].map((el) => {
      const kind = el.getAttribute("data-grow");
      let from: Keyframe;
      let to: Keyframe;
      if (kind === "arc") {
        from = { strokeDasharray: `0 ${(el.getAttribute("stroke-dasharray") ?? "").split(" ")[1]}` };
        to = { strokeDasharray: el.getAttribute("stroke-dasharray")! };
      } else if (kind === "wipe") {
        from = { clipPath: "inset(-10px 100% -10px -10px)" };
        to = { clipPath: "inset(-10px -10px -10px -10px)" };
      } else {
        el.style.transformBox = "fill-box"; // for shapes inside an SVG
        el.style.transformOrigin = kind === "x" ? "left" : "bottom";
        from = { transform: kind === "x" ? "scaleX(0)" : "scaleY(0)" };
        to = { transform: "none" };
      }
      const line = kind === "wipe";
      // the short wait lets the card holding the chart arrive first
      const anim = el.animate([from, to], { duration: line ? 1400 : 1100, delay: 450 + (line ? 500 : kind === "arc" ? 0 : order++ * 60), easing: "cubic-bezier(0.3, 0.8, 0.2, 1)", fill: "backwards" });
      anim.pause();
      return anim;
    });
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        anims.forEach((a) => a.play());
        seen.disconnect();
      },
      { threshold: 0.25 },
    );
    seen.observe(box);
    return () => {
      seen.disconnect();
      anims.forEach((a) => a.cancel());
    };
  }, [key]);
  return ref;
}
