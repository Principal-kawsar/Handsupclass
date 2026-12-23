import type { AnswerOption, DetectedMarker, Point2D } from '../types';
import { CANONICAL_EDGES, decodeMarkerBits } from './markers';

/**
 * Self-contained real-time fiducial marker detector & perspective decoder.
 * Pipeline:
 *  1. Downscale source frame to working canvas (<= 640px wide for ~30fps mobile)
 *  2. Grayscale conversion + Bradley-Roth integral-image adaptive threshold
 *  3. Outer border contour tracing of dark connected components (Suzuki-Abe style)
 *  4. Ramer-Douglas-Peucker polygon approximation -> convex 4-corner quads
 *  5. Clockwise corner sorting + exact 3x3 projective homography
 *  6. 6x6 outer border validation + local Otsu interior threshold
 *  7. 16-bit decode with Hamming <= 1 error correction + orientation (A/B/C/D pointing UP)
 */

interface HomographyMatrix {
  h00: number; h01: number; h02: number;
  h10: number; h11: number; h12: number;
  h20: number; h21: number;
}

/**
 * Solves projective homography mapping unit square (0,0),(1,0),(1,1),(0,1) -> p0,p1,p2,p3.
 */
function computeUnitSquareHomography(
  p0: Point2D,
  p1: Point2D,
  p2: Point2D,
  p3: Point2D
): HomographyMatrix | null {
  const dx1 = p1.x - p2.x;
  const dx2 = p3.x - p2.x;
  const dx3 = p0.x - p1.x + p2.x - p3.x;
  const dy1 = p1.y - p2.y;
  const dy2 = p3.y - p2.y;
  const dy3 = p0.y - p1.y + p2.y - p3.y;

  const det = dx1 * dy2 - dx2 * dy1;
  if (Math.abs(det) < 1e-6) return null;

  const h20 = (dx3 * dy2 - dx2 * dy3) / det;
  const h21 = (dx1 * dy3 - dx3 * dy1) / det;

  return {
    h00: p1.x - p0.x + h20 * p1.x,
    h01: p3.x - p0.x + h21 * p3.x,
    h02: p0.x,
    h10: p1.y - p0.y + h20 * p1.y,
    h11: p3.y - p0.y + h21 * p3.y,
    h12: p0.y,
    h20,
    h21,
  };
}

function projectPoint(h: HomographyMatrix, u: number, v: number): Point2D {
  const denom = h.h20 * u + h.h21 * v + 1;
  return {
    x: (h.h00 * u + h.h01 * v + h.h02) / denom,
    y: (h.h10 * u + h.h11 * v + h.h12) / denom,
  };
}

function computeOtsuThreshold(samples: number[]): { threshold: number; contrast: number } {
  let minVal = 255;
  let maxVal = 0;
  for (let i = 0; i < samples.length; i++) {
    const v = samples[i];
    if (v < minVal) minVal = v;
    if (v > maxVal) maxVal = v;
  }
  const contrast = maxVal - minVal;
  if (contrast < 24) {
    return { threshold: (minVal + maxVal) / 2, contrast };
  }

  // Coarse 64-bin Otsu histogram for fast local binarization
  const bins = new Uint16Array(64);
  for (let i = 0; i < samples.length; i++) {
    const b = Math.min(63, Math.max(0, Math.floor(samples[i] / 4)));
    bins[b]++;
  }

  const total = samples.length;
  let sumAll = 0;
  for (let i = 0; i < 64; i++) sumAll += i * bins[i];

  let sumB = 0;
  let wB = 0;
  let maxVar = -1;
  let bestBin = 32;

  for (let t = 0; t < 64; t++) {
    wB += bins[t];
    if (wB === 0) continue;
    const wF = total - wB;
    if (wF === 0) break;

    sumB += t * bins[t];
    const mB = sumB / wB;
    const mF = (sumAll - sumB) / wF;
    const varBetween = wB * wF * (mB - mF) * (mB - mF);
    if (varBetween > maxVar) {
      maxVar = varBetween;
      bestBin = t;
    }
  }

  return { threshold: (bestBin + 0.5) * 4, contrast };
}

function perpDist(p: Point2D, a: Point2D, b: Point2D): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-6) return Math.hypot(p.x - a.x, p.y - a.y);
  const t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq;
  const projX = a.x + t * dx;
  const projY = a.y + t * dy;
  return Math.hypot(p.x - projX, p.y - projY);
}

function simplifyRDP(points: Point2D[], epsilon: number): Point2D[] {
  if (points.length <= 2) return points;
  let maxDist = 0;
  let idx = 0;
  const first = points[0];
  const last = points[points.length - 1];

  for (let i = 1; i < points.length - 1; i++) {
    const d = perpDist(points[i], first, last);
    if (d > maxDist) {
      maxDist = d;
      idx = i;
    }
  }

  if (maxDist > epsilon) {
    const left = simplifyRDP(points.slice(0, idx + 1), epsilon);
    const right = simplifyRDP(points.slice(idx), epsilon);
    return left.slice(0, -1).concat(right);
  }
  return [first, last];
}

function simplifyClosedContour(contour: Point2D[], epsilon: number): Point2D[] {
  if (contour.length < 8) return contour;
  // Find point farthest from index 0 to split closed loop stably
  let farIdx = 0;
  let maxD = -1;
  const p0 = contour[0];
  for (let i = 1; i < contour.length; i++) {
    const d = Math.hypot(contour[i].x - p0.x, contour[i].y - p0.y);
    if (d > maxD) {
      maxD = d;
      farIdx = i;
    }
  }

  const part1 = contour.slice(0, farIdx + 1);
  const part2 = contour.slice(farIdx).concat([contour[0]]);
  const s1 = simplifyRDP(part1, epsilon);
  const s2 = simplifyRDP(part2, epsilon);
  return s1.slice(0, -1).concat(s2.slice(0, -1));
}

function contourArea(pts: Point2D[]): number {
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    area += a.x * b.y - b.x * a.y;
  }
  return Math.abs(area) * 0.5;
}

function sortCornersClockwise(pts: Point2D[]): [Point2D, Point2D, Point2D, Point2D] {
  const cx = (pts[0].x + pts[1].x + pts[2].x + pts[3].x) * 0.25;
  const cy = (pts[0].y + pts[1].y + pts[2].y + pts[3].y) * 0.25;
  const sorted = [...pts].sort(
    (a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx)
  );
  // In screen coords (y down), ascending atan2 goes clockwise starting from top-left (-3pi/4)
  return [sorted[0], sorted[1], sorted[2], sorted[3]];
}

function isValidConvexQuad(q: [Point2D, Point2D, Point2D, Point2D], minArea: number, maxArea: number): boolean {
  const area = contourArea(q);
  if (area < minArea || area > maxArea) return false;

  const lengths: number[] = [];
  let crossSign = 0;

  for (let i = 0; i < 4; i++) {
    const a = q[i];
    const b = q[(i + 1) % 4];
    const c = q[(i + 2) % 4];
    const abx = b.x - a.x;
    const aby = b.y - a.y;
    const bcx = c.x - b.x;
    const bcy = c.y - b.y;
    const len = Math.hypot(abx, aby);
    if (len < 12) return false;
    lengths.push(len);

    const cross = abx * bcy - aby * bcx;
    if (Math.abs(cross) < 1e-4) return false;
    const sign = cross > 0 ? 1 : -1;
    if (crossSign === 0) crossSign = sign;
    else if (crossSign !== sign) return false;
  }

  const minLen = Math.min(...lengths);
  const maxLen = Math.max(...lengths);
  if (maxLen / minLen > 2.4) return false;

  // Reject severely flattened parallelograms
  const perimeter = lengths[0] + lengths[1] + lengths[2] + lengths[3];
  const circularity = (16 * area) / (perimeter * perimeter);
  if (circularity < 0.35) return false;

  return true;
}

// 8-neighbor offsets clockwise starting from East
const DX8 = [1, 1, 0, -1, -1, -1, 0, 1];
const DY8 = [0, 1, 1, 1, 0, -1, -1, -1];

/**
 * Traces outer contours of dark blobs on a binary image (1 = dark, 0 = white)
 * using Moore-Neighbor boundary following with visited labeling.
 */
function findDarkOuterContours(bin: Uint8Array, w: number, h: number): Point2D[][] {
  const visited = new Uint8Array(w * h);
  const contours: Point2D[][] = [];
  const minContourLen = 40;
  const maxContourLen = (w + h) * 2.2;

  for (let y = 2; y < h - 2; y++) {
    const rowOffset = y * w;
    for (let x = 2; x < w - 2; x++) {
      const idx = rowOffset + x;
      // Outer dark boundary start: bright pixel to the left, dark pixel here, not visited
      if (bin[idx] === 1 && bin[idx - 1] === 0 && visited[idx] === 0) {
        const pts: Point2D[] = [];
        let cx = x;
        let cy = y;
        let dir = 4; // came from West (bright)
        let steps = 0;

        let minX = cx, maxX = cx, minY = cy, maxY = cy;
        let closed = false;

        while (steps < maxContourLen) {
          pts.push({ x: cx, y: cy });
          visited[cy * w + cx] = 1;
          if (cx < minX) minX = cx;
          if (cx > maxX) maxX = cx;
          if (cy < minY) minY = cy;
          if (cy > maxY) maxY = cy;

          // Search clockwise starting from (dir + 1) % 8
          let found = false;
          for (let i = 1; i <= 8; i++) {
            const nd = (dir + i) & 7;
            const nx = cx + DX8[nd];
            const ny = cy + DY8[nd];
            if (nx >= 0 && nx < w && ny >= 0 && ny < h && bin[ny * w + nx] === 1) {
              cx = nx;
              cy = ny;
              // Backtrack direction points roughly back to previous pixel
              dir = (nd + 4) & 7;
              found = true;
              break;
            }
          }

          if (!found) break;
          steps++;
          if (cx === x && cy === y && steps > 4) {
            closed = true;
            break;
          }
        }

        const bw = maxX - minX;
        const bh = maxY - minY;
        if (closed && pts.length >= minContourLen && bw >= 18 && bh >= 18 && bw < w * 0.92 && bh < h * 0.92) {
          contours.push(pts);
        }

        // Skip across the dark run to avoid re-entering interior immediately
        while (x + 1 < w - 2 && bin[rowOffset + x + 1] === 1) {
          x++;
        }
      }
    }
  }

  return contours;
}

function sampleGrayBilinear(gray: Uint8Array, w: number, h: number, x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  if (ix < 0 || iy < 0 || ix >= w - 1 || iy >= h - 1) {
    const cx = Math.min(w - 1, Math.max(0, Math.round(x)));
    const cy = Math.min(h - 1, Math.max(0, Math.round(y)));
    return gray[cy * w + cx];
  }
  const fx = x - ix;
  const fy = y - iy;
  const idx = iy * w + ix;
  const a = gray[idx];
  const b = gray[idx + 1];
  const c = gray[idx + w];
  const d = gray[idx + w + 1];
  return a * (1 - fx) * (1 - fy) + b * fx * (1 - fy) + c * (1 - fx) * fy + d * fx * fy;
}

function sampleCellAverage(gray: Uint8Array, w: number, h: number, hom: HomographyMatrix, r: number, c: number): number {
  // Sample 3x3 sub-points strictly within the center 50% of cell (r,c) in the 6x6 grid
  const uBase = (c + 0.5) / 6;
  const vBase = (r + 0.5) / 6;
  const delta = 0.28 / 6;
  let sum = 0;
  for (let dv = -1; dv <= 1; dv++) {
    for (let du = -1; du <= 1; du++) {
      const p = projectPoint(hom, uBase + du * delta, vBase + dv * delta);
      sum += sampleGrayBilinear(gray, w, h, p.x, p.y);
    }
  }
  return sum / 9;
}

function computeCornerOverlap(a: Point2D[], b: Point2D[]): boolean {
  const caX = (a[0].x + a[1].x + a[2].x + a[3].x) * 0.25;
  const caY = (a[0].y + a[1].y + a[2].y + a[3].y) * 0.25;
  const cbX = (b[0].x + b[1].x + b[2].x + b[3].x) * 0.25;
  const cbY = (b[0].y + b[1].y + b[2].y + b[3].y) * 0.25;
  const dist = Math.hypot(caX - cbX, caY - cbY);
  const sizeA = Math.hypot(a[0].x - a[2].x, a[0].y - a[2].y);
  return dist < sizeA * 0.35;
}

export class MarkerDetector {
  private workCanvas: HTMLCanvasElement;
  private workCtx: CanvasRenderingContext2D;
  private integral: Int32Array = new Int32Array(0);
  private gray: Uint8Array = new Uint8Array(0);
  private bin: Uint8Array = new Uint8Array(0);

  constructor() {
    this.workCanvas = document.createElement('canvas');
    const ctx = this.workCanvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('Unable to initialize canvas context for marker detection');
    this.workCtx = ctx;
  }

  public detect(
    source: HTMLVideoElement | HTMLCanvasElement | HTMLImageElement,
    sourceWidth: number,
    sourceHeight: number,
    maxWorkWidth = 640
  ): DetectedMarker[] {
    if (sourceWidth <= 0 || sourceHeight <= 0) return [];

    const scale = sourceWidth > maxWorkWidth ? maxWorkWidth / sourceWidth : 1;
    const w = Math.max(64, Math.round(sourceWidth * scale));
    const h = Math.max(64, Math.round(sourceHeight * scale));

    if (this.workCanvas.width !== w || this.workCanvas.height !== h) {
      this.workCanvas.width = w;
      this.workCanvas.height = h;
      this.gray = new Uint8Array(w * h);
      this.bin = new Uint8Array(w * h);
      this.integral = new Int32Array((w + 1) * (h + 1));
    }

    this.workCtx.drawImage(source, 0, 0, w, h);
    const imgData = this.workCtx.getImageData(0, 0, w, h).data;
    const gray = this.gray;
    const bin = this.bin;
    const integral = this.integral;
    const stride = w + 1;

    // Step 1: Grayscale + integral image in one pass
    for (let y = 0; y < h; y++) {
      let rowSum = 0;
      const gRow = y * w;
      const iRow = (y + 1) * stride;
      const iPrev = y * stride;
      for (let x = 0; x < w; x++) {
        const p = (gRow + x) << 2;
        // Integer luma approximation
        const l = (imgData[p] * 77 + imgData[p + 1] * 150 + imgData[p + 2] * 29) >> 8;
        gray[gRow + x] = l;
        rowSum += l;
        integral[iRow + x + 1] = integral[iPrev + x + 1] + rowSum;
      }
    }

    // Step 2: Bradley-Roth adaptive thresholding (handles classroom shadows gracefully)
    const halfWin = Math.max(9, Math.round(Math.min(w, h) * 0.045));
    const factor = 0.85; // dark if pixel < 85% of local window mean

    for (let y = 0; y < h; y++) {
      const y1 = Math.max(0, y - halfWin);
      const y2 = Math.min(h - 1, y + halfWin);
      const r1 = y1 * stride;
      const r2 = (y2 + 1) * stride;
      const gRow = y * w;

      for (let x = 0; x < w; x++) {
        const x1 = Math.max(0, x - halfWin);
        const x2 = Math.min(w - 1, x + halfWin);
        const count = (x2 - x1 + 1) * (y2 - y1 + 1);
        const sum =
          integral[r2 + x2 + 1] -
          integral[r1 + x2 + 1] -
          integral[r2 + x1] +
          integral[r1 + x1];
        bin[gRow + x] = gray[gRow + x] * count < sum * factor ? 1 : 0;
      }
    }

    // Step 3: Find outer contours of dark components
    const contours = findDarkOuterContours(bin, w, h);
    const minArea = Math.max(360, w * h * 0.0008);
    const maxArea = w * h * 0.65;
    const invScale = 1 / scale;

    const detected: DetectedMarker[] = [];

    for (let ci = 0; ci < contours.length; ci++) {
      const contour = contours[ci];
      // Fast perimeter estimate
      const peri = contour.length;

      // Try a couple RDP tolerances for crisp or slightly blurred quads
      let quad: [Point2D, Point2D, Point2D, Point2D] | null = null;
      const epsOptions = [0.032 * peri, 0.048 * peri, 0.022 * peri];
      for (const eps of epsOptions) {
        const poly = simplifyClosedContour(contour, eps);
        if (poly.length === 4) {
          const sorted = sortCornersClockwise(poly);
          if (isValidConvexQuad(sorted, minArea, maxArea)) {
            quad = sorted;
            break;
          }
        }
      }
      if (!quad) continue;

      const hom = computeUnitSquareHomography(quad[0], quad[1], quad[2], quad[3]);
      if (!hom) continue;

      // Sample all 36 cells of the 6x6 marker grid
      const allSamples: number[] = new Array(36);
      const borderSamples: number[] = [];
      const interiorSamples: number[] = [];
      for (let r = 0; r < 6; r++) {
        for (let c = 0; c < 6; c++) {
          const v = sampleCellAverage(gray, w, h, hom, r, c);
          allSamples[r * 6 + c] = v;
          if (r === 0 || r === 5 || c === 0 || c === 5) borderSamples.push(v);
          else interiorSamples.push(v);
        }
      }

      const { threshold, contrast } = computeOtsuThreshold(allSamples);
      if (contrast < 30) continue;

      // Verify solid black outer border (at least 18 of 20 border cells dark)
      let darkBorder = 0;
      for (let i = 0; i < borderSamples.length; i++) {
        if (borderSamples[i] < threshold) darkBorder++;
      }
      if (darkBorder < 18) continue;

      // Encode 16 interior bits (row-major 4x4)
      let bits = 0;
      for (let i = 0; i < 16; i++) {
        if (interiorSamples[i] < threshold) {
          bits |= 1 << (15 - i);
        }
      }

      const match = decodeMarkerBits(bits);
      if (!match) continue;

      // Verify quad wasn't already detected (duplicate suppression preferring lower Hamming distance)
      const dupIdx = detected.findIndex((d) =>
        computeCornerOverlap(
          d.corners.map((p) => ({ x: p.x * scale, y: p.y * scale })),
          quad!
        )
      );
      if (dupIdx !== -1) {
        if (match.hammingDistance < detected[dupIdx].hammingDistance) {
          detected.splice(dupIdx, 1);
        } else {
          continue;
        }
      }

      // Map image edge indices (0: P0->P1, 1: P1->P2, 2: P2->P3, 3: P3->P0) to physical card letters
      const edgeLabels: [AnswerOption, AnswerOption, AnswerOption, AnswerOption] = [
        CANONICAL_EDGES[(0 - match.rotCW + 4) % 4],
        CANONICAL_EDGES[(1 - match.rotCW + 4) % 4],
        CANONICAL_EDGES[(2 - match.rotCW + 4) % 4],
        CANONICAL_EDGES[(3 - match.rotCW + 4) % 4],
      ];

      // Determine which physical edge is pointing UP in the camera image (smallest midpoint Y)
      let topEdgeIndex = 0;
      let minMidY = Infinity;
      for (let e = 0; e < 4; e++) {
        const a = quad[e];
        const b = quad[(e + 1) % 4];
        const midY = (a.y + b.y) * 0.5;
        if (midY < minMidY) {
          minMidY = midY;
          topEdgeIndex = e;
        }
      }

      const answer = edgeLabels[topEdgeIndex];
      const scaledCorners: [Point2D, Point2D, Point2D, Point2D] = [
        { x: quad[0].x * invScale, y: quad[0].y * invScale },
        { x: quad[1].x * invScale, y: quad[1].y * invScale },
        { x: quad[2].x * invScale, y: quad[2].y * invScale },
        { x: quad[3].x * invScale, y: quad[3].y * invScale },
      ];

      detected.push({
        cardNumber: match.cardNumber,
        answer,
        corners: scaledCorners,
        topEdgeIndex,
        rotationDeg: (match.rotCW * 90) % 360,
        hammingDistance: match.hammingDistance,
        edgeLabels,
      });
    }

    return detected;
  }
}
