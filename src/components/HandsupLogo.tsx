interface HandsupLogoProps {
  className?: string;
}

/**
 * Custom Handsupclass emblem: raised classroom hand paired with a response-card spark.
 */
export function HandsupLogo({ className = 'w-5 h-5' }: HandsupLogoProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      {/* Card frame pulse behind the hand */}
      <rect
        x="5"
        y="4"
        width="22"
        height="22"
        rx="6"
        stroke="currentColor"
        strokeWidth="2"
        strokeOpacity="0.42"
      />
      {/* Stylized raised hand */}
      <path
        d="M11 16.5V10.5C11 9.67 11.67 9 12.5 9C13.33 9 14 9.67 14 10.5V14.5M14 14.5V8.5C14 7.67 14.67 7 15.5 7C16.33 7 17 7.67 17 8.5V14.5M17 14.5V9.5C17 8.67 17.67 8 18.5 8C19.33 8 20 8.67 20 9.5V15.5M20 15.5V11.5C20 10.67 20.67 10 21.5 10C22.33 10 23 10.67 23 11.5V18.2C23 22.07 19.87 25.2 16 25.2C13.35 25.2 10.97 23.7 9.81 21.33L7.85 17.34C7.48 16.59 7.79 15.68 8.54 15.31C9.29 14.94 10.2 15.25 10.57 16L11 16.85"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
