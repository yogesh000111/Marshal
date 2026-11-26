import { ChevronLeft, ChevronRight, LayoutGrid, Info } from 'lucide-react';
import type { Section } from '@/types';

interface QuestionNavProps {
  sections: Section[];
  currentSectionIndex: number;
  totalQuestions: number;
  currentQuestion: number;
  attemptedCount: number;
  isBigScreen?: boolean;
  hideAttempted?: boolean;
  onSectionChange: (index: number) => void;
  onQuestionChange: (index: number) => void;
}

export function QuestionNav({
  sections,
  currentSectionIndex,
  totalQuestions,
  currentQuestion,
  attemptedCount,
  isBigScreen = false,
  hideAttempted = false,
  onSectionChange,
  onQuestionChange,
}: QuestionNavProps) {
  const maxVisible = 10;
  let start = Math.max(0, currentQuestion - Math.floor(maxVisible / 2));
  let end = start + maxVisible;
  if (end > totalQuestions) {
    end = totalQuestions;
    start = Math.max(0, end - maxVisible);
  }
  const visibleIndices = Array.from({ length: end - start }, (_, i) => start + i);

  return (
    <div className="border-b border-[#E5E7EB]">
      {/* Nav row */}
      <div className="flex items-center justify-between px-4 py-2">
        {/* Left: Section dropdown */}
        <div className="flex items-center gap-2">
          <select
            value={currentSectionIndex}
            onChange={(e) => onSectionChange(Number(e.target.value))}
            className="h-[36px] px-3 pr-8 text-[13px] text-[#374151] border border-[#D1D5DB] rounded bg-white appearance-none cursor-pointer hover:border-[#9CA3AF] transition-colors focus:outline-none focus:border-[#1B5EBE] focus:ring-1 focus:ring-[#1B5EBE]"
            style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%236B7280' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E")`,
              backgroundRepeat: 'no-repeat',
              backgroundPosition: 'right 8px center',
            }}
          >
            {sections.map((sec, idx) => (
              <option key={sec.id} value={idx}>{sec.name}</option>
            ))}
          </select>
          <button className="w-[36px] h-[36px] flex items-center justify-center border border-[#D1D5DB] rounded hover:bg-[#F3F4F6] transition-colors">
            <Info size={16} className="text-[#6B7280]" />
          </button>
        </div>

        {/* Center: Question pills */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => onQuestionChange(Math.max(0, currentQuestion - 1))}
            className="w-7 h-7 flex items-center justify-center text-[#9CA3AF] hover:text-[#4B5563] transition-colors disabled:opacity-30"
            disabled={currentQuestion === 0}
          >
            <ChevronLeft size={18} />
          </button>

          {visibleIndices.map((i) => (
            <button
              key={i}
              onClick={() => onQuestionChange(i)}
              className={`min-w-[36px] h-[32px] px-3 text-[13px] font-medium rounded border transition-all duration-150 ${
                i === currentQuestion
                  ? 'border-[#1B5EBE] bg-[#E8F0FE] text-[#1B5EBE]'
                  : 'border-[#D1D5DB] text-[#6B7280] hover:border-[#9CA3AF] hover:bg-[#F9FAFB]'
              }`}
            >
              {i + 1}
            </button>
          ))}

          <button
            onClick={() => onQuestionChange(Math.min(totalQuestions - 1, currentQuestion + 1))}
            className="w-7 h-7 flex items-center justify-center text-[#9CA3AF] hover:text-[#4B5563] transition-colors disabled:opacity-30"
            disabled={currentQuestion === totalQuestions - 1}
          >
            <ChevronRight size={18} />
          </button>

          <button className="w-8 h-8 flex items-center justify-center text-[#6B7280] hover:text-[#374151] hover:bg-[#F3F4F6] rounded transition-colors ml-1">
            <LayoutGrid size={16} />
          </button>
        </div>

        {/* Right: Attempted count + Next Section */}
        <div className="flex items-center gap-3">
          {!hideAttempted && (
            <div className="text-[12px] text-[#6B7280]">
              Attempted: {attemptedCount}/{totalQuestions}
            </div>
          )}
          {isBigScreen && currentSectionIndex < sections.length - 1 && (
            <button
              type="button"
              onClick={() => onSectionChange(currentSectionIndex + 1)}
              className="h-[32px] px-3.5 bg-[#198754] hover:bg-[#157347] text-white text-[12px] font-medium rounded transition-colors cursor-pointer"
            >
              Next Section
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
