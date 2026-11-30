/** Writes the logo files in public/brand (SVG + PNG). Run: pnpm exec tsx scripts/brand-files.mts */
import { writeFileSync } from "node:fs";
import sharp from "sharp";
import { BRAND, markSvg } from "../src/components/brand/mark";

const mark = markSvg(512, { edge: false });
writeFileSync("public/brand/tablimo-mark.svg", markSvg(48));
await sharp(Buffer.from(mark)).png().toFile("public/brand/tablimo-mark-512.png");
// Horizontal logo: mark + wordmark (text drawn as SVG text; Inter or a system sans).
const logo = (ink: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="64" viewBox="0 0 300 64">
<g transform="translate(4 8)">${markSvg(48).replace(/^<svg[^>]*>|<\/svg>$/g, "")}</g>
<text x="66" y="44" font-family="Inter, Segoe UI, Helvetica, Arial, sans-serif" font-size="32" font-weight="800" letter-spacing="-1" fill="${ink}">Tablimo</text></svg>`;
writeFileSync("public/brand/tablimo-logo.svg", logo(BRAND.ink));
writeFileSync("public/brand/tablimo-logo-white.svg", logo("#FFFFFF"));
console.log("public/brand written");
