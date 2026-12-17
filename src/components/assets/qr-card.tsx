import { API_PREFIX } from "@shared/index";
import { QR_BRAND_URL, QR_CARD_COLOR, QR_LEAF_URL } from "@/lib/qr-brand";

/** The QR label as a dark green card (brand, QR on white, code and name). Same design as the saved PNG, in both site themes. */
export function QrCard({ assetId, code, name }: { assetId: number; code: string; name: string }) {
  return (
    <div className="relative overflow-hidden rounded-2xl p-4 text-left text-white" style={{ background: QR_CARD_COLOR, printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={QR_LEAF_URL} alt="" className="pointer-events-none absolute -right-8 -top-9 size-32 opacity-15" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={QR_BRAND_URL} alt="CMU" className="relative h-14" />
      <div className="relative mx-auto mt-3 w-full max-w-60 rounded-2xl bg-white p-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`${API_PREFIX}/assets/${assetId}/qr.svg`} alt={`QR Code ของ ${code}`} width={224} height={224} className="h-auto w-full" />
      </div>
      <p className="mt-3 text-lg font-bold">{code}</p>
      <p className="line-clamp-2 text-sm text-[#cfe3d6]">{name}</p>
      <p className="mt-1 text-xs text-[#a9c9b5]">สแกนเพื่อดูข้อมูลอุปกรณ์</p>
    </div>
  );
}
