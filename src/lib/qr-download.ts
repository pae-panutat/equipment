import { API_PREFIX } from "@shared/index";
import { QR_BRAND_URL, QR_CARD_COLOR, QR_LEAF_URL } from "@/lib/qr-brand";

export const qrSvgUrl = (assetId: number) => `${API_PREFIX}/assets/${assetId}/qr.svg`;

/** Asset codes can contain characters that are not safe in file names. */
export const safeFileName = (code: string) => code.replace(/[^\w.-]+/g, "_");

function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

async function load(src: string) {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
}

/** Save the label card as a PNG: brand, QR on a white panel, asset code and name. Drawn on a canvas, so it works in every browser. */
export async function downloadQrPng(asset: { id: number; code: string; name: string }): Promise<void> {
  const [qr, brand, leaf] = await Promise.all([load(qrSvgUrl(asset.id)), load(QR_BRAND_URL), load(QR_LEAF_URL)]);
  const canvas = document.createElement("canvas");
  const scale = 3; // the card is laid out at 780 x 1120 and saved three times as large, sharp enough to enlarge or print
  canvas.width = 780 * scale;
  canvas.height = 1120 * scale;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("เบราว์เซอร์นี้สร้างรูปภาพไม่ได้");
  ctx.scale(scale, scale);
  ctx.imageSmoothingQuality = "high";
  ctx.fillStyle = QR_CARD_COLOR;
  ctx.fillRect(0, 0, 780, 1120);
  ctx.globalAlpha = 0.16;
  ctx.drawImage(leaf, 380, -130, 540, 540);
  ctx.globalAlpha = 1;
  ctx.drawImage(brand, 72, 34, 310, 153);
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.roundRect(56, 200, 668, 668, 56);
  ctx.fill();
  ctx.drawImage(qr, 80, 224, 620, 620);
  const family = getComputedStyle(document.body).fontFamily;
  ctx.textAlign = "left";
  ctx.font = `700 58px ${family}`;
  ctx.fillText(asset.code, 56, 954, 668);
  ctx.fillStyle = "#cfe3d6";
  ctx.font = `400 32px ${family}`;
  ctx.fillText(asset.name, 56, 1008, 668);
  ctx.fillStyle = "#a9c9b5";
  ctx.font = `400 26px ${family}`;
  ctx.fillText("สแกนเพื่อดูข้อมูลอุปกรณ์", 56, 1062, 668);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("สร้างไฟล์รูปภาพไม่สำเร็จ");
  saveBlob(blob, `${safeFileName(asset.code)}.png`);
}
