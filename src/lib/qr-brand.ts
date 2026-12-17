/// <reference types="next/image-types/global" />
import brand from "./cmu-brand.png";

/** Brand artwork of the QR label card: the CMU logo with a sprout (an image file, so it is cached and not part of the page script) and a leaf for the faint background. */

export const QR_CARD_COLOR = "#0e2f22"; // same as the QR itself (server/qr.ts)

// in a 100 x 100 box
const LEAF =
  '<path d="M22 80C6 46 32 10 90 8C74 26 56 40 22 80z" fill="#7cc36a"/><path d="M22 80C56 40 74 26 90 8C96 56 70 94 22 80z" fill="#b9e48f"/>' +
  `<path d="M8 95C30 62 56 36 82 15" fill="none" stroke="${QR_CARD_COLOR}" stroke-width="4" stroke-linecap="round"/><path d="M8 95L22 80" stroke="#7cc36a" stroke-width="5" stroke-linecap="round"/>`;

const dataUrl = (width: number, height: number, inner: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${width * 4}" height="${height * 4}" viewBox="0 0 ${width} ${height}">${inner}</svg>`)}`;

export const QR_LEAF_URL = dataUrl(100, 100, LEAF);
/** The official CMU sub-logo "CMU SUB-LOGO-04" with two small white leaves on the U (the user's own mockup), 1420 x 702, transparent. */
export const QR_BRAND_URL = brand.src;
