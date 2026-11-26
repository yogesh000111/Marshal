import { Fragment } from 'react';
import { Bookmark } from 'lucide-react';
import type { Question } from '@/types';

function renderInlineText(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-[#111827]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={idx}
          className="px-1 py-0.5 bg-[#F3F4F6] text-[#111827] rounded text-[13px] font-mono"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}

interface QuestionPanelProps {
  question: Question;
  questionNumber: number;
  isFlagged: boolean;
  onToggleFlag: () => void;
}

export function QuestionPanel({
  question,
  questionNumber,
  isFlagged,
  onToggleFlag,
}: QuestionPanelProps) {
  return (
    <div className="flex-1 p-6 border-r border-[#E5E7EB] min-h-0 overflow-y-auto">
      {/* Top row */}
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <Bookmark
            size={14}
            className={isFlagged ? 'text-[#1B5EBE] fill-[#1B5EBE]' : 'text-[#9CA3AF]'}
          />
          <span className="text-[15px] font-semibold text-[#111827]">
            Question {questionNumber}
          </span>
        </div>
        <button
          onClick={onToggleFlag}
          className="flex items-center gap-1.5 text-[13px] text-[#6B7280] hover:text-[#1B5EBE] transition-colors cursor-pointer"
        >
          <Bookmark
            size={14}
            className={isFlagged ? 'text-[#1B5EBE] fill-[#1B5EBE]' : 'text-[#9CA3AF]'}
          />
          <span>Revisit Later</span>
        </button>
      </div>

      {question.type === 'coding' && question.prompt && (
        <div className="text-[#1B5EBE] text-[14px] font-medium mb-4 hover:underline cursor-pointer">
          {question.prompt}
        </div>
      )}

      {/* Question text */}
      <div className="text-[14px] text-[#374151] leading-[1.6] whitespace-pre-line">
        {renderInlineText(question.text)}
      </div>

      {question.type === 'coding' && (
        <div className="mt-6 flex flex-col gap-5 text-[14px] text-[#374151]">
          {question.inputSpec && (
            <div>
              <div className="font-semibold text-[#111827] mb-2">Input Specification</div>
              <div className="bg-[#F8F9FA] p-3 rounded text-[13px] border border-[#E5E7EB] whitespace-pre-wrap font-mono">
                {question.inputSpec}
              </div>
            </div>
          )}
          
          {question.outputSpec && (
            <div>
              <div className="font-semibold text-[#111827] mb-2">Output Specification</div>
              <div className="bg-[#F8F9FA] p-3 rounded text-[13px] border border-[#E5E7EB] whitespace-pre-wrap font-mono">
                {question.outputSpec}
              </div>
            </div>
          )}

          {question.examples?.map((ex, idx) => (
            <div key={idx}>
              <div className="font-semibold text-[#111827] mb-2">Example {idx + 1}:</div>
              <div className="bg-[#F8F9FA] p-3 rounded text-[13px] border border-[#E5E7EB] mb-2 whitespace-pre-wrap font-mono">
                {ex.input}
              </div>
              <div className="font-semibold text-[#111827] mb-2">Output:</div>
              <div className="bg-[#F8F9FA] p-3 rounded text-[13px] border border-[#E5E7EB] whitespace-pre-wrap font-mono">
                {ex.output}
              </div>
            </div>
          ))}

          {question.explanation && (
            <div>
              <div className="font-semibold text-[#111827] mb-2">Explanation:</div>
              <div className="text-[14px] leading-[1.6] whitespace-pre-wrap">
                {question.explanation}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
