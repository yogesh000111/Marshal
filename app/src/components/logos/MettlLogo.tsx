export function MettlLogo({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 45 20"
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
        fontWeight="400"
        letterSpacing="0.3"
      >
        mettl
      </text>
      {/* Green dot on the 'e' */}
      <circle cx="17.5" cy="5" r="2" fill="#4ADE80" />
    </svg>
  );
}
