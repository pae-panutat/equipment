import test from "node:test";
import assert from "node:assert/strict";
import { qrSvg } from "../qr";

const URL_ = `https://www.green-cmu.com/q/${"a1".repeat(16)}`;

// Every list row and printed label downloads one of these, so their size decides how fast the pages load on the host.
test("qrSvg stays small (under 20 KB)", async () => {
  const svg = await qrSvg(URL_);
  assert.ok(svg.length < 20_000, `SVG is ${svg.length} bytes`);
});

// The brand mark sits outside the QR (on the card), so nothing covers the modules.
test("qrSvg is dark green on white with nothing over the middle", async () => {
  const svg = await qrSvg(URL_);
  assert.ok(!svg.includes("<image"));
  assert.ok(svg.includes("#0e2f22"));
  assert.ok(svg.includes('fill="#ffffff"'));
});
