"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Boxes, ClipboardCheck, Eye, EyeOff, IdCard, LockKeyhole, ScanQrCode, UserRound } from "lucide-react";
import { safeNextPath, type AuthConfig } from "@shared/index";
import { ThemeToggle } from "@/components/theme-toggle";
import { apiSend } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useApi } from "@/lib/use-api";

const ERRORS: Record<string, string> = {
  cmu_disabled: "ยังไม่เปิดใช้การเข้าสู่ระบบด้วย CMU Account",
  cmu_state: "การเข้าสู่ระบบหมดอายุหรือไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง",
  cmu_failed: "เชื่อมต่อ CMU Account ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง",
  cmu_domain: "ต้องใช้บัญชี @cmu.ac.th เท่านั้น",
  inactive: "บัญชีนี้ถูกปิดการใช้งาน กรุณาติดต่อผู้ดูแลระบบ",
};

// After a good sign-in the button squeezes in from left and right into a small pill, then fades away; the page changes when it is gone.
// Web Animations (not CSS) so it still plays when the system has animation effects switched off.
async function squeezeButton(btn: HTMLButtonElement | null, label: HTMLSpanElement | null) {
  if (!btn || typeof btn.animate !== "function") return;
  const box = btn.getBoundingClientRect();
  const start = getComputedStyle(btn).opacity;
  btn.style.justifySelf = "center";
  btn.style.width = `${box.width}px`;
  btn.style.overflow = "hidden";
  btn.style.position = "relative";
  // The colour band: the main gradient floods the button, then squeezes in and fades together with it.
  const band = document.createElement("span");
  band.setAttribute("aria-hidden", "true");
  band.style.cssText = "position:absolute;inset:0;border-radius:inherit;background:var(--grad);pointer-events:none;";
  btn.appendChild(band);
  band.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: "ease-out", fill: "forwards" });
  label?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: "forwards" });
  const glow = "0 0 0 0 transparent";
  const shrink = btn.animate(
    [
      { width: `${box.width}px`, opacity: start, borderRadius: "12px", boxShadow: glow },
      { width: `${box.height}px`, opacity: 1, borderRadius: "9999px", boxShadow: "0 0 26px 4px color-mix(in oklab, var(--primary) 70%, transparent)" },
    ],
    { duration: 480, easing: "cubic-bezier(0.65, 0, 0.35, 1)", fill: "forwards" },
  );
  await shrink.finished.catch(() => undefined);
  const fade = btn.animate(
    [
      { width: `${box.height}px`, opacity: 1, transform: "scale(1)", boxShadow: "0 0 26px 4px color-mix(in oklab, var(--primary) 70%, transparent)" },
      { width: `${box.height}px`, opacity: 0, transform: "scale(0.5)", boxShadow: "0 0 60px 18px color-mix(in oklab, var(--primary) 0%, transparent)" },
    ],
    { duration: 300, easing: "ease-in", fill: "forwards" },
  );
  await fade.finished.catch(() => undefined);
}

const input =
  "h-14 w-full rounded-2xl border border-border bg-background/60 pl-12 pr-4 text-base text-foreground outline-none transition-[border-color,box-shadow] placeholder:text-muted-foreground/60 focus:border-primary focus:shadow-[0_0_0_4px_color-mix(in_oklab,var(--primary)_22%,transparent)]";

export function LoginForm() {
  const sp = useSearchParams();
  const { refresh } = useAuth();
  const { data: cfg } = useApi<AuthConfig>("/auth/config");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  // Signed in for good (a year since the last visit, renewed each time the site is used) is the default, so a phone that scans a QR
  // code stays signed in. The box is un-ticked only for a shared computer, and that choice is kept per browser.
  const [remember, setRemember] = useState(true);
  useEffect(() => {
    try {
      if (localStorage.getItem("remember-me") === "0") setRemember(false);
    } catch {
      /* storage can be unavailable (private mode): the box simply stays ticked */
    }
  }, []);
  const changeRemember = (on: boolean) => {
    setRemember(on);
    try {
      localStorage.setItem("remember-me", on ? "1" : "0");
    } catch {
      /* ignore */
    }
  };
  // On a computer the login screen is exactly one screen tall, so lock the document: the mouse wheel can never scroll the page behind it.
  // Phones keep normal page behaviour (their browser bars and keyboard resize the screen).
  useEffect(() => {
    if (!window.matchMedia("(min-width: 1024px)").matches) return;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, []);
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const submitBtn = useRef<HTMLButtonElement>(null);
  const submitLabel = useRef<HTMLSpanElement>(null);
  const [error, setError] = useState<string | null>(ERRORS[sp.get("error") ?? ""] ?? null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await apiSend("POST", "/auth/login", { username, password, remember });
      await squeezeButton(submitBtn.current, submitLabel.current);
      await refresh(); // AuthProvider then moves to "/"
    } catch (err) {
      setError(err instanceof Error ? err.message : "เข้าสู่ระบบไม่สำเร็จ");
      setBusy(false);
    }
  }

  return (
    <div className="relative isolate grid min-h-dvh overflow-hidden lg:h-dvh lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)]">
      <div className="login-bg" aria-hidden="true" />

      {/* brand side: one calm statement, the name large in the middle of soft rings */}
      <aside className="login-panel relative hidden flex-col items-center justify-center overflow-hidden p-12 text-center text-white lg:flex">
        <div className="login-rings" aria-hidden="true">
          <span style={{ width: 380, height: 380 }} />
          <span style={{ width: 620, height: 620 }} />
          <span style={{ width: 860, height: 860 }} />
          <span style={{ width: 1100, height: 1100 }} />
        </div>

        <span className="login-mark grid size-28 place-items-center rounded-[32px]" aria-hidden="true">
          <svg viewBox="0 0 24 24" className="size-14" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2" />
            <rect x="7" y="7.5" width="10" height="7" rx="1" />
            <path d="M10 17.5h4M12 14.5v3" />
          </svg>
        </span>
        <h2 className="mt-8 text-5xl font-bold leading-none tracking-[-0.03em] xl:text-[56px]">Green-CMU Asset</h2>
        <p className="mt-3 text-2xl text-[#8be3b3]">Asset &amp; Maintenance</p>
        <span className="mt-8 h-px w-16 bg-white/30" aria-hidden="true" />
        <p className="mt-8 text-xl text-white/80">ทะเบียนครุภัณฑ์และงานซ่อมบำรุง</p>

        <ul style={{ position: "absolute" }} className="inset-x-0 bottom-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-2 px-8 text-sm text-white/60">
          {[
            { Icon: Boxes, text: "ทะเบียนอุปกรณ์" },
            { Icon: ScanQrCode, text: "สแกน QR Code" },
            { Icon: ClipboardCheck, text: "ใบงานซ่อม" },
          ].map(({ Icon, text }) => (
            <li key={text} className="flex items-center gap-2">
              <Icon className="size-4 text-[#8be3b3]" aria-hidden="true" /> {text}
            </li>
          ))}
        </ul>
      </aside>

      {/* form side: flat and calm, the form is the only thing on it */}
      <main className="relative grid place-items-center px-5 py-10 sm:px-10">
        <div className="absolute right-4 top-4 z-10 sm:right-6 sm:top-6">
          <ThemeToggle />
        </div>
        <div className="w-full max-w-[460px]">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <span className="grid size-12 place-items-center rounded-xl brand-mark" aria-hidden="true">
              <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2" />
                <rect x="7" y="7.5" width="10" height="7" rx="1" />
                <path d="M10 17.5h4M12 14.5v3" />
              </svg>
            </span>
            <span className="leading-tight">
              <span className="block text-lg font-bold">Green-CMU Asset</span>
              <span className="block text-sm text-muted-foreground">Asset &amp; Maintenance</span>
            </span>
          </div>

          <h1 className="sr-only">เข้าสู่ระบบ</h1>
          <p className="text-lg text-muted-foreground">เข้าสู่ระบบเพื่อจัดการครุภัณฑ์และงานซ่อมบำรุง</p>

          {error && (
            <p role="alert" className="mt-6 rounded-2xl border border-bad/25 bg-bad-soft px-4 py-3 text-sm text-bad">
              {error}
            </p>
          )}

          {/* always shown; until the CMU OAuth keys are configured the click only explains that it is not ready */}
          <a
            href={`/api/v1/auth/cmu/start?${new URLSearchParams({ ...(remember ? { remember: "1" } : {}), next: safeNextPath(sp.get("next")) })}`}
            onClick={(e) => {
              if (cfg && !cfg.cmuEnabled) {
                e.preventDefault();
                setError(ERRORS.cmu_disabled);
              }
            }}
            className="mt-6 flex h-14 items-center justify-center gap-2.5 rounded-2xl border border-primary/30 bg-primary-soft px-4 text-base font-bold text-primary transition-colors hover:border-primary/60"
          >
            <IdCard className="size-6" aria-hidden="true" />
            เข้าสู่ระบบด้วย CMU Account
          </a>
          <div className="my-6 flex items-center gap-4 text-sm text-muted-foreground" aria-hidden="true">
            <span className="h-px flex-1 bg-border" />
            หรือใช้ชื่อผู้ใช้
            <span className="h-px flex-1 bg-border" />
          </div>

          <form onSubmit={submit} className="grid gap-5">
            <label className="grid gap-2 text-sm font-semibold">
              ชื่อผู้ใช้ (Username)
              <span className="relative block">
                <UserRound className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <input className={input} value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" autoCapitalize="none" spellCheck={false} required />
              </span>
            </label>
            <label className="grid gap-2 text-sm font-semibold">
              รหัสผ่าน (Password)
              <span className="relative block">
                <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <input className={`${input} pr-14`} type={showPw ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  aria-label={showPw ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
                  className="absolute right-2 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-xl text-muted-foreground hover:text-foreground"
                >
                  {showPw ? <EyeOff className="size-5" aria-hidden="true" /> : <Eye className="size-5" aria-hidden="true" />}
                </button>
              </span>
            </label>
            <label className="flex min-h-10 items-center gap-3 text-[15px]">
              <input type="checkbox" className="size-5 accent-[var(--primary)]" checked={remember} onChange={(e) => changeRemember(e.target.checked)} />
              จดจำฉันไว้ในอุปกรณ์นี้
            </label>
            <button
              ref={submitBtn}
              type="submit"
              disabled={busy}
              className="login-submit h-14 whitespace-nowrap rounded-2xl px-4 text-base font-bold disabled:opacity-50"
            >
              <span ref={submitLabel}>{busy ? "กำลังเข้าสู่ระบบ..." : "เข้าสู่ระบบ"}</span>
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
