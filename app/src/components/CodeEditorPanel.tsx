import { useState, useRef, useEffect } from 'react';
import { RotateCcw, Moon, Code2, Maximize2, Minimize2, MoreVertical, Info } from 'lucide-react';
import type { Question } from '@/types';

const COMPILER_LABELS: Record<string, string> = {
  JAVA17: 'Java - 17',
  PYTHON3: 'Python - 3.11',
  CPP: 'C++ (GCC 11)',
  C: 'C (GCC 11)',
  CSHARP: 'Mono 4.6.2',
};

const highlightCode = (code: string, isDarkMode: boolean) => {
  const keywords = ['class', 'public', 'private', 'protected', 'static', 'int', 'String', 'throw', 'new', 'import', 'return', 'if', 'else', 'for', 'while', 'void', 'boolean', 'char', 'double', 'float', 'try', 'catch'];
  
  let escaped = code
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  // Highlighting comments
  const commentColor = isDarkMode ? 'text-[#6A9955]' : 'text-green-600';
  escaped = escaped.replace(/(\/\/.*)/g, `<span class="${commentColor}">$1</span>`);

  // Highlighting keywords
  const keywordColor = isDarkMode ? 'text-[#569cd6]' : 'text-[#1B5EBE]';
  const lines = escaped.split('\n').map(line => {
    const commentIndex = line.indexOf(`<span class="${commentColor}">`);
    let codePart = line;
    let commentPart = '';
    if (commentIndex !== -1) {
      codePart = line.substring(0, commentIndex);
      commentPart = line.substring(commentIndex);
    }
    
    const keywordRegex = new RegExp(`\\b(${keywords.join('|')})\\b`, 'g');
    codePart = codePart.replace(keywordRegex, `<span class="${keywordColor}">$1</span>`);
    
    return codePart + commentPart;
  });
  
  return lines.join('\n');
};

interface CodeEditorPanelProps {
  question: Question;
  code: string;
  onCodeChange: (newCode: string) => void;
  isBigScreen?: boolean;
}

export function CodeEditorPanel({
  question,
  code,
  onCodeChange,
  isBigScreen = false,
}: CodeEditorPanelProps) {
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [language, setLanguage] = useState(question.language || 'JAVA17');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const highlightRef = useRef<HTMLPreElement>(null);

  const handleScroll = (e: React.UIEvent<HTMLTextAreaElement>) => {
    if (highlightRef.current) {
      highlightRef.current.scrollTop = e.currentTarget.scrollTop;
      highlightRef.current.scrollLeft = e.currentTarget.scrollLeft;
    }
  };

  // Default to starter code if no code is provided
  useEffect(() => {
    if (!code && question.starterCode) {
      onCodeChange(question.starterCode);
    }
  }, [question.id, question.starterCode, code, onCodeChange]);

  const lineCount = (code || '').split('\n').length;
  // Ensure we at least show some line numbers to fill space like an editor
  const displayLines = Math.max(15, lineCount);

  return (
    <div
      className={`flex flex-col flex-1 min-h-0 ${
        isBigScreen
          ? 'border border-[#D1D5DB] rounded-[3px] overflow-hidden'
          : 'border-l border-[#E5E7EB]'
      } ${
        isExpanded ? 'fixed inset-x-0 top-[64px] bottom-[40px] z-40 rounded-none border-0' : ''
      } ${isDarkMode ? 'bg-[#1E1E1E] text-[#D4D4D4]' : 'bg-white text-[#374151]'}`}
    >
      {/* Editor Toolbar */}
      <div className={`flex items-center justify-between px-3 h-[44px] border-b ${isDarkMode ? 'border-[#333333]' : 'border-[#E5E7EB]'} text-[13px]`}>
        <div className="flex items-center gap-3">
          <select 
            className={`appearance-none bg-transparent font-medium cursor-pointer focus:outline-none pr-4 ${isDarkMode ? 'text-white' : 'text-[#374151]'}`}
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
          >
            <option value="JAVA17">JAVA17</option>
            <option value="CSHARP">CSHARP</option>
            <option value="PYTHON3">PYTHON3</option>
            <option value="CPP">CPP</option>
            <option value="C">C</option>
          </select>
          <span className={isDarkMode ? 'text-[#404040]' : 'text-[#D1D5DB]'}>|</span>
          <div className="flex items-center gap-2">
            <span className={isDarkMode ? 'text-[#858585]' : 'text-[#6B7280]'}>
              Compiler: {COMPILER_LABELS[language] || 'Java - 17'}
            </span>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onCodeChange(question.starterCode || '')}
            className={`hover:text-[#1B5EBE] transition-colors cursor-pointer ${isDarkMode ? 'text-[#858585]' : 'text-[#6B7280]'}`}
            title="Reset Code"
          >
            <RotateCcw size={16} />
          </button>
          <button 
            type="button"
            className={`hover:text-[#1B5EBE] transition-colors cursor-pointer ${isDarkMode ? 'text-[#858585]' : 'text-[#6B7280]'}`} 
            title="Toggle Theme"
            onClick={() => setIsDarkMode(!isDarkMode)}
          >
            <Moon size={16} />
          </button>
          <button
            type="button"
            className={`hover:text-[#1B5EBE] transition-colors cursor-pointer ${isDarkMode ? 'text-[#858585]' : 'text-[#6B7280]'}`}
            title="Editor Shortcuts"
          >
            <Code2 size={16} />
          </button>
          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            className={`hover:text-[#1B5EBE] transition-colors cursor-pointer ${isDarkMode ? 'text-[#858585]' : 'text-[#6B7280]'}`}
            title={isExpanded ? 'Exit Fullscreen' : 'Fullscreen'}
          >
            {isExpanded ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
          </button>
          <button
            type="button"
            className={`hover:text-[#1B5EBE] transition-colors cursor-pointer ${isDarkMode ? 'text-[#858585]' : 'text-[#6B7280]'}`}
            title="More Options"
          >
            <MoreVertical size={16} />
          </button>
        </div>
      </div>

      {/* Editor Body */}
      <div className="flex flex-1 min-h-0 overflow-hidden relative">
        {/* Line Numbers */}
        <div className={`w-[40px] flex-shrink-0 pt-2 text-right pr-2 select-none overflow-hidden text-[13px] font-mono leading-[1.5] ${isDarkMode ? 'bg-[#1E1E1E] text-[#858585] border-r border-[#333333]' : 'bg-[#F8F9FA] text-[#9CA3AF] border-r border-[#E5E7EB]'}`}>
          {Array.from({ length: displayLines }).map((_, i) => (
            <div key={i}>{i + 1}</div>
          ))}
        </div>
        
        {/* Editor Container */}
        <div className="flex-1 relative min-h-0 overflow-hidden">
          {/* Syntax Highlighted Background */}
          <pre
            ref={highlightRef}
            className={`absolute inset-0 p-2 m-0 text-[13px] font-mono leading-[1.5] whitespace-pre overflow-hidden pointer-events-none ${isDarkMode ? 'text-[#D4D4D4]' : 'text-black'}`}
            dangerouslySetInnerHTML={{ __html: highlightCode(code || '', isDarkMode) }}
            aria-hidden="true"
          />
          
          {/* Transparent Textarea Overlay */}
          <textarea
            ref={textareaRef}
            value={code || ''}
            onChange={(e) => onCodeChange(e.target.value)}
            onScroll={handleScroll}
            spellCheck={false}
            className={`absolute inset-0 p-2 m-0 resize-none outline-none text-[13px] font-mono leading-[1.5] whitespace-pre bg-transparent text-transparent ${isDarkMode ? 'caret-white' : 'caret-black'}`}
          />
        </div>
      </div>

      {/* Footer / Actions Bar */}
      <div className={`flex items-center justify-between px-4 h-[56px] border-t ${isDarkMode ? 'border-[#333333] bg-[#252526]' : 'border-[#E5E7EB] bg-white'}`}>
        <label className="flex items-center gap-2 cursor-pointer text-[13px] select-none">
          <input type="checkbox" className="w-[14px] h-[14px] border-[#D1D5DB] rounded cursor-pointer" />
          <span className={isDarkMode ? 'text-[#CCCCCC]' : 'text-[#374151]'}>Use Custom Input</span>
        </label>

        <div className="flex items-center gap-3">
          <button className={`w-[32px] h-[32px] flex items-center justify-center border rounded transition-colors ${isDarkMode ? 'border-[#404040] text-[#CCCCCC] hover:bg-[#333333]' : 'border-[#D1D5DB] text-[#6B7280] hover:bg-[#F3F4F6]'}`}>
            <Info size={16} />
          </button>
          <button className="h-[36px] px-5 bg-[#1B5EBE] hover:bg-[#154a96] text-white text-[13px] font-medium rounded transition-colors">
            Compile and Test
          </button>
          <button className={`h-[36px] px-5 border text-[13px] font-medium rounded transition-colors ${isDarkMode ? 'border-[#404040] text-[#CCCCCC] hover:bg-[#333333]' : 'border-[#D1D5DB] text-[#374151] hover:bg-[#F9FAFB] hover:border-[#9CA3AF]'}`}>
            Submit Code
          </button>
        </div>
      </div>
    </div>
  );
}
