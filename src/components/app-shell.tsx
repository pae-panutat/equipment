"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Boxes, Database, LayoutDashboard, LogOut, Menu, MoreHorizontal, Monitor, History, CalendarDays, FileBarChart, Building2 } from "lucide-react";
import { ROLE_LABEL } from "@shared/index";
import { Modal } from "@/components/ui/modal";
import { RailTip } from "@/components/ui/rail-tip";
import { ThemeToggle } from "@/components/theme-toggle";
import { NotificationBell } from "@/components/notification-bell";
import { UserAvatar, UserIcon } from "@/components/ui/user-icon";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { BlurIn, SlidingPill } from "@/components/ui/motion";

type NavItem = { href: string; label: string; short?: string; icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean | "true" }> };

// The menu is split into groups separated by a divider; a group may have a small heading (shown when the sidebar is open).
const MAIN: NavItem[] = [
  { href: "/", label: "ภาพรวม", icon: LayoutDashboard },
  { href: "/assets", label: "ทะเบียนอุปกรณ์", short: "อุปกรณ์", icon: Boxes },
  { href: "/building", label: "3D", short: "3D", icon: Building2 },
  { href: "/calendar", label: "ปฏิทินบำรุงรักษา", short: "ปฏิทิน", icon: CalendarDays },
  { href: "/reports", label: "รายงาน", icon: FileBarChart },
];
const ADMIN: NavItem[] = [
  { href: "/master", label: "ข้อมูลหลัก", icon: Database },
  { href: "/users", label: "ผู้ใช้งาน", icon: UserIcon },
  { href: "/audit", label: "ประวัติการแก้ไข", icon: History },
];

/** compact = the folded sidebar: icons only (the name is still the tooltip and the screen-reader label). */
function NavLinks({ onNavigate, compact = false }: { onNavigate?: () => void; compact?: boolean }) {
  const pathname = usePathname();
  const { user } = useAuth();
  const groups: { heading?: string; items: NavItem[] }[] = [{ items: MAIN }];
  if (user?.role === "super_admin") groups.push({ heading: "ผู้ดูแลระบบ", items: ADMIN });
  const row = cn("nav-link grow-menu relative z-10 flex min-h-10 items-center gap-3 rounded-2xl text-sm", compact ? "justify-center px-0" : "px-3.5");

  // The highlight (indigo pill in dark, white tab in light) is one shared element. It rests on the current page and, when another page is chosen, travels there. It moves like a drop of liquid: it
  // thins into a capsule while reaching for the new item, pulls its tail in, then lands with a small wobble. Web Animations, so it also
  // plays where Windows animation effects are off.
  const nav = useRef<HTMLElement>(null);
  const last = useRef<{ top: number; bottom: number } | null>(null);
  const mark = useRef<HTMLSpanElement>(null);
  const [pill, setPill] = useState<{ top: number; bottom: number } | null>(null);
  const activeHref = [...MAIN, ...ADMIN].find((i) => (i.href === "/" ? pathname === "/" : pathname.startsWith(i.href)))?.href ?? null;
  const target = activeHref;
  const targetRef = useRef(target);
  targetRef.current = target;
  useLayoutEffect(() => {
    const place = () => {
      const box = nav.current;
      const key = targetRef.current;
      const link = key ? box?.querySelector<HTMLElement>(`a[data-nav="${key}"]`) : null;
      if (!box || !link || !key) {
        last.current = null;
        setPill(null);
        return;
      }
      // layout positions (offsetTop), not getBoundingClientRect: a hovered item is scaled up, and the pill must not follow that
      const top = link.offsetTop;
      const bottom = box.offsetHeight - (link.offsetTop + link.offsetHeight);
      const prev = last.current;
      // nothing moved: leave a running animation alone (the observer below also reports once as soon as it starts watching)
      if (prev && prev.top === top && prev.bottom === bottom) return;
      last.current = { top, bottom };
      setPill({ top, bottom });
      if (!prev) return; // first appearance: just be there
      // dark theme: a solid box whose leading edge goes first while the trailing edge catches up
      if (document.documentElement.classList.contains("dark")) {
        const lead = top > prev.top ? "bottom" : "top";
        for (const edge of ["top", "bottom"] as const) {
          const from = edge === "top" ? prev.top : prev.bottom;
          const to = edge === "top" ? top : bottom;
          mark.current?.animate([{ [edge]: `${from}px` }, { [edge]: `${to}px` }], { duration: edge === lead ? 360 : 550, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
        }
        return;
      }
      // t/b: distance from the top and bottom of the menu; x: how far each side is pinched in; r: corner radius
      const shape = (t: number, b: number, x: number, r: number) => ({ top: `${t}px`, bottom: `${b}px`, left: `${x}px`, right: `${x}px`, borderRadius: `${r}px` });
      const down = top > prev.top;
      const reach = shape(Math.min(prev.top, top), Math.min(prev.bottom, bottom), 22, 60);
      // landing: first squashed against the far side (shorter, full width), then a little taller than rest, then still
      const squash = shape(top + (down ? 7 : 0), bottom + (down ? 0 : 7), 0, 18);
      const rebound = shape(top - (down ? 3 : 0), bottom - (down ? 0 : 3), 4, 22);
      mark.current?.animate(
        [
          { ...shape(prev.top, prev.bottom, 0, 16), easing: "cubic-bezier(0.5, 0, 0.75, 0.4)" },
          { ...reach, offset: 0.34, easing: "cubic-bezier(0.2, 0.7, 0.3, 1)" },
          { ...squash, offset: 0.64, easing: "ease-in-out" },
          { ...rebound, offset: 0.82, easing: "ease-in-out" },
          shape(top, bottom, 0, 16),
        ],
        { duration: 780 },
      );
    };
    place();
    const box = nav.current;
    if (!box) return;
    const ro = new ResizeObserver(place);
    ro.observe(box);
    return () => ro.disconnect();
  }, [target, compact, user?.role]);

  return (
    <nav
      ref={nav}
      aria-label="เมนูหลัก"
      className="relative flex flex-col"
    >
      <span
        aria-hidden="true"
        className="nav-mark pointer-events-none absolute inset-x-0 rounded-2xl bg-primary"
        ref={mark}
        style={pill ? { top: pill.top, bottom: pill.bottom, opacity: 1 } : { top: 0, bottom: 0, opacity: 0 }}
      />
      {groups.map((g, i) => (
        <div key={g.heading ?? "main"} role="group" aria-label={g.heading} className={cn("flex flex-col gap-1", i > 0 && "mt-3 border-t border-border pt-3")}>
          {g.heading && !compact && <p className="px-3.5 pb-1 text-xs text-muted-foreground">{g.heading}</p>}
          {g.items.map(({ href, label, icon: Icon }) => {
            const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <RailTip key={href} label={label} icon={Icon} enabled={compact}>
              <Link
                href={href}
                data-nav={href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={cn(row, active ? "font-bold text-primary-foreground" : "text-muted-foreground hover:text-primary")}
              >
                <Icon className="size-[18px] shrink-0" aria-hidden="true" />
                <span className={compact ? "sr-only" : undefined}>{label}</span>
              </Link>
              </RailTip>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

/** Phone only: the menu sits at the bottom of the screen like a mobile app; the admin pages open from "เพิ่มเติม". */
function BottomNav() {
  const pathname = usePathname();
  const { user } = useAuth();
  const [more, setMore] = useState(false);
  useEffect(() => setMore(false), [pathname]);
  const admin = user?.role === "super_admin";
  const is = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  const adminActive = ADMIN.some((i) => is(i.href));
  const cell = "flex min-h-[68px] flex-1 flex-col items-center justify-center gap-1 px-1 text-xs leading-tight transition-colors";
  return (
    <>
      {more && admin && (
        <div className="fixed inset-0 z-40 lg:hidden print:hidden" onClick={() => setMore(false)}>
          <div
            className="absolute inset-x-3 bottom-[calc(6.25rem+env(safe-area-inset-bottom))] grid gap-1 rounded-2xl border border-border bg-popover p-2 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="px-3 pt-1 text-xs text-muted-foreground">ผู้ดูแลระบบ</p>
            {ADMIN.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                aria-current={is(href) ? "page" : undefined}
                className={cn("flex min-h-10 items-center gap-3 rounded-xl px-3 text-sm", is(href) ? "bg-primary-soft font-bold text-primary" : "hover:bg-muted")}
              >
                <Icon className="size-[18px]" aria-hidden="true" />
                {label}
              </Link>
            ))}
          </div>
        </div>
      )}
      <nav aria-label="เมนูหลัก" className="fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-40 mx-auto max-w-xl bottom-nav rounded-[28px] border border-border bg-card/95 px-1.5 shadow-[0_18px_40px_-12px_rgb(40_28_90/0.35),0_4px_10px_rgb(40_28_90/0.10)] backdrop-blur-xl lg:hidden print:hidden">
        <div className="relative flex">
          <SlidingPill className="rounded-full bg-primary-soft" />
          {MAIN.map(({ href, label, short, icon: Icon }) => (
            <Link key={href} href={href} aria-current={is(href) ? "page" : undefined} aria-label={label} className={cn(cell, is(href) ? "font-bold text-primary" : "text-muted-foreground")}>
              <span data-pill={(is(href) && !more) || undefined} className="relative z-10 grid h-8 w-14 place-items-center">
                <Icon className="size-[22px]" aria-hidden="true" />
              </span>
              {short ?? label}
            </Link>
          ))}
          {admin && (
            <button type="button" onClick={() => setMore((v) => !v)} aria-expanded={more} aria-label="เมนูเพิ่มเติม" className={cn(cell, adminActive || more ? "font-bold text-primary" : "text-muted-foreground")}>
              <span data-pill={adminActive || more || undefined} className="relative z-10 grid h-8 w-14 place-items-center">
                <MoreHorizontal className="size-[22px]" aria-hidden="true" />
              </span>
              เพิ่มเติม
            </button>
          )}
        </div>
      </nav>
    </>
  );
}

/** Children fade up one after another when it mounts (Web Animations, so it plays even where the CSS motion rule is off). */
function Stagger({ className, children }: { className?: string; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const anims = [...(box.current?.children ?? [])].map((el, i) =>
      el.animate(
        [
          { opacity: 0, transform: "translateY(10px)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 450, delay: 120 + i * 70, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "backwards" },
      ),
    );
    return () => anims.forEach((a) => a.cancel());
  }, []);
  return (
    <div ref={box} className={className}>
      {children}
    </div>
  );
}

function Brand() {
  return (
    <Link href="/" className="flex items-center gap-2.5">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl brand-mark" aria-hidden="true">
        <Monitor className="size-[18px]" />
      </span>
      <span className="leading-tight">
        <span className="block text-[15px] font-bold">CMU Asset</span>
        <span className="block text-xs text-muted-foreground">Maintenance</span>
      </span>
    </Link>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const [confirmingLogout, setConfirmingLogout] = useState(false);
  const [collapsed, setCollapsed] = useState(false); // desktop: the sidebar folded to a narrow icon rail
  const pathname = usePathname();
  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem("sidebar") === "collapsed");
    } catch {
      /* storage can be unavailable (private mode); the sidebar simply starts open */
    }
  }, []);
  const toggleSidebar = () =>
    setCollapsed((c) => {
      try {
        localStorage.setItem("sidebar", c ? "open" : "collapsed");
      } catch {
        /* still works for this visit */
      }
      return !c;
    });
  const { user, loading, connectionError, retry, logout } = useAuth();

  // the login page has its own full-screen layout
  if (pathname === "/login") return <>{children}</>;
  // wait for the session check; signed-out visitors are redirected to /login by AuthProvider
  // the server could not be reached: stay on this page (do NOT send the user to /login; their sign-in is still saved)
  if (connectionError && !user) {
    return (
      <div className="grid min-h-dvh place-items-center px-4">
        <div role="alert" className="grid max-w-sm gap-3 text-center">
          <p className="text-lg font-bold">เชื่อมต่อเซิร์ฟเวอร์ไม่ได้</p>
          <p className="text-sm text-muted-foreground">{connectionError}</p>
          <button type="button" onClick={retry} className="text-sm min-h-9 rounded-xl bg-primary px-3.5 font-bold text-primary-foreground">
            ลองอีกครั้ง
          </button>
        </div>
      </div>
    );
  }
  if (loading || !user) return <div className="min-h-dvh" aria-busy="true" />;

  return (
    <div data-collapsed={collapsed || undefined} className={cn("app-shell min-h-dvh lg:grid print:block", collapsed ? "lg:grid-cols-[76px_1fr]" : "lg:grid-cols-[260px_1fr]")}>
      <aside
        data-collapsed={collapsed || undefined}
        style={{ "--side-pad": collapsed ? "12px" : "16px" } as React.CSSProperties}
        className={cn("app-side sticky top-0 hidden h-dvh flex-col gap-6 overflow-hidden border-r border-border bg-card lg:flex print:hidden", collapsed ? "p-3" : "p-4")}
        aria-label="เมนูด้านข้าง"
      >
        {collapsed ? (
          // folded: just the logo, which goes to the home page
          <div className="flex flex-col items-center">
            <Link
              href="/"
              aria-label="CMU Asset Maintenance — หน้าแรก"
              className="grid size-11 shrink-0 place-items-center rounded-xl brand-mark transition-opacity hover:opacity-90"
            >
              <Monitor className="size-5" aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <Brand />
        )}
        <NavLinks compact={collapsed} />
      </aside>

      <div className="app-panel min-w-0">
        <span className="app-frame print:hidden" aria-hidden="true" />
        <header className="app-top brand-line sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-card/90 px-4 backdrop-blur lg:px-8 print:hidden">
          {/* desktop: the hamburger at the left end of the top bar folds / opens the sidebar */}
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label={collapsed ? "ขยายเมนูด้านข้าง" : "หุบเมนูด้านข้าง"}
            aria-expanded={!collapsed}
            className="hidden size-9 shrink-0 place-items-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground lg:-ml-2.5 lg:grid"
          >
            <Menu className="size-6" aria-hidden="true" />
          </button>
          <div className="lg:hidden">
            <Brand />
          </div>
          <div className="ml-auto flex min-w-0 items-center gap-2.5" title={`${user.displayName} · ${ROLE_LABEL[user.role]}`}>
            <div className="hidden min-w-0 text-right leading-tight sm:block">
              <p className="truncate text-sm font-bold">{user.displayName}</p>
              <p className="truncate text-xs text-muted-foreground">
                {ROLE_LABEL[user.role]}
                {user.unitName ? ` · ${user.unitName}` : ""}
              </p>
            </div>
            <UserAvatar />
          </div>
          <div className="flex items-center">
            <NotificationBell />
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setConfirmingLogout(true)}
              aria-label="ออกจากระบบ"
              title="ออกจากระบบ"
              className="grid size-9 place-items-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <LogOut className="size-5" aria-hidden="true" />
            </button>
          </div>
        </header>

        {/* the content fills all the room next to the sidebar, folded or not (centred only on very wide screens) */}
        <main className="mx-auto w-full max-w-[1800px] px-4 pb-32 pt-6 lg:px-8 lg:py-8 print:p-0">
          <BlurIn when={pathname}>{children}</BlurIn>
        </main>
        <BottomNav />
      </div>

      {confirmingLogout && (
        <Modal
          title="ออกจากระบบ"
          fade
          onClose={() => setConfirmingLogout(false)}
          className="max-w-[420px] rounded-[32px] border-foreground/10 bg-card/55 shadow-[0_24px_80px_-12px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.4)] backdrop-blur-2xl backdrop-saturate-150 [&>h2]:sr-only"
        >
          {/* colour lives behind the glass: blurred orbs the frosted panel diffuses */}
          <span className="pointer-events-none absolute -left-16 -top-16 size-64 rounded-full bg-bad/40 blur-3xl" aria-hidden="true" />
          <span className="pointer-events-none absolute -bottom-20 -right-16 size-64 rounded-full bg-primary/40 blur-3xl" aria-hidden="true" />

          <Stagger className="relative grid justify-items-center gap-5 px-6 pb-6 pt-9 text-center">
            <span className="grid size-24 place-items-center rounded-full border border-foreground/10 bg-card/40 shadow-[inset_0_1px_0_rgba(255,255,255,0.5)] backdrop-blur-md" aria-hidden="true">
              <span className="grid size-16 place-items-center rounded-full bg-bad text-white shadow-lg ring-4 ring-bad/20">
                <LogOut className="size-7" />
              </span>
            </span>

            <div className="grid gap-1.5">
              <p className="text-2xl font-bold">ออกจากระบบ?</p>
              <p className="text-sm text-muted-foreground">ต้องเข้าสู่ระบบใหม่เมื่อกลับมาใช้งาน</p>
            </div>

            {/* who is signing out: useful when several people share one computer */}
            <div className="flex w-full min-w-0 items-center gap-3 rounded-2xl border border-foreground/10 bg-card/40 p-3 text-left shadow-[inset_0_1px_0_rgba(255,255,255,0.4)] backdrop-blur-md">
              <UserAvatar className="size-11" />
              <div className="min-w-0 leading-tight">
                <p className="truncate text-sm font-bold">{user.displayName}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {ROLE_LABEL[user.role]}
                  {user.unitName ? ` · ${user.unitName}` : ""}
                </p>
              </div>
            </div>

            <div className="grid w-full grid-cols-2 gap-3">
              <button
                type="button"
                data-autofocus
                onClick={() => setConfirmingLogout(false)}
                className="min-h-12 rounded-2xl border border-foreground/15 bg-card/40 text-[15px] font-bold shadow-[inset_0_1px_0_rgba(255,255,255,0.4)] backdrop-blur-md transition-colors hover:bg-card/70"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmingLogout(false);
                  void logout();
                }}
                className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-bad text-[15px] font-bold text-white shadow-lg shadow-bad/30 ring-1 ring-white/20 transition-opacity hover:opacity-90"
              >
                <LogOut className="size-[18px]" aria-hidden="true" />
                ออกจากระบบ
              </button>
            </div>
          </Stagger>
        </Modal>
      )}
    </div>
  );
}
