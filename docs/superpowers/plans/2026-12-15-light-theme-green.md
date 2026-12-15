# Green Light Theme Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** ธีมสว่างโทนเขียวและโครงตามคลิป โดยธีมมืดหน้าตาเดิม

**Architecture:** เปลี่ยนค่าสีใน `:root` และเขียนกฎใหม่ใต้ `html:not(.dark)` ส่วนโครงใช้ class hook ใน `app-shell.tsx` ให้ CSS ธีมสว่างเกาะ ไม่แยก JSX ตามธีม

**Tech Stack:** Next.js 16, Tailwind v4, CSS ใน `globals.css`, Web Animations ที่มีอยู่

**Spec:** `docs/superpowers/specs/2026-12-15-light-theme-green-design.md`

## Global Constraints
- ธีมมืดต้องไม่เปลี่ยน: ตัวแปรใหม่ใน `:root` ต้องมีค่าใน `.dark` ที่ให้ผลเท่าเดิม กฎใหม่อยู่ใต้ `html:not(.dark)`
- สี: primary `#20774A`, ปุ่ม `#2E8B56`→`#1B5E3B`, แถบข้าง `#2F8955`→`#16231C`, แผ่น `#FFFFFF`, การ์ด `#F5F7F4`
- ฟอนต์ LINE Seed Sans TH คงเดิม, ไม่เพิ่ม dependency, ไม่เพิ่มฟีเจอร์
- ก่อนเขียนโค้ด Next อ่านคู่มือใน `node_modules/next/dist/docs/` (ตาม AGENTS.md)
- commit ในเครื่องทีละงาน **ไม่ push**

## Review Focus
1. เลื่อนหน้ายาว: มุมโค้งบนของแผ่นและแถบบนต้องนิ่ง เนื้อหาไม่โผล่เลยมุมออกมาบนพื้นเขียว
2. super_admin บนจอเตี้ย (สูง ~700px): เมนูครบ 8 รายการต้องกดได้ (แถบข้างเลื่อนได้) และแท็บยังตรงเมนู
3. สลับธีมขณะเปิดหน้าอยู่ และหุบ/กางแถบข้าง: แท็บไม่ค้างผิดตำแหน่งหรือผิดทรง
4. พิมพ์ (รายงาน, ป้าย QR): พื้นขาว ไม่มีกรอบเขียว
5. ตัวหนังสือบนพื้นเขียวและสถานะ "ปกติ / พอใช้": อ่านออกและแยกกันได้

---

### Task 1: สีและพื้นผิว
**Files:** `src/app/globals.css`, `src/app/layout.tsx:29`, `src/app/manifest.ts`, `public/offline.html`, `src/components/auth/login-form.tsx:116`, `src/components/dashboard/dashboard-view.tsx:64`, `src/components/assets/health-badge.tsx`

**Interfaces:** Produces: ตัวแปร `--fair` (dark = `var(--primary)`, light = `#0e7490`), `--side-top: #2F8955`, `--side-bottom: #16231C`

- [ ] เปลี่ยน token ใน `:root`: primary/ring/grad/gold/background/muted/border/foreground เป็นชุดเขียว, `--card: #ffffff`, `--geo: none`; `--ok` คง `#15803d`
- [ ] ใต้ `html:not(.dark)`: การ์ด `section.card-edge` พื้น `#F5F7F4` ไม่มีขอบ เงา และเส้นมุม; ตัดแสงฟุ้งพื้นหลัง; popover, dialog, ช่องกรอก เป็นขาวเงานุ่ม; ปุ่ม `.bg-primary` เป็นแคปซูลมีเงาเขียว
- [ ] `.filter-card` เส้นวิ่งเป็นเขียว (ธีมมืดคง `#7454e5`); `.brand-mark`, `.login-submit` เป็นเขียวเฉพาะสว่าง; `.brand-line::after` ซ่อนเฉพาะสว่าง
- [ ] สีเดี่ยว: `themeColor`/`theme_color` = `#20774A`, `background_color` = `#F5F7F4`, ปุ่มใน offline.html, blob ล็อกอินตัวที่สามใช้ `bg-primary`, สีแรกของ PALETTE เป็น primary ตามธีม
- [ ] `health-badge` ระดับ fair ใช้ `var(--fair)`
- [ ] ตรวจ: `npm run typecheck` ผ่าน; ค้น `#5238ea|#6450ff|#a28aff|#5644d2` ใน `src` เหลือเฉพาะกฎของธีมมืด
- [ ] commit `feat: green light theme colours and surfaces`

### Task 2: โครงแถบข้าง แผ่นเนื้อหา และแท็บ
**Files:** `src/components/app-shell.tsx`, `src/app/globals.css`, `src/components/ui/rail-tip.tsx` (เฉพาะถ้าสีผิด)

**Interfaces:** Consumes: `--side-top`, `--side-bottom`. Produces: class `app-shell`, `app-side`, `app-panel`, `app-top`, `nav-mark`, `nav-link`, `bottom-nav`

- [ ] ใส่ class hook ใน `app-shell.tsx` โดยไม่เปลี่ยน logic
- [ ] จอ `lg` ขึ้นไป ธีมสว่าง: พื้นเขียวไล่สี, แผ่นขาวมุมโค้งเว้นขอบ, แถบบนอยู่ในแผ่น, ยังเลื่อนด้วย window เหมือนเดิม
- [ ] เมนู: ตัวขาว, รายการที่ไม่เลือกเป็นแคปซูลโปร่งกว้างพอดีข้อความ, หัวข้อ "ผู้ดูแลระบบ" และเส้นแบ่งเป็นขาวจาง
- [ ] แท็บ: `.nav-mark` ยืดถึงขอบแผ่น (`right` ใช้ `!important` เพื่อชนะ keyframe เดิม) พร้อมมุมเว้าบนและล่าง ทั้งแถบกางและหุบ; ตัวหนังสือรายการที่เลือกเป็นสีเข้ม
- [ ] แถบข้างเลื่อนแนวตั้งได้เมื่อจอเตี้ย
- [ ] เมนูล่างมือถือ: เปลี่ยนเงาม่วงเป็นเงาเขียวเฉพาะธีมสว่าง
- [ ] `@media print`: ไม่มีพื้นเขียว ระยะขอบ หรือเงา
- [ ] ตรวจ: `npm run typecheck` ผ่าน และเปิดดูตาม Review Focus ข้อ 1-4
- [ ] commit `feat: light theme shell with connected sidebar tab`

### Task 3: ไอคอนแอป และตรวจรวม
**Files:** `public/favicon.ico`, `public/icons/*.png`, `src/app/apple-icon.png`, `src/app/layout.tsx` (`?v=3`)

- [ ] ย้อมไอคอนเดิมเป็นเขียว (รูปทรงและขนาดเดิม)
- [ ] `npm run build` ผ่าน (ถ้าเครื่องบล็อก SWC ใช้ webpack ตามที่โปรเจกต์ใช้อยู่ และรายงานตามจริง)
- [ ] รัน `npm run dev` เปิดทุกหน้าทั้งสองธีม จอคอมและมือถือ; ถ้าเปิดดูเองไม่ได้ ให้บอกผู้ใช้ตรงๆ ว่ายังไม่ได้ตรวจด้วยตา
- [ ] commit `feat: green app icons`
