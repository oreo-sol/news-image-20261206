// THE WORLD TODAY — news-image-20261206 entry (Node 22, stdlib only).
// The image is entry.png beside this file; the program copies it to
// /output/entry.png (or $MAKEFUN_OUTPUT_DIR/entry.png outside the grader).
// The asset path is resolved from this script's own location, never from
// the working directory, so the harness can run it from any cwd.

import { copyFileSync, existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const source = join(here, 'entry.png');
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const target = join(outDir, 'entry.png');

// The gate's limits for a news-image entry: at most 1 MiB, at most
// 1024x1024 pixels, and a whole PNG or JPEG. Check them here so a local
// run reports a problem before the entry is submitted; the gate itself
// still decides. JPEG size comes from its first frame header (SOF),
// PNG size from the IHDR chunk.
function gateProblems(path: string): string[] {
  const found: string[] = [];
  if (!existsSync(path)) return [`missing: ${path} does not exist`];
  const bytes = statSync(path).size;
  if (bytes > 1048576) found.push(`picture cap: entry.png is ${bytes} bytes (max 1048576)`);
  const head = readFileSync(path).subarray(0, 64 * 1024);
  const size = pictureSize(head);
  if (size === null) found.push('picture: entry.png is neither a PNG nor a JPEG');
  else if (size.width > 1024 || size.height > 1024) {
    found.push(`picture cap: entry.png is ${size.width}x${size.height} pixels (max 1024x1024)`);
  }
  return found;
}

/** Width and height from a PNG IHDR or a JPEG frame header, else null. */
function pictureSize(b: Buffer): { width: number; height: number } | null {
  const u16 = (at: number): number => (b[at]! << 8) | b[at + 1]!;
  const u32 = (at: number): number => ((b[at]! << 24) | (b[at + 1]! << 16) | (b[at + 2]! << 8) | b[at + 3]!) >>> 0;
  if (b.length >= 24 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47
      && b.toString('ascii', 12, 16) === 'IHDR') {
    return { width: u32(16), height: u32(20) };
  }
  if (b.length < 3 || b[0] !== 0xff || b[1] !== 0xd8 || b[2] !== 0xff) return null;
  let at = 2;
  while (at + 9 <= b.length && b[at] === 0xff) {
    const m = b[at + 1]!;
    if (m === 0xff) at += 1;
    else if (m === 0x01 || (m >= 0xd0 && m <= 0xd8)) at += 2;
    else if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) {
      return { width: u16(at + 7), height: u16(at + 5) };
    } else if (m === 0xd9 || m === 0xda) return null;
    else at += 2 + u16(at + 2);
  }
  return null;
}

copyFileSync(source, target);
console.log(`copied entry.png (${statSync(target).size} bytes) to ${target}`);
for (const line of gateProblems(target)) console.error(line);
