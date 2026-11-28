import { useState, useEffect, useCallback } from 'react';
import { sections } from '@/data/questions';
import { QuestionNav } from './QuestionNav';
import { QuestionPanel } from './QuestionPanel';
import { AnswerPanel } from './AnswerPanel';
import { CodeEditorPanel } from './CodeEditorPanel';

import { Header } from './Header';
import { Footer } from './Footer';
import SubmissionScreen from '../pages/SubmissionScreen';

const DEFAULT_SECTION_SECONDS = 15 * 60; // 15 mins
const CODING_SECTION_SECONDS = 40 * 60; // 40 mins

export function AssessmentCard() {
  const [currentSectionIndex, setCurrentSectionIndex] = useState(0);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string | string[]>>({});
  const [revisitFlags, setRevisitFlags] = useState<Set<number>>(new Set());
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [lastSaved, setLastSaved] = useState(0);
  const [sectionTimes, setSectionTimes] = useState<number[]>(() =>
    sections.map((section) =>
      section.questions.some((q) => q.type === 'coding')
        ? CODING_SECTION_SECONDS
        : DEFAULT_SECTION_SECONDS
    )
  );
  const [isBigScreen, setIsBigScreen] = useState(false);

  // Only toggle big screen when the user explicitly clicks the big-screen / close controls.
  const handleToggleBigScreen = useCallback(async () => {
    if (!isBigScreen) {
      setIsBigScreen(true);
      if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
        try {
          await document.documentElement.requestFullscreen();
        } catch {
          // Fullscreen API unavailable or blocked; keep expanded big-screen layout
        }
      }
    } else {
      setIsBigScreen(false);
      if (document.fullscreenElement && document.exitFullscreen) {
        try {
          await document.exitFullscreen();
        } catch {
          // Ignore exitFullscreen errors
        }
      }
    }
  }, [isBigScreen]);

  const handleCloseAfterSubmit = useCallback(async () => {
    setIsBigScreen(false);
    if (document.fullscreenElement && document.exitFullscreen) {
      try {
        await document.exitFullscreen();
      } catch {
        // Ignore exitFullscreen errors
      }
    }
  }, []);

  const currentSection = sections[currentSectionIndex];
  const questions = currentSection.questions;
  const question = questions[currentQuestion];
  const selectedOptions = (answers[question.id] as string[]) || [];
  const codeValue = (answers[question.id] as string) || '';
  const isFlagged = revisitFlags.has(question.id);

  // Section timer
  useEffect(() => {
    if (isSubmitted) return;
    const interval = setInterval(() => {
      setSectionTimes((prev) => {
        const next = [...prev];
        if (next[currentSectionIndex] > 0) {
          next[currentSectionIndex] -= 1;
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [currentSectionIndex, isSubmitted]);

  const formatTime = (totalSeconds: number) => {
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const formattedTime = formatTime(sectionTimes[currentSectionIndex]);

  // Auto-save counter
  useEffect(() => {
    const interval = setInterval(() => {
      setLastSaved((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleQuestionChange = useCallback((index: number) => {
    setCurrentQuestion(index);
    setLastSaved(0);
  }, []);

  const handleSelect = useCallback((optionId: string) => {
    setLastSaved(0);
    setAnswers((prev) => {
      const current = (prev[question.id] as string[]) || [];
      if (question.type === 'single') {
        // Single select: replace with the selected option
        return { ...prev, [question.id]: [optionId] };
      } else {
        // Multi select: toggle
        if (current.includes(optionId)) {
          return { ...prev, [question.id]: current.filter((id) => id !== optionId) };
        } else {
          return { ...prev, [question.id]: [...current, optionId] };
        }
      }
    });
  }, [question.id, question.type]);

  const handleCodeChange = useCallback((newCode: string) => {
    setLastSaved(0);
    setAnswers((prev) => ({ ...prev, [question.id]: newCode }));
  }, [question.id]);

  const handleClear = useCallback(() => {
    setLastSaved(0);
    setAnswers((prev) => ({ ...prev, [question.id]: question.type === 'coding' ? '' : [] }));
  }, [question.id, question.type]);

  const handleToggleFlag = useCallback(() => {
    setRevisitFlags((prev) => {
      const next = new Set(prev);
      if (next.has(question.id)) {
        next.delete(question.id);
      } else {
        next.add(question.id);
      }
      return next;
    });
  }, [question.id]);

  const attemptedCount = questions.filter(
    (q) => {
      const ans = answers[q.id];
      if (typeof ans === 'string') return ans.trim().length > 0;
      return (ans?.length || 0) > 0;
    }
  ).length;

  const handleSubmit = useCallback(() => {
    // In a real application, we would make an API call here
    setIsSubmitted(true);
  }, []);

  if (isSubmitted) {
    return <SubmissionScreen onClose={handleCloseAfterSubmit} />;
  }

  const showBigScreenCodingAttemptHeader = isBigScreen && question.type === 'coding';

  return (
    <div className={`${isBigScreen ? 'h-screen overflow-hidden bg-white' : 'min-h-screen bg-[#EEF0F4]'} flex flex-col`}>
      <Header
        formattedTime={formattedTime}
        lastSaved={lastSaved}
        onSubmit={handleSubmit}
        isBigScreen={isBigScreen}
        onToggleBigScreen={handleToggleBigScreen}
      />

      {/* Main content area */}
      <main
        className={`flex-1 pt-[64px] pb-[40px] flex ${
          isBigScreen ? 'px-0 min-h-0' : 'px-4 justify-center'
        }`}
      >
        <div
          className={
            isBigScreen
              ? 'w-full bg-white flex flex-col flex-1 min-h-0'
              : 'w-full max-w-[1150px] bg-white border border-[#D8DDE4] shadow-sm mt-4 flex flex-col'
          }
        >
          {/* Question Navigation */}
          <QuestionNav
            sections={sections}
            currentSectionIndex={currentSectionIndex}
            onSectionChange={(index) => {
              setCurrentSectionIndex(index);
              handleQuestionChange(0);
            }}
            totalQuestions={questions.length}
            currentQuestion={currentQuestion}
            attemptedCount={attemptedCount}
            isBigScreen={isBigScreen}
            hideAttempted={showBigScreenCodingAttemptHeader}
            onQuestionChange={handleQuestionChange}
          />

          {/* Split panels */}
          <div className={`flex ${isBigScreen ? 'flex-1 min-h-0' : 'min-h-[calc(100vh-180px)]'}`}>
            {/* Left: Question */}
            <div
              className={`${
                question.type === 'coding'
                  ? isBigScreen
                    ? 'w-[46%]'
                    : 'w-[40%]'
                  : 'w-[55%]'
              } flex flex-col min-h-0 transition-all duration-300`}
            >
              <QuestionPanel
                question={question}
                questionNumber={currentQuestion + 1}
                isFlagged={isFlagged}
                onToggleFlag={handleToggleFlag}
              />
            </div>

            {/* Right: Answer / Code Editor */}
            <div
              className={`${
                question.type === 'coding'
                  ? isBigScreen
                    ? 'w-[54%] bg-[#F8F9FA] px-3 pb-2.5 pt-1'
                    : 'w-[60%]'
                  : 'w-[45%]'
              } flex flex-col min-h-0 transition-all duration-300`}
            >
              {showBigScreenCodingAttemptHeader && (
                <div className="text-[12px] text-[#6B7280] text-center pb-1.5 flex-shrink-0">
                  Attempted: {attemptedCount}/{questions.length}
                </div>
              )}
              {question.type === 'coding' ? (
                <CodeEditorPanel 
                  question={question}
                  code={codeValue}
                  onCodeChange={handleCodeChange}
                  isBigScreen={isBigScreen}
                />
              ) : (
                <AnswerPanel
                  question={question}
                  selectedOptions={selectedOptions}
                  onSelect={handleSelect}
                  onClear={handleClear}
                />
              )}
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
