import { Check } from 'lucide-react';
import type { Option } from '@/types';

interface OptionCardProps {
  option: Option;
  isSelected: boolean;
  type: 'single' | 'multi';
  onClick: () => void;
}

function CustomRadio({ checked }: { checked: boolean }) {
  return (
    <div
      className={`w-[18px] h-[18px] rounded-full border-[1.5px] flex items-center justify-center flex-shrink-0 transition-all duration-150 ${
        checked
          ? 'border-[#1B5EBE] bg-[#1B5EBE]'
          : 'border-[#D1D5DB] bg-white'
      }`}
    >
      {checked && (
        <div className="w-[7px] h-[7px] rounded-full bg-white" />
      )}
    </div>
  );
}

function CustomCheckbox({ checked }: { checked: boolean }) {
  return (
    <div
      className={`w-[18px] h-[18px] rounded-sm border-[1.5px] flex items-center justify-center flex-shrink-0 transition-all duration-150 ${
        checked
          ? 'border-[#1B5EBE] bg-[#1B5EBE]'
          : 'border-[#D1D5DB] bg-white'
      }`}
    >
      {checked && <Check size={12} className="text-white" strokeWidth={3} />}
    </div>
  );
}

export function OptionCard({ option, isSelected, type, onClick }: OptionCardProps) {
  return (
    <button
      onClick={onClick}
      className={`w-full text-left flex items-start gap-3 px-4 py-[14px] border rounded-[4px] transition-all duration-150 cursor-pointer ${
        isSelected
          ? 'border-[#1B5EBE] bg-[#EEF4FD]'
          : 'border-[#D1D5DB] bg-white hover:bg-[#F3F4F6]'
      }`}
    >
      {type === 'single' ? (
        <CustomRadio checked={isSelected} />
      ) : (
        <CustomCheckbox checked={isSelected} />
      )}
      <span className="text-[14px] text-[#111827] leading-[1.5] pt-px">
        {option.text}
      </span>
    </button>
  );
}
