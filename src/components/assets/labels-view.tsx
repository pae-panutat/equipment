"use client";

import { useSearchParams } from "next/navigation";
import { BackLink } from "@/components/ui/back-link";
import { useState } from "react";
import { API_PREFIX } from "@shared/index";
import { QR_BRAND_URL, QR_CARD_COLOR, QR_LEAF_URL } from "@/lib/qr-brand";
import { ErrorState, Skeleton } from "@/components/ui/card";
import { useApi } from "@/lib/use-api";
import { Check, Printer, QrCode } from "lucide-react";

type Label = { id: number; code: string; name: string; unit: string };

// Upright labels on A4, the same design as the QR card: 20 small ones (5 x 4) or 9 large ones (3 x 3). All lengths are in mm.
const SIZES = {
  small: { cols: 5, rows: 4, w: 42, h: 74.25, qr: 36, brand: 10, code: 4.2, text: 2.8, hint: 2.3, name: "ขนาดเล็ก (20 ป้ายต่อแผ่น)" },
  large: { cols: 3, rows: 3, w: 70, h: 99, qr: 49, brand: 14, code: 6, text: 4, hint: 3, name: "ขนาดใหญ่ (9 ป้ายต่อแผ่น)" },
} as const;

/** Print the QR labels of the chosen assets on A4 sheets, each label an upright green card with a thin cut line. */
export function LabelsView() {
  const sp = useSearchParams();
  const ids = (sp.get("ids") ?? "").split(",").filter((v) => /^\d+$/.test(v)).slice(0, 200).join(",");
  const [size, setSize] = useState<keyof typeof SIZES>("small");
  const { data, error, loading, reload } = useApi<{ items: Label[] }>("/labels", { ids });
  const s = SIZES[size];
  const per = s.cols * s.rows;
  const sheets: Label[][] = [];
  for (let i = 0; data && i < data.items.length; i += per) sheets.push(data.items.slice(i, i + per));

  return (
    <div className="rise-list grid gap-5">
      <style>{`@media print { @page { size: A4; margin: 0 } main { padding: 0 !important; max-width: none !important } body { background: #fff !important } body::before { display: none !important } }`}</style>
      <div className="grid gap-3 print:hidden">
        <BackLink href="/assets">ทะเบียนอุปกรณ์</BackLink>
        <h1 className="text-2xl font-bold tracking-[-0.02em] sm:text-3xl">พิมพ์ป้าย QR</h1>
        <div role="radiogroup" aria-label="ขนาดป้าย" className="grid gap-3 sm:grid-cols-2">
          {(Object.keys(SIZES) as (keyof typeof SIZES)[]).map((k) => {
            const v = SIZES[k];
            const on = size === k;
            return (
              <button
                key={k}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setSize(k)}
                className={`flex min-h-16 items-center gap-3 rounded-2xl border px-4 py-3 text-left transition-colors ${on ? "border-primary bg-primary-soft" : "border-border bg-card hover:bg-muted"}`}
              >
                <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${on ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                  {on ? <Check className="size-5" aria-hidden="true" /> : <QrCode className="size-5" aria-hidden="true" />}
                </span>
                <span className="min-w-0">
                  <span className="block font-bold">{v.name}</span>
                  <span className="block text-xs text-muted-foreground">
                    {v.w} × {Math.round(v.h)} มม. ต่อป้าย
                  </span>
                </span>
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          disabled={!data || data.items.length === 0}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 font-bold text-primary-foreground hover:opacity-90 disabled:opacity-50 sm:w-fit"
        >
          <Printer className="size-5" aria-hidden="true" />
          พิมพ์ป้าย
        </button>
        <p className="text-sm text-muted-foreground">
          {data ? `${data.items.length} ป้าย · ${sheets.length} แผ่น` : ""} · ตอนพิมพ์เลือกกระดาษ A4 และตั้งระยะขอบเป็น “ไม่มี” แล้วตัดตามเส้นรอบป้าย
        </p>
      </div>

      {error && <ErrorState message={error} onRetry={reload} />}
      {loading && !data && <Skeleton className="h-96 print:hidden" />}
      {data && data.items.length === 0 && <p className="text-muted-foreground print:hidden">ไม่พบอุปกรณ์ที่เลือก</p>}

      <div className="grid justify-center gap-6 overflow-x-auto print:block print:gap-0 print:overflow-visible">
        {sheets.map((sheet, n) => (
          <section
            key={n}
            className="bg-white text-black shadow-lg print:shadow-none"
            style={{ width: "210mm", height: "297mm", display: "grid", gridTemplateColumns: `repeat(${s.cols}, ${s.w}mm)`, gridAutoRows: `${s.h}mm`, alignContent: "start", breakAfter: "page", pageBreakAfter: "always", overflow: "hidden" }}
          >
            {sheet.map((l) => (
              <div key={l.id} style={{ position: "relative", overflow: "hidden", boxSizing: "border-box", width: `${s.w}mm`, height: `${s.h}mm`, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "flex-start", padding: `0 ${(s.w - s.qr) / 2}mm`, background: QR_CARD_COLOR, color: "#ffffff", printColorAdjust: "exact", WebkitPrintColorAdjust: "exact", outline: "0.2mm dashed #ffffff", outlineOffset: "-0.1mm" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={QR_LEAF_URL} alt="" style={{ position: "absolute", right: `${-s.w * 0.13}mm`, top: `${-s.w * 0.15}mm`, width: `${s.w * 0.55}mm`, opacity: 0.15 }} />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={QR_BRAND_URL} alt="CMU" style={{ position: "relative", display: "block", height: `${s.brand}mm` }} />
                <div style={{ position: "relative", boxSizing: "border-box", width: `${s.qr}mm`, height: `${s.qr}mm`, flexShrink: 0, marginTop: "2mm", padding: "1mm", background: "#ffffff", borderRadius: "3mm" }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`${API_PREFIX}/assets/${l.id}/qr.svg`} alt={`QR Code ของ ${l.code}`} style={{ display: "block", width: "100%", height: "100%" }} />
                </div>
                <div style={{ position: "relative", width: "100%", marginTop: "2.5mm", overflowWrap: "anywhere" }}>
                  <div style={{ fontWeight: 700, fontSize: `${s.code}mm`, lineHeight: 1.2 }}>{l.code}</div>
                  <div className="line-clamp-2" style={{ fontSize: `${s.text}mm`, lineHeight: 1.3, color: "#cfe3d6" }}>{l.name}</div>
                  <div style={{ fontSize: `${s.hint}mm`, lineHeight: 1.3, marginTop: "0.8mm", color: "#a9c9b5" }}>สแกนเพื่อดูข้อมูลอุปกรณ์</div>
                </div>
              </div>
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}
