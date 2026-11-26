import { Clock, Maximize, Minimize, Settings, RefreshCw } from 'lucide-react';
import lpuLogo from '../assets/lpu-logo.png';

interface HeaderProps {
  formattedTime: string;
  lastSaved: number;
  onSubmit: () => void;
  isBigScreen: boolean;
  onToggleBigScreen: () => void;
}

export function Header({
  formattedTime,
  lastSaved,
  onSubmit,
  isBigScreen,
  onToggleBigScreen,
}: HeaderProps) {
  return (
    <header className="fixed top-0 left-0 right-0 z-50 h-[64px] bg-[#0B2B5B] border-b border-[#091E3C]">
      <div className="h-full flex items-center justify-between px-6">
        {/* Left cluster */}
        <div className="flex items-center gap-4">
          <div className="bg-white p-1 rounded-sm">
            <img src={lpuLogo} alt="LPU Logo" className="h-10 w-auto" />
          </div>
          <div className="w-px h-6 bg-white/20 ml-2" />
          <div className="flex flex-col">
            <span className="text-white text-[13px] font-semibold tracking-wide leading-tight">
              yogesh
            </span>
            <div className="flex items-center gap-1.5 text-white/65 mt-0.5">
              <span className="text-[11px] text-white/85 font-medium">
                MERCER METTL
              </span>
              <span className="text-white/40">/</span>
              <RefreshCw size={10} />
              <span className="text-[10px]">Saved: {lastSaved}s ago</span>
            </div>
          </div>
        </div>

        {/* Right cluster */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5 text-white">
            <Clock size={16} className="text-white/80" />
            <span className="text-sm font-medium">
              {isBigScreen ? 'Assessment Time' : 'Test Time'}: {formattedTime}
            </span>
          </div>
          <button
            type="button"
            onClick={onToggleBigScreen}
            title={isBigScreen ? 'Exit Big Screen' : 'Open Big Screen'}
            aria-label={isBigScreen ? 'Exit Big Screen' : 'Open Big Screen'}
            className="text-white/70 hover:text-white transition-colors p-1 cursor-pointer"
          >
            {isBigScreen ? <Minimize size={18} /> : <Maximize size={18} />}
          </button>
          <button
            type="button"
            className="text-white/70 hover:text-white transition-colors p-1 cursor-pointer"
          >
            <Settings size={18} />
          </button>
          <button
            type="button"
            onClick={onSubmit}
            className="bg-[#1A314A] border border-white/20 text-white px-6 py-2 text-sm font-bold rounded shadow-sm hover:bg-[#244264] transition-all ml-2 cursor-pointer"
          >
            {isBigScreen ? 'Finish Assessment' : 'SUBMIT'}
          </button>
        </div>
      </div>
    </header>
  );
}
