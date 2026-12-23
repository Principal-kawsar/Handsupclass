import type { AnswerOption } from '../types';

/**
 * 60 mathematically verified 4x4 interior fiducial markers (6x6 total with 1-cell solid black border).
 * Properties verified across all 60 markers x 4 rotations (240 codewords):
 * - Global minimum Hamming distance = 4 (allows unambiguous 1-bit error correction)
 * - Balanced black/white cell counts (5-10 black cells out of 16; new codes 41-60 are strictly 6-9 with every row/col mixed)
 * - At least 4 white interior perimeter cells touching the black frame
 * - No solid-black inner rows or columns
 *
 * Bit layout (16-bit integer, bit 15 = MSB = row 0 col 0, bit 0 = LSB = row 3 col 3):
 *   1 = black cell, 0 = white cell
 *
 * Canonical side labels (upright 0 deg):
 *   Top edge    (row 0) = A
 *   Right edge  (col 3) = B
 *   Bottom edge (row 3) = C
 *   Left edge   (col 0) = D
 */
export const MARKER_CODES: readonly number[] = [
  19381, 45084, 5251, 30954, 2694, 54100, 39970, 51543,
  37413, 23283, 20726, 6596, 32299, 43872, 15612, 41315,
  27185, 50331, 36201, 22071, 45217, 2827, 28530, 9286,
  60692, 32432, 58135, 29875, 55578, 15745, 53021, 22204,
  42793, 403, 26106, 46695, 57056, 17223, 12109, 49385,
  23489, 20905, 18321, 11556, 55340, 18554, 60453, 33393,
  37574, 19486, 34613, 28081, 59932, 57670, 59267, 43386,
  48177, 40658, 17635, 35435,
];

export const TOTAL_CARDS = MARKER_CODES.length; // 60

export const CANONICAL_EDGES: readonly [AnswerOption, AnswerOption, AnswerOption, AnswerOption] = [
  'A', // top (row 0)
  'B', // right (col 3)
  'C', // bottom (row 3)
  'D', // left (col 0)
];

export function rotateBitsCW(bits: number): number {
  let out = 0;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const bit = (bits >> (15 - (r * 4 + c))) & 1;
      if (bit) {
        const nr = c;
        const nc = 3 - r;
        out |= 1 << (15 - (nr * 4 + nc));
      }
    }
  }
  return out;
}

export function popcount16(x: number): number {
  let v = x & 0xffff;
  let c = 0;
  while (v) {
    v &= v - 1;
    c++;
  }
  return c;
}

export interface LookupEntry {
  cardNumber: number;
  rotCW: number; // 0, 1, 2, 3 clockwise 90deg rotations applied to canonical card
  bits: number;
}

export const MARKER_LOOKUP: readonly LookupEntry[] = MARKER_CODES.flatMap((code, index) => {
  const r0 = code;
  const r1 = rotateBitsCW(r0);
  const r2 = rotateBitsCW(r1);
  const r3 = rotateBitsCW(r2);
  return [
    { cardNumber: index + 1, rotCW: 0, bits: r0 },
    { cardNumber: index + 1, rotCW: 1, bits: r1 },
    { cardNumber: index + 1, rotCW: 2, bits: r2 },
    { cardNumber: index + 1, rotCW: 3, bits: r3 },
  ];
});

/**
 * Returns a 6x6 matrix (1 = black, 0 = white) including the solid 1-cell black outer border.
 */
export function getMarkerMatrix6x6(cardNumber: number): number[][] {
  const idx = Math.max(0, Math.min(TOTAL_CARDS - 1, cardNumber - 1));
  const bits = MARKER_CODES[idx];
  const grid: number[][] = [];
  for (let r = 0; r < 6; r++) {
    const row: number[] = [];
    for (let c = 0; c < 6; c++) {
      if (r === 0 || r === 5 || c === 0 || c === 5) {
        row.push(1);
      } else {
        const ir = r - 1;
        const ic = c - 1;
        row.push((bits >> (15 - (ir * 4 + ic))) & 1);
      }
    }
    grid.push(row);
  }
  return grid;
}

/**
 * Decodes a 16-bit sampled interior pattern against all 60 markers x 4 rotations.
 * Accepts exact matches (distance 0) and unambiguous 1-bit error-corrected matches (distance 1).
 */
export function decodeMarkerBits(
  bits: number
): { cardNumber: number; rotCW: number; hammingDistance: number } | null {
  let bestDist = 17;
  let secondBestDist = 17;
  let bestEntry: LookupEntry | null = null;

  for (let i = 0; i < MARKER_LOOKUP.length; i++) {
    const entry = MARKER_LOOKUP[i];
    const dist = popcount16(bits ^ entry.bits);
    if (dist < bestDist) {
      secondBestDist = bestDist;
      bestDist = dist;
      bestEntry = entry;
      if (bestDist === 0) break;
    } else if (dist < secondBestDist) {
      secondBestDist = dist;
    }
  }

  // Global minimum Hamming distance is 4, so distance <= 1 is guaranteed unique
  if (!bestEntry || bestDist > 1 || (bestDist === 1 && secondBestDist <= 1)) {
    return null;
  }

  return {
    cardNumber: bestEntry.cardNumber,
    rotCW: bestEntry.rotCW,
    hammingDistance: bestDist,
  };
}

/**
 * Draws a crisp printable card onto a CanvasRenderingContext2D (useful for PNG export and virtual simulator).
 */
export function drawCardToCanvas(
  ctx: CanvasRenderingContext2D,
  cardNumber: number,
  size: number,
  options?: {
    studentName?: string;
    showCutBorder?: boolean;
    rotationDeg?: number;
  }
): void {
  const { studentName, showCutBorder = true, rotationDeg = 0 } = options ?? {};

  ctx.save();
  ctx.translate(size / 2, size / 2);
  ctx.rotate((rotationDeg * Math.PI) / 180);
  ctx.translate(-size / 2, -size / 2);

  // Clean matte white paper background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, size, size);

  if (showCutBorder) {
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = Math.max(1, size * 0.004);
    ctx.strokeRect(0, 0, size, size);
  }

  // Card layout proportions (generous white quiet zone around the 6x6 marker for reliable scanning)
  const markerSize = size * 0.64;
  const offset = (size - markerSize) / 2;
  const cell = markerSize / 6;
  const matrix = getMarkerMatrix6x6(cardNumber);

  // Draw crisp 6x6 black squares (slight 0.5px overlap prevents anti-aliasing white seams)
  ctx.fillStyle = '#09090b';
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 6; c++) {
      if (matrix[r][c] === 1) {
        ctx.fillRect(
          offset + c * cell - 0.3,
          offset + r * cell - 0.3,
          cell + 0.6,
          cell + 0.6
        );
      }
    }
  }

  // Edge answer letters: small, high-contrast, properly oriented for the student holding that side UP
  const letterFontSize = Math.round(size * 0.075);
  const edgePad = size * 0.092;
  ctx.fillStyle = '#0f172a';
  ctx.font = `700 ${letterFontSize}px "Plus Jakarta Sans", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Top: A (upright)
  ctx.fillText('A', size / 2, edgePad);

  // Right: B (oriented upright when B is rotated to the top)
  ctx.save();
  ctx.translate(size - edgePad, size / 2);
  ctx.rotate(Math.PI / 2);
  ctx.fillText('B', 0, 0);
  ctx.restore();

  // Bottom: C (oriented upright when C is rotated to the top)
  ctx.save();
  ctx.translate(size / 2, size - edgePad);
  ctx.rotate(Math.PI);
  ctx.fillText('C', 0, 0);
  ctx.restore();

  // Left: D (oriented upright when D is rotated to the top)
  ctx.save();
  ctx.translate(edgePad, size / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText('D', 0, 0);
  ctx.restore();

  // Card number in all 4 corners so the teacher can identify it at any angle
  const numFontSize = Math.round(size * 0.044);
  const cornerPad = size * 0.072;
  ctx.font = `600 ${numFontSize}px "IBM Plex Mono", monospace`;
  ctx.fillStyle = '#334155';
  const numLabel = `#${String(cardNumber).padStart(2, '0')}`;

  // Top-left
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(numLabel, cornerPad * 0.7, cornerPad * 0.55);

  // Bottom-right (rotated 180)
  ctx.save();
  ctx.translate(size - cornerPad * 0.7, size - cornerPad * 0.55);
  ctx.rotate(Math.PI);
  ctx.fillText(numLabel, 0, 0);
  ctx.restore();

  // Top-right (subtle student name or card number)
  ctx.textAlign = 'right';
  ctx.textBaseline = 'top';
  ctx.fillText(numLabel, size - cornerPad * 0.7, cornerPad * 0.55);

  // Bottom-left
  ctx.save();
  ctx.translate(cornerPad * 0.7, size - cornerPad * 0.55);
  ctx.rotate(Math.PI);
  ctx.fillText(numLabel, 0, 0);
  ctx.restore();

  // Optional tiny student name along bottom quiet zone (upright for teacher handout)
  if (studentName) {
    const nameSize = Math.round(size * 0.03);
    ctx.font = `500 ${nameSize}px "DM Sans", sans-serif`;
    ctx.fillStyle = '#475569';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const trimmed = studentName.length > 20 ? studentName.slice(0, 19) + '…' : studentName;
    ctx.fillText(trimmed, size / 2, size - size * 0.034);
  }

  ctx.restore();
}
