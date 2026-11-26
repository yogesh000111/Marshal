import { useState, useRef, useEffect } from 'react';
import {
  RotateCcw,
  Moon,
  Code2,
  Maximize2,
  Minimize2,
  MoreVertical,
  Info,
  Loader2,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  X,
} from 'lucide-react';
import type { Question } from '@/types';

interface TestCaseResult {
  name: string;
  passed: boolean;
  input: string;
  expectedOutput?: string;
  actualOutput: string;
  stdout: string;
  error?: string;
  durationMs: number;
  isHidden?: boolean;
}

interface RunJavaResponse {
  status: 'success' | 'compile_error' | 'runtime_error' | 'error';
  compileOutput?: string;
  javaVersion?: string;
  executionTimeMs: number;
  results: TestCaseResult[];
  passedCount: number;
  totalCount: number;
}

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
  const [useCustomInput, setUseCustomInput] = useState(false);
  const [customInput, setCustomInput] = useState(
    question.examples?.[0]?.input || 'times = [[2,1,1],[2,3,1],[3,4,1]], n = 4, k = 2'
  );
  const [isRunning, setIsRunning] = useState(false);
  const [runMode, setRunMode] = useState<'compile_test' | 'submit' | 'custom' | null>(null);
  const [runResult, setRunResult] = useState<RunJavaResponse | null>(null);
  const [activeCaseIndex, setActiveCaseIndex] = useState(0);
  const [showOutputPanel, setShowOutputPanel] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const highlightRef = useRef<HTMLPreElement>(null);
  const lineNumbersRef = useRef<HTMLDivElement>(null);

  const handleScroll = (e: React.UIEvent<HTMLTextAreaElement>) => {
    if (highlightRef.current) {
      highlightRef.current.scrollTop = e.currentTarget.scrollTop;
      highlightRef.current.scrollLeft = e.currentTarget.scrollLeft;
    }
    if (lineNumbersRef.current) {
      lineNumbersRef.current.scrollTop = e.currentTarget.scrollTop;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const nextValue = `${code.substring(0, start)}\t${code.substring(end)}`;
      onCodeChange(nextValue);
      requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = start + 1;
          textareaRef.current.selectionEnd = start + 1;
        }
      });
    }
  };

  const handleRunJava = async (mode: 'compile_test' | 'submit' | 'custom') => {
    setShowOutputPanel(true);
    setActiveCaseIndex(0);
    setRunMode(mode);

    if (language !== 'JAVA17') {
      setRunResult({
        status: 'error',
        compileOutput: `Live compiler is currently configured for JAVA17. Please switch the language dropdown to JAVA17 to compile and execute.`,
        executionTimeMs: 0,
        results: [],
        passedCount: 0,
        totalCount: 0,
      });
      return;
    }

    setIsRunning(true);
    try {
      const response = await fetch('/api/run-java', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code,
          mode,
          customInput: mode === 'custom' ? customInput : undefined,
        }),
      });
      const contentType = response.headers.get('content-type') || '';
      if (!response.ok || !contentType.includes('application/json')) {
        setRunResult({
          status: 'error',
          compileOutput:
            'Java 17 local compiler endpoint (/api/run-java) is unavailable on this static deployment. Run locally via `npm run dev` with JDK 17 installed to compile and execute Java 17 code.',
          executionTimeMs: 0,
          results: [],
          passedCount: 0,
          totalCount: 0,
        });
        return;
      }
      const data = (await response.json()) as RunJavaResponse;
      setRunResult(data);
    } catch (err) {
      setRunResult({
        status: 'error',
        compileOutput:
          err instanceof Error
            ? `Failed to reach Java 17 runner: ${err.message}`
            : 'Failed to reach Java 17 runner.',
        executionTimeMs: 0,
        results: [],
        passedCount: 0,
        totalCount: 0,
      });
    } finally {
      setIsRunning(false);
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
        <div
          ref={lineNumbersRef}
          className={`w-[40px] flex-shrink-0 pt-2 text-right pr-2 select-none overflow-hidden text-[13px] font-mono leading-[1.5] ${isDarkMode ? 'bg-[#1E1E1E] text-[#858585] border-r border-[#333333]' : 'bg-[#F8F9FA] text-[#9CA3AF] border-r border-[#E5E7EB]'}`}
        >
          {Array.from({ length: displayLines }).map((_, i) => (
            <div key={i}>{i + 1}</div>
          ))}
        </div>
        
        {/* Editor Container */}
        <div className="flex-1 relative min-h-0 overflow-hidden">
          {/* Syntax Highlighted Background */}
          <pre
            ref={highlightRef}
            className={`absolute inset-0 p-2 m-0 text-[13px] font-mono leading-[1.5] [tab-size:4] whitespace-pre overflow-hidden pointer-events-none ${isDarkMode ? 'text-[#D4D4D4]' : 'text-black'}`}
            dangerouslySetInnerHTML={{ __html: highlightCode(code || '', isDarkMode) }}
            aria-hidden="true"
          />
          
          {/* Transparent Textarea Overlay */}
          <textarea
            ref={textareaRef}
            value={code || ''}
            onChange={(e) => onCodeChange(e.target.value)}
            onScroll={handleScroll}
            onKeyDown={handleKeyDown}
            spellCheck={false}
            className={`absolute inset-0 p-2 m-0 resize-none outline-none text-[13px] font-mono leading-[1.5] [tab-size:4] whitespace-pre bg-transparent text-transparent ${isDarkMode ? 'caret-white' : 'caret-black'}`}
          />
        </div>
      </div>

      {/* Custom Input Drawer */}
      {useCustomInput && (
        <div
          className={`px-4 py-2.5 border-t ${
            isDarkMode ? 'border-[#333333] bg-[#252526]' : 'border-[#E5E7EB] bg-[#F8F9FA]'
          }`}
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className={`text-[12px] font-medium ${isDarkMode ? 'text-[#CCCCCC]' : 'text-[#374151]'}`}>
              Custom Input
            </span>
            <span className={`text-[11px] ${isDarkMode ? 'text-[#858585]' : 'text-[#6B7280]'}`}>
              Format: times = [[2,1,1],[2,3,1],[3,4,1]], n = 4, k = 2
            </span>
          </div>
          <textarea
            value={customInput}
            onChange={(e) => setCustomInput(e.target.value)}
            rows={2}
            spellCheck={false}
            className={`w-full rounded border px-2.5 py-1.5 text-[12px] font-mono resize-none focus:outline-none focus:border-[#1B5EBE] ${
              isDarkMode
                ? 'bg-[#1E1E1E] border-[#404040] text-[#D4D4D4]'
                : 'bg-white border-[#D1D5DB] text-[#111827]'
            }`}
          />
        </div>
      )}

      {/* Compilation & Test Results Drawer */}
      {showOutputPanel && (
        <div
          className={`border-t flex flex-col max-h-[220px] ${
            isDarkMode ? 'border-[#333333] bg-[#1E1E1E] text-[#D4D4D4]' : 'border-[#E5E7EB] bg-[#F8FAFC] text-[#1F2937]'
          }`}
        >
          <div
            className={`flex items-center justify-between px-4 py-2 border-b text-[12px] ${
              isDarkMode ? 'border-[#333333] bg-[#252526]' : 'border-[#E5E7EB] bg-white'
            }`}
          >
            <div className="flex items-center gap-2.5">
              {isRunning ? (
                <>
                  <Loader2 size={14} className="animate-spin text-[#1B5EBE]" />
                  <span className="font-medium text-[#1B5EBE]">
                    Compiling & running with Java 17...
                  </span>
                </>
              ) : runResult?.status === 'compile_error' || runResult?.status === 'error' ? (
                <>
                  <XCircle size={14} className="text-[#DC2626]" />
                  <span className="font-semibold text-[#DC2626]">
                    {runResult.status === 'compile_error' ? 'Compilation Error' : 'Execution Error'}
                  </span>
                </>
              ) : runResult && runResult.passedCount === runResult.totalCount ? (
                <>
                  <CheckCircle2 size={14} className="text-[#16A34A]" />
                  <span className="font-semibold text-[#16A34A]">
                    {runMode === 'submit'
                      ? `Submitted! Passed ${runResult.passedCount}/${runResult.totalCount} Test Cases`
                      : runMode === 'custom'
                      ? 'Executed Successfully'
                      : `Passed ${runResult.passedCount}/${runResult.totalCount} Sample Test Cases`}
                  </span>
                </>
              ) : runResult ? (
                <>
                  <AlertTriangle size={14} className="text-[#D97706]" />
                  <span className="font-semibold text-[#D97706]">
                    {`Passed ${runResult.passedCount}/${runResult.totalCount} Test Cases`}
                  </span>
                </>
              ) : null}

              {!isRunning && runResult && (
                <span className={`text-[11px] ${isDarkMode ? 'text-[#858585]' : 'text-[#6B7280]'}`}>
                  {runResult.javaVersion ? `${runResult.javaVersion} · ` : ''}
                  {runResult.executionTimeMs}ms
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowOutputPanel(false)}
              className={`p-0.5 rounded hover:bg-black/10 cursor-pointer ${
                isDarkMode ? 'text-[#858585]' : 'text-[#6B7280]'
              }`}
              title="Close Output"
            >
              <X size={14} />
            </button>
          </div>

          <div className="p-3 overflow-y-auto text-[12px] flex-1 min-h-0">
            {!isRunning && runResult?.compileOutput && (
              <pre
                className={`p-2.5 rounded border font-mono text-[12px] whitespace-pre-wrap overflow-x-auto ${
                  isDarkMode
                    ? 'bg-[#2D1B1B] border-[#7F1D1D] text-[#FCA5A5]'
                    : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                }`}
              >
                {runResult.compileOutput}
              </pre>
            )}

            {!isRunning && runResult && runResult.results.length > 0 && (
              <div className="flex flex-col gap-2.5">
                <div className="flex flex-wrap gap-1.5">
                  {runResult.results.map((tc, idx) => (
                    <button
                      key={tc.name}
                      type="button"
                      onClick={() => setActiveCaseIndex(idx)}
                      className={`flex items-center gap-1.5 px-2.5 py-1 rounded border text-[11px] font-medium cursor-pointer transition-colors ${
                        activeCaseIndex === idx
                          ? 'border-[#1B5EBE] bg-[#E8F0FE] text-[#1B5EBE]'
                          : isDarkMode
                          ? 'border-[#404040] bg-[#252526] text-[#CCCCCC]'
                          : 'border-[#D1D5DB] bg-white text-[#374151] hover:bg-[#F3F4F6]'
                      }`}
                    >
                      {tc.passed ? (
                        <CheckCircle2 size={12} className="text-[#16A34A]" />
                      ) : (
                        <XCircle size={12} className="text-[#DC2626]" />
                      )}
                      <span>{tc.name}</span>
                    </button>
                  ))}
                </div>

                {(() => {
                  const activeCase = runResult.results[activeCaseIndex] ?? runResult.results[0];
                  if (!activeCase) return null;
                  return (
                    <div className="grid grid-cols-1 gap-2 font-mono text-[12px]">
                      {activeCase.error && (
                        <div
                          className={`p-2 rounded border whitespace-pre-wrap ${
                            isDarkMode
                              ? 'bg-[#2D1B1B] border-[#7F1D1D] text-[#FCA5A5]'
                              : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                          }`}
                        >
                          {activeCase.error}
                        </div>
                      )}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <div
                          className={`p-2 rounded border ${
                            isDarkMode ? 'bg-[#252526] border-[#333333]' : 'bg-white border-[#E5E7EB]'
                          }`}
                        >
                          <div className="text-[10px] font-sans uppercase tracking-wider text-[#6B7280] mb-1">
                            Input
                          </div>
                          <div className="whitespace-pre-wrap break-all">{activeCase.input}</div>
                        </div>
                        <div
                          className={`p-2 rounded border ${
                            isDarkMode ? 'bg-[#252526] border-[#333333]' : 'bg-white border-[#E5E7EB]'
                          }`}
                        >
                          <div className="text-[10px] font-sans uppercase tracking-wider text-[#6B7280] mb-1">
                            Your Output
                          </div>
                          <div className="whitespace-pre-wrap break-all">{activeCase.actualOutput}</div>
                        </div>
                        {activeCase.expectedOutput !== undefined && (
                          <div
                            className={`p-2 rounded border ${
                              isDarkMode ? 'bg-[#252526] border-[#333333]' : 'bg-white border-[#E5E7EB]'
                            }`}
                          >
                            <div className="text-[10px] font-sans uppercase tracking-wider text-[#6B7280] mb-1">
                              Expected Output
                            </div>
                            <div className="whitespace-pre-wrap break-all">{activeCase.expectedOutput}</div>
                          </div>
                        )}
                      </div>
                      {activeCase.stdout && (
                        <div
                          className={`p-2 rounded border ${
                            isDarkMode ? 'bg-[#252526] border-[#333333]' : 'bg-white border-[#E5E7EB]'
                          }`}
                        >
                          <div className="text-[10px] font-sans uppercase tracking-wider text-[#6B7280] mb-1">
                            Console Output (stdout)
                          </div>
                          <div className="whitespace-pre-wrap">{activeCase.stdout}</div>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Footer / Actions Bar */}
      <div className={`flex items-center justify-between px-4 h-[56px] border-t ${isDarkMode ? 'border-[#333333] bg-[#252526]' : 'border-[#E5E7EB] bg-white'}`}>
        <label className="flex items-center gap-2 cursor-pointer text-[13px] select-none">
          <input
            type="checkbox"
            checked={useCustomInput}
            onChange={(e) => setUseCustomInput(e.target.checked)}
            className="w-[14px] h-[14px] border-[#D1D5DB] rounded cursor-pointer"
          />
          <span className={isDarkMode ? 'text-[#CCCCCC]' : 'text-[#374151]'}>Use Custom Input</span>
        </label>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setShowOutputPanel((prev) => !prev)}
            title="Toggle Output Console"
            className={`w-[32px] h-[32px] flex items-center justify-center border rounded transition-colors cursor-pointer ${isDarkMode ? 'border-[#404040] text-[#CCCCCC] hover:bg-[#333333]' : 'border-[#D1D5DB] text-[#6B7280] hover:bg-[#F3F4F6]'}`}
          >
            <Info size={16} />
          </button>
          <button
            type="button"
            disabled={isRunning}
            onClick={() => handleRunJava(useCustomInput ? 'custom' : 'compile_test')}
            className="h-[36px] px-5 bg-[#1B5EBE] hover:bg-[#154a96] disabled:opacity-60 text-white text-[13px] font-medium rounded transition-colors cursor-pointer flex items-center gap-2"
          >
            {isRunning && runMode !== 'submit' && <Loader2 size={14} className="animate-spin" />}
            <span>Compile and Test</span>
          </button>
          <button
            type="button"
            disabled={isRunning}
            onClick={() => handleRunJava('submit')}
            className={`h-[36px] px-5 border text-[13px] font-medium rounded transition-colors cursor-pointer disabled:opacity-60 flex items-center gap-2 ${isDarkMode ? 'border-[#404040] text-[#CCCCCC] hover:bg-[#333333]' : 'border-[#D1D5DB] text-[#374151] hover:bg-[#F9FAFB] hover:border-[#9CA3AF]'}`}
          >
            {isRunning && runMode === 'submit' && <Loader2 size={14} className="animate-spin" />}
            <span>Submit Code</span>
          </button>
        </div>
      </div>
    </div>
  );
}
