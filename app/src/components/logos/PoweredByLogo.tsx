export function PoweredByLogo({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center gap-1.5 ${className}`}>
      <span className="text-[11px] text-[#6B7280]">Powered by</span>
      <svg viewBox="0 0 90 16" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-3.5">
        <text x="0" y="12" fill="#6B7280" fontFamily="'Inter', system-ui, sans-serif" fontSize="11" fontWeight="500">Mercer</text>
        <text x="44" y="12" fill="#6B7280" fontFamily="'Inter', system-ui, sans-serif" fontSize="11" fontWeight="400">mettl</text>
        <circle cx="50" cy="4" r="1.5" fill="#4ADE80" />
      </svg>
    </div>
  );
}
