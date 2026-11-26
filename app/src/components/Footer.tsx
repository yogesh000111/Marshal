import { Wifi } from 'lucide-react';
import { PoweredByLogo } from './logos/PoweredByLogo';

export function Footer() {
  return (
    <footer className="fixed bottom-0 left-0 right-0 z-50 h-[40px] bg-white border-t border-[#D8DDE4]">
      <div className="h-full flex items-center justify-between px-4">
        {/* Left */}
        <div className="flex items-center gap-2 text-[#6B7280]">
          <span className="text-[11px]">Mettl Online Assessment &copy; 2021-2031</span>
          <Wifi size={12} className="text-[#22C55E]" />
        </div>

        {/* Center */}
        <div className="flex items-center gap-2 text-[#6B7280]">
          <span className="text-[11px]">Need Help? Contact us (Please add country code while dialing):</span>
          <span className="text-xs">&#127482;&#127480;</span>
          <span className="text-[11px]">+1 (800) 265-6038</span>
          <span className="text-xs ml-2">&#127470;&#127475;</span>
          <span className="text-[11px]">+91 80471-89190</span>
        </div>

        {/* Right */}
        <PoweredByLogo />
      </div>
    </footer>
  );
}
