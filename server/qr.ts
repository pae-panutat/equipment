import crypto from "node:crypto";
import type { Request } from "express";
import QRCode from "qrcode";
import { eq, isNull } from "drizzle-orm";
import { assets } from "../db/schema";
import { config } from "./config";
import { db } from "./db";

export const newQrToken = () => crypto.randomBytes(16).toString("hex"); // 128 bits

/** Give every asset that has no QR token one. Runs at startup (and after seeding), so assets created by any path get one. */
export async function ensureQrTokens(): Promise<number> {
  const missing = await db.select({ id: assets.id }).from(assets).where(isNull(assets.qrToken));
  for (const a of missing) await db.update(assets).set({ qrToken: newQrToken() }).where(eq(assets.id, a.id));
  if (missing.length) console.log(`Assigned QR tokens to ${missing.length} asset(s)`);
  return missing.length;
}

/** The address a scan opens. Uses SITE_URL; without it, the address the request came in on. */
export function scanUrl(req: Request, token: string): string {
  return `${config.publicUrl || `${req.protocol}://${req.get("host")}`}/q/${token}`;
}

/** Dark forest green: the same colour as the label card round the QR (src/lib/qr-brand.ts), dark enough to scan reliably. */
const QR_COLOR = "#0e2f22";

/** A square with two soft corners (a) and two tighter ones (b), the leaf shape of the finder eyes. */
const leafSquare = (x: number, y: number, w: number, a: number, b: number) =>
  `M${x + a} ${y}H${x + w - b}Q${x + w} ${y} ${x + w} ${y + b}V${y + w - a}Q${x + w} ${y + w} ${x + w - a} ${y + w}H${x + b}Q${x} ${y + w} ${x} ${y + w - b}V${y + a}Q${x} ${y} ${x + a} ${y}z`;

/**
 * QR with neighbouring modules joined into rounded horizontal bars and leaf-shaped finder eyes. No logo inside: the brand is on
 * the card round it. width/height are set because Firefox cannot draw an SVG without them onto a canvas (PNG export).
 */
export function qrSvg(url: string): Promise<string> {
  const qr = QRCode.create(url, { errorCorrectionLevel: "H" });
  const n = qr.modules.size;
  const margin = 2, total = n + margin * 2;
  const inEye = (r: number, c: number) => (r < 8 && c < 8) || (r < 8 && c >= n - 8) || (r >= n - 8 && c < 8);
  const on = (r: number, c: number) => c < n && qr.modules.get(r, c) === 1 && !inEye(r, c);

  // bars are a full module thick: with gaps between the rows, a decoder often failed on large renders
  let d = "";
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++) {
      if (!on(r, c)) continue;
      let end = c;
      while (on(r, end + 1)) end++;
      d += `M${c + margin}.5 ${r + margin}.5h${end - c || ".001"}`; // a lone module is a (near) zero-length bar: a dot
      c = end;
    }

  // two soft corners and two tight ones; the right and bottom eyes are mirrored so all three lean towards the middle
  const eye = (r0: number, c0: number, mirrored: boolean) => {
    const x = c0 + margin, y = r0 + margin;
    const [a, b] = mirrored ? [0.7, 3.4] : [3.4, 0.7];
    return `<path fill-rule="evenodd" d="${leafSquare(x, y, 7, a, b)}${leafSquare(x + 1, y + 1, 5, a * 0.68, b * 0.6)}"/>` +
      `<path d="${leafSquare(x + 2, y + 2, 3, a * 0.45, b * 0.4)}"/>`;
  };

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 ${total} ${total}">` +
    `<rect width="${total}" height="${total}" fill="#ffffff"/>` +
    `<path fill="none" stroke="${QR_COLOR}" stroke-width="1" stroke-linecap="round" d="${d}"/>` +
    `<g fill="${QR_COLOR}">${eye(0, 0, false)}${eye(0, n - 7, true)}${eye(n - 7, 0, true)}</g>` +
    `</svg>`;
  return Promise.resolve(svg);
}
