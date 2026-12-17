import test from "node:test";
import assert from "node:assert/strict";
import { qrSvg } from "../qr";

// Every list row and printed label downloads one of these, so their size decides how fast the pages load on the host.
test("qrSvg stays small (under 45 KB, logo included)", async () => {
  const svg = await qrSvg(`https://www.green-cmu.com/q/${"a1".repeat(16)}`);
  assert.ok(svg.length < 45_000, `SVG is ${svg.length} bytes`);
});
