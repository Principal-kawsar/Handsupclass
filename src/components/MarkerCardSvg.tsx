import { getMarkerMatrix6x6 } from '../lib/markers';

interface MarkerCardSvgProps {
  cardNumber: number;
  studentName?: string;
  showCutBorder?: boolean;
  rotationDeg?: number;
  className?: string;
}

/**
 * Vector-sharp printable fiducial marker card (6x6 grid with 1-cell solid black outer border
 * and 4x4 error-corrected interior pattern).
 * ViewBox 0..1000 so print output stays razor-sharp at any DPI.
 */
export function MarkerCardSvg({
  cardNumber,
  studentName,
  showCutBorder = true,
  rotationDeg = 0,
  className = '',
}: MarkerCardSvgProps) {
  const matrix = getMarkerMatrix6x6(cardNumber);
  const markerSize = 640;
  const offset = (1000 - markerSize) / 2; // 180
  const cell = markerSize / 6;
  const numLabel = `#${String(cardNumber).padStart(2, '0')}`;
  const trimmedName =
    studentName && studentName.length > 22
      ? `${studentName.slice(0, 21)}…`
      : studentName;

  return (
    <svg
      viewBox="0 0 1000 1000"
      className={`block w-full h-auto bg-white select-none ${className}`}
      role="img"
      aria-label={`Student card ${cardNumber}${studentName ? ` for ${studentName}` : ''}`}
      style={{
        transform: rotationDeg ? `rotate(${rotationDeg}deg)` : undefined,
        transition: 'transform 200ms cubic-bezier(0.16, 1, 0.3, 1)',
      }}
    >
      {/* Clean matte white paper background */}
      <rect x="0" y="0" width="1000" height="1000" fill="#ffffff" />

      {/* Optional dashed cut border */}
      {showCutBorder && (
        <rect
          x="6"
          y="6"
          width="988"
          height="988"
          fill="none"
          stroke="#cbd5e1"
          strokeWidth="6"
          strokeDasharray="18 14"
        />
      )}

      {/* 6x6 high-contrast fiducial marker with slight bleed to prevent hairline gaps on print */}
      <g fill="#09090b">
        {matrix.map((row, r) =>
          row.map((val, c) =>
            val === 1 ? (
              <rect
                key={`${r}-${c}`}
                x={offset + c * cell - 0.6}
                y={offset + r * cell - 0.6}
                width={cell + 1.2}
                height={cell + 1.2}
              />
            ) : null
          )
        )}
      </g>

      {/* Edge answer letters — each oriented upright when that letter is held UP */}
      <g
        fill="#0f172a"
        fontFamily='"Plus Jakarta Sans", system-ui, sans-serif'
        fontWeight="700"
        fontSize="74"
        textAnchor="middle"
        dominantBaseline="central"
      >
        {/* Top edge: A */}
        <text x="500" y="96">
          A
        </text>

        {/* Right edge: B */}
        <text x="904" y="500" transform="rotate(90 904 500)">
          B
        </text>

        {/* Bottom edge: C */}
        <text x="500" y="904" transform="rotate(180 500 904)">
          C
        </text>

        {/* Left edge: D */}
        <text x="96" y="500" transform="rotate(-90 96 500)">
          D
        </text>
      </g>

      {/* Small Student Card Number in corners */}
      <g
        fill="#334155"
        fontFamily='"IBM Plex Mono", ui-monospace, monospace'
        fontWeight="600"
        fontSize="42"
      >
        <text x="58" y="84" textAnchor="start">
          {numLabel}
        </text>
        <text x="942" y="84" textAnchor="end">
          {numLabel}
        </text>
        <text x="58" y="936" textAnchor="end" transform="rotate(180 58 920)">
          {numLabel}
        </text>
        <text x="942" y="936" textAnchor="start" transform="rotate(180 942 920)">
          {numLabel}
        </text>
      </g>

      {/* Optional subtle student name in lower quiet margin */}
      {trimmedName && (
        <text
          x="500"
          y="964"
          fill="#475569"
          fontFamily='"DM Sans", system-ui, sans-serif'
          fontWeight="500"
          fontSize="30"
          textAnchor="middle"
          dominantBaseline="central"
        >
          {trimmedName}
        </text>
      )}
    </svg>
  );
}
