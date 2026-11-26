import { Eraser } from 'lucide-react';
import type { Question } from '@/types';
import { OptionCard } from './OptionCard';

interface AnswerPanelProps {
  question: Question;
  selectedOptions: string[];
  onSelect: (optionId: string) => void;
  onClear: () => void;
}

export function AnswerPanel({ question, selectedOptions, onSelect, onClear }: AnswerPanelProps) {
  const handleOptionClick = (optionId: string) => {
    if (question.type === 'single') {
      // Single select: only one option
      onSelect(optionId);
    } else {
      // Multi select: toggle
      onSelect(optionId);
    }
  };

  return (
    <div className="flex-1 p-6 min-h-0 overflow-y-auto">
      {/* Top row */}
      <div className="flex items-center justify-between mb-5">
        <span className="text-[14px] font-semibold text-[#111827]">
          {question.prompt}
        </span>
        <button
          onClick={onClear}
          className="flex items-center gap-1.5 text-[13px] text-[#6B7280] hover:text-red-500 transition-colors cursor-pointer"
        >
          <Eraser size={14} />
          <span>Clear Response</span>
        </button>
      </div>

      {/* Options */}
      <div className="flex flex-col gap-3">
        {question.options?.map((option) => (
          <OptionCard
            key={option.id}
            option={option}
            isSelected={selectedOptions.includes(option.id)}
            type={question.type as 'single' | 'multi'}
            onClick={() => handleOptionClick(option.id)}
          />
        ))}
      </div>
    </div>
  );
}
