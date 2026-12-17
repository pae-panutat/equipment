import { CMU_LOGO_URL } from "@/lib/cmu-logo";

/** Brand artwork of the QR label card: the CMU logo with a sprout, and a two-tone leaf for the faint background (both drawn here). */

export const QR_CARD_COLOR = "#0e2f22"; // same as the QR itself (server/qr.ts)

// in a 100 x 100 box
const LEAF =
  '<path d="M22 80C6 46 32 10 90 8C74 26 56 40 22 80z" fill="#7cc36a"/><path d="M22 80C56 40 74 26 90 8C96 56 70 94 22 80z" fill="#b9e48f"/>' +
  `<path d="M8 95C30 62 56 36 82 15" fill="none" stroke="${QR_CARD_COLOR}" stroke-width="4" stroke-linecap="round"/><path d="M8 95L22 80" stroke="#7cc36a" stroke-width="5" stroke-linecap="round"/>`;

const dataUrl = (width: number, height: number, inner: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${width * 4}" height="${height * 4}" viewBox="0 0 ${width} ${height}">${inner}</svg>`)}`;

export const QR_LEAF_URL = dataUrl(100, 100, LEAF);
// two small white leaves sprouting from the top of the U (the user's own mockup), in the logo's 600 x 266 space
const SPROUT =
  '<g transform="translate(12 11) scale(.949) translate(-82 -148)" fill="#ffffff">' +
  '<path d="M672 140C666 100 690 64 730 52C756 44 784 50 812 54C795 72 790 104 762 128C736 151 699 156 672 140Z"/>' +
  '<path d="M662 141C636 147 611 134 600 113C592 97 586 85 573 75C601 68 633 72 649 89C662 104 668 123 662 141Z"/>' +
  '<path d="M654 151C663 145 668 138 668 130L678 133C677 143 669 152 659 156Z"/>' +
  `<path d="M676 138C686 112 700 95 724 80C708 98 693 117 683 141Z" fill="${QR_CARD_COLOR}"/></g>`;

/** CMU logo with the sprout on top, 710 x 351. */
export const QR_BRAND_URL = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="710" height="351" viewBox="0 -85 710 351"><image width="600" height="266" href="${CMU_LOGO_URL}"/>${SPROUT}</svg>`,
)}`;
