export function MercerLogo({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 80 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <text
        x="0"
        y="15"
        fill="white"
        fontFamily="'Inter', system-ui, sans-serif"
        fontSize="16"
        fontWeight="500"
        letterSpacing="0.5"
      >
        Mercer
      </text>
    </svg>
  );
}
