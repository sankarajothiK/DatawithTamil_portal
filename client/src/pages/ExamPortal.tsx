import React, { useEffect, useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { Clock, ShieldAlert, CheckCircle, ChevronLeft, ChevronRight, Bookmark, Trash2, Send } from 'lucide-react';
import { useAuth, API_BASE } from '../context/AuthContext';

interface ExamPortalProps {
  examId: string;
  setPage: (page: string) => void;
  setResult: (result: any) => void;
}

export const ExamPortal: React.FC<ExamPortalProps> = ({ examId, setPage, setResult }) => {
  const { user } = useAuth();
  const [exam, setExam] = useState<any>(null);
  const [questions, setQuestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Exam States
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<{ [qId: string]: string }>({});
  const [markedForReview, setMarkedForReview] = useState<{ [qId: string]: boolean }>({});
  const [timeLeft, setTimeLeft] = useState(0); // in seconds
  const [initialTime, setInitialTime] = useState(0);

  // Security & View States
  const [violated, setViolated] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const portalRef = useRef<HTMLDivElement>(null);
  
  const examActiveRef = useRef(false);
  const answersRef = useRef(answers);
  const timeUsedRef = useRef(0);

  // Sync refs to avoid stale closures in event listeners
  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  // Fetch Exam Data
  useEffect(() => {
    const fetchExam = async () => {
      try {
        const res = await fetch(`${API_BASE}/exams/${examId}/start`, {
          headers: { 'Authorization': `Bearer ${user?.token}` }
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.message || 'Failed to start exam');
          setLoading(false);
          return;
        }

        setExam(data);
        setQuestions(data.questions || []);
        const totalSecs = data.duration * 60;
        setTimeLeft(totalSecs);
        setInitialTime(totalSecs);
        setLoading(false);
        
        // Enter fullscreen right after loading completes
        requestFullscreenMode();
        
        // Mark exam as active and start tracking time
        examActiveRef.current = true;
      } catch (err) {
        console.error(err);
        setError('Error establishing exam connection.');
        setLoading(false);
      }
    };

    fetchExam();

    return () => {
      // Clean up fullscreen on unmount
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
    };
  }, [examId, user]);

  // Full Screen Request Function
  const requestFullscreenMode = () => {
    const docEl = document.documentElement;
    if (docEl.requestFullscreen) {
      docEl.requestFullscreen().catch(err => {
        console.error("Fullscreen request failed", err);
      });
    }
  };

  // Security Monitoring Effects
  useEffect(() => {
    if (loading || error || violated || !examActiveRef.current) return;

    // Timeout delay before initializing security to let fullscreen state settle
    const settleTimer = setTimeout(() => {
      const handleFullscreenChange = () => {
        if (!document.fullscreenElement && examActiveRef.current) {
          triggerSecurityViolation('fullscreen');
        }
      };

      const handleVisibilityChange = () => {
        if (document.hidden && examActiveRef.current) {
          triggerSecurityViolation('tab-switch');
        }
      };

      const handleWindowBlur = () => {
        // Blur can sometimes trigger on click variations, so verify window is blurred and not in fullscreen
        if (examActiveRef.current) {
          triggerSecurityViolation('window-blur');
        }
      };

      const preventShortcuts = (e: KeyboardEvent) => {
        // Prevent Escape key to exit fullscreen, function keys, Alt key combinations
        if (e.key === 'Escape') {
          e.preventDefault();
          triggerSecurityViolation('escape');
        }
        if (e.key === 'F11' || (e.altKey && e.key === 'Tab') || e.metaKey) {
          e.preventDefault();
        }
      };

      document.addEventListener('fullscreenchange', handleFullscreenChange);
      document.addEventListener('visibilitychange', handleVisibilityChange);
      window.addEventListener('blur', handleWindowBlur);
      window.addEventListener('keydown', preventShortcuts, true);

      // Save listener removers
      (window as any)._cleanupSecurity = () => {
        document.removeEventListener('fullscreenchange', handleFullscreenChange);
        document.removeEventListener('visibilitychange', handleVisibilityChange);
        window.removeEventListener('blur', handleWindowBlur);
        window.removeEventListener('keydown', preventShortcuts, true);
      };
    }, 800);

    return () => {
      clearTimeout(settleTimer);
      if ((window as any)._cleanupSecurity) {
        (window as any)._cleanupSecurity();
      }
    };
  }, [loading, error, violated]);

  // Timer Effect
  useEffect(() => {
    if (loading || error || violated || timeLeft <= 0 || !examActiveRef.current) return;

    const timer = setInterval(() => {
      timeUsedRef.current++;
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          handleAutoSubmit('time-up');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [loading, error, violated, timeLeft]);

  // Trigger violation and submit current answers immediately
  const triggerSecurityViolation = async (reason: string) => {
    if (violated || isSubmitting) return;
    
    console.warn(`SECURITY VIOLATION DETECTED: ${reason}`);
    examActiveRef.current = false;
    setViolated(true);
    
    // Clean up security listeners
    if ((window as any)._cleanupSecurity) {
      (window as any)._cleanupSecurity();
    }

    // Auto submit in the background
    await performSubmit(true);
  };

  const handleAutoSubmit = async (reason: string) => {
    examActiveRef.current = false;
    if ((window as any)._cleanupSecurity) {
      (window as any)._cleanupSecurity();
    }
    await performSubmit(false);
  };

  const handleManualSubmit = async () => {
    if (window.confirm('Are you sure you want to submit your exam now?')) {
      examActiveRef.current = false;
      if ((window as any)._cleanupSecurity) {
        (window as any)._cleanupSecurity();
      }
      await performSubmit(false);
    }
  };

  const performSubmit = async (isViolation: boolean = false) => {
    setIsSubmitting(true);
    
    try {
      const timeTaken = timeUsedRef.current;
      const response = await fetch(`${API_BASE}/results/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user?.token}`
        },
        body: JSON.stringify({
          examId,
          answers: answersRef.current,
          timeTaken
        })
      });

      const data = await response.json();
      
      if (response.ok) {
        setResult(data);
        if (!isViolation) {
          // Exit fullscreen if manual or timer submit
          if (document.fullscreenElement) {
            document.exitFullscreen().catch(() => {});
          }
          setPage('result');
        }
      } else {
        console.error("Submission failed", data.message);
        if (!isViolation) {
          setError(data.message || 'Error submitting exam answers.');
        }
      }
    } catch (err) {
      console.error("Error submitting:", err);
      if (!isViolation) {
        setError('Network error occurred during submission.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectAnswer = (option: string) => {
    const qId = questions[currentIdx].id;
    setAnswers(prev => ({
      ...prev,
      [qId]: option
    }));
  };

  const toggleMarkedForReview = () => {
    const qId = questions[currentIdx].id;
    setMarkedForReview(prev => ({
      ...prev,
      [qId]: !prev[qId]
    }));
  };

  const clearAnswer = () => {
    const qId = questions[currentIdx].id;
    setAnswers(prev => {
      const updated = { ...prev };
      delete updated[qId];
      return updated;
    });
  };

  const formatTime = (secs: number) => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    return `${h > 0 ? h + ':' : ''}${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center text-white">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-500 border-t-transparent mb-4" />
        <p className="font-semibold text-lg">Initializing Secure Portal...</p>
        <p className="text-sm text-slate-500 mt-2">Setting up full-screen parameters.</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center text-white p-6">
        <div className="bg-red-500/10 border border-red-500/30 p-8 rounded-3xl max-w-md text-center space-y-4">
          <ShieldAlert className="h-14 w-14 text-red-500 mx-auto" />
          <h3 className="text-xl font-bold text-red-400">Exam Initialization Error</h3>
          <p className="text-slate-400 text-sm">{error}</p>
          <button
            onClick={() => setPage('dashboard')}
            className="w-full py-3 bg-red-600 hover:bg-red-700 font-bold rounded-xl transition-colors text-sm"
          >
            Return to Dashboard
          </button>
        </div>
      </div>
    );
  }

  if (violated) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6 text-white select-none">
        <div className="w-full max-w-md bg-red-950/20 border border-red-900/50 p-8 rounded-3xl text-center space-y-6 shadow-2xl">
          <div className="h-16 w-16 bg-red-900/30 rounded-full flex items-center justify-center mx-auto text-red-500 animate-pulse">
            <ShieldAlert className="h-10 w-10" />
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-extrabold text-red-500">Exam Terminated</h2>
            <p className="text-slate-300 font-semibold text-sm">Full Screen Mode Violation Detected</p>
          </div>
          <p className="text-slate-400 text-xs leading-relaxed">
            Your exam was aborted because you exited full screen, pressed ESC, changed browser tabs, or focused another window. Your answers up to this point have been automatically submitted.
          </p>
          <div className="pt-2">
            <button
              onClick={() => {
                // Return to dashboard
                setPage('dashboard');
              }}
              className="w-full py-3.5 bg-red-700 hover:bg-red-800 text-white font-bold rounded-xl transition-all shadow-lg shadow-red-900/20 text-sm"
            >
              Go to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  const currentQuestion = questions[currentIdx];
  const qId = currentQuestion?.id;
  const selectedAnswer = answers[qId] || '';
  const isMarked = markedForReview[qId] || false;

  // Calculate Progress
  const progressPercent = Math.round((Object.keys(answers).length / questions.length) * 100) || 0;

  return (
    <div ref={portalRef} className="min-h-screen bg-slate-900 flex flex-col text-slate-100 font-sans select-none">
      {/* Top Bar */}
      <header className="h-16 bg-slate-950 border-b border-slate-800 px-6 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <span className="font-extrabold text-base tracking-tight text-blue-500 truncate max-w-[200px] sm:max-w-sm">
            {exam?.title}
          </span>
          <span className="text-[10px] bg-slate-800 text-slate-400 px-2 py-0.5 rounded-md font-bold hidden sm:inline-block">
            ATTEMPT {exam?.attemptNumber}
          </span>
        </div>

        {/* Progress Bar */}
        <div className="hidden md:flex items-center space-x-4 w-96">
          <span className="text-xs text-slate-400 font-medium">Progress</span>
          <div className="flex-1 bg-slate-800 h-2 rounded-full overflow-hidden">
            <div className="bg-blue-600 h-full rounded-full transition-all duration-300" style={{ width: `${progressPercent}%` }} />
          </div>
          <span className="text-xs font-bold text-slate-300 w-12 text-right">{progressPercent}%</span>
        </div>

        <div className="flex items-center space-x-4">
          {/* Timer */}
          <div className="flex items-center space-x-2 bg-slate-900 border border-slate-800 px-4 py-2 rounded-xl text-amber-500 font-bold text-sm">
            <Clock className="h-4 w-4" />
            <span>{formatTime(timeLeft)}</span>
          </div>

          <button
            onClick={handleManualSubmit}
            disabled={isSubmitting}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl flex items-center space-x-1.5 text-sm font-bold shadow-lg shadow-emerald-900/10 transition-colors"
          >
            <Send className="h-4 w-4" />
            <span className="hidden sm:inline">Submit</span>
          </button>
        </div>
      </header>

      {/* Main Panel */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
        {/* Left Side: Question Navigation */}
        <aside className="w-full md:w-80 bg-slate-950/50 border-r border-slate-800 p-6 flex flex-col overflow-y-auto no-scrollbar md:h-[calc(100vh-4rem)]">
          <div className="mb-6">
            <h3 className="font-bold text-sm text-slate-400 uppercase tracking-wider mb-2">Question Board</h3>
            <p className="text-xs text-slate-500">Click any box to jump directly to that question.</p>
          </div>

          {/* Grid */}
          <div className="grid grid-cols-5 gap-3">
            {questions.map((q, idx) => {
              const qNumId = q.id;
              const answered = !!answers[qNumId];
              const flagged = !!markedForReview[qNumId];
              const isCurrent = currentIdx === idx;

              let boxClass = 'bg-slate-900 text-slate-400 border-slate-800 hover:border-slate-600';
              if (answered && !flagged) boxClass = 'bg-blue-900/30 text-blue-400 border-blue-800/80 hover:bg-blue-900/40';
              if (flagged) boxClass = 'bg-amber-900/30 text-amber-400 border-amber-800/80 hover:bg-amber-900/40';
              if (isCurrent) boxClass += ' ring-2 ring-blue-500 ring-offset-2 ring-offset-slate-900';

              return (
                <button
                  key={qNumId}
                  onClick={() => setCurrentIdx(idx)}
                  className={`aspect-square rounded-xl border flex items-center justify-center font-bold text-sm transition-all ${boxClass}`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          {/* Guide Legends */}
          <div className="mt-8 border-t border-slate-800 pt-6 space-y-3">
            <div className="flex items-center space-x-3 text-xs text-slate-400">
              <div className="h-4 w-4 bg-slate-900 border border-slate-800 rounded-md" />
              <span>Unvisited</span>
            </div>
            <div className="flex items-center space-x-3 text-xs text-slate-400">
              <div className="h-4 w-4 bg-blue-900/30 border border-blue-800/80 rounded-md" />
              <span>Answered</span>
            </div>
            <div className="flex items-center space-x-3 text-xs text-slate-400">
              <div className="h-4 w-4 bg-amber-900/30 border border-amber-800/80 rounded-md" />
              <span>Marked for Review</span>
            </div>
          </div>
        </aside>

        {/* Right Side: Question Detail */}
        <main className="flex-1 p-6 md:p-10 flex flex-col justify-between overflow-y-auto no-scrollbar md:h-[calc(100vh-4rem)]">
          {/* Question Text */}
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-blue-500 uppercase tracking-widest">
                Question {currentIdx + 1} of {questions.length}
              </span>
              <span className="text-xs bg-slate-800 text-slate-400 px-3 py-1 rounded-full border border-slate-700">
                {currentQuestion?.marks} Marks
              </span>
            </div>

            <h2 className="text-xl md:text-2xl font-semibold leading-relaxed text-slate-100">
              {currentQuestion?.questionText}
            </h2>

            {/* Options */}
            <div className="space-y-4 pt-4">
              {['A', 'B', 'C', 'D'].map((letter) => {
                const optText = currentQuestion?.[`option${letter}`];
                const isSelected = selectedAnswer === letter;

                return (
                  <label
                    key={letter}
                    onClick={() => selectAnswer(letter)}
                    className={`w-full p-4 md:p-5 rounded-2xl border flex items-center space-x-4 cursor-pointer transition-all duration-300 ${
                      isSelected
                        ? 'bg-blue-600/10 border-blue-500 text-white shadow-lg shadow-blue-500/5'
                        : 'bg-slate-950/30 border-slate-800 hover:border-slate-700 text-slate-300'
                    }`}
                  >
                    <div className={`h-6 w-6 rounded-full border-2 flex items-center justify-center font-bold text-xs ${
                      isSelected ? 'border-blue-500 bg-blue-500 text-white' : 'border-slate-600 text-slate-400'
                    }`}>
                      {letter}
                    </div>
                    <span className="text-base font-medium">{optText}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Action Row */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-800 pt-6 mt-10">
            <div className="flex space-x-3">
              <button
                onClick={toggleMarkedForReview}
                className={`flex items-center space-x-1.5 px-4 py-3 rounded-xl border font-bold text-sm transition-all ${
                  isMarked
                    ? 'bg-amber-600/10 border-amber-500 text-amber-400'
                    : 'bg-slate-950/30 border-slate-800 hover:border-slate-700 text-slate-400'
                }`}
              >
                <Bookmark className="h-4 w-4" />
                <span>{isMarked ? 'Flagged' : 'Flag for Review'}</span>
              </button>

              <button
                onClick={clearAnswer}
                disabled={!selectedAnswer}
                className="flex items-center space-x-1.5 px-4 py-3 rounded-xl bg-slate-950/30 border border-slate-800 text-slate-400 hover:text-red-400 hover:border-red-900/30 disabled:opacity-50 disabled:cursor-not-allowed font-bold text-sm transition-all"
              >
                <Trash2 className="h-4 w-4" />
                <span className="hidden sm:inline">Clear Answer</span>
              </button>
            </div>

            <div className="flex space-x-3">
              <button
                onClick={() => setCurrentIdx(prev => Math.max(0, prev - 1))}
                disabled={currentIdx === 0}
                className="btn-secondary bg-slate-950/30 hover:bg-slate-900/60 border-slate-800 text-slate-300 disabled:opacity-30 disabled:cursor-not-allowed px-5 py-3 text-sm flex items-center space-x-1"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Prev</span>
              </button>

              <button
                onClick={() => setCurrentIdx(prev => Math.min(questions.length - 1, prev + 1))}
                disabled={currentIdx === questions.length - 1}
                className="btn-secondary bg-slate-950/30 hover:bg-slate-900/60 border-slate-800 text-slate-300 disabled:opacity-30 disabled:cursor-not-allowed px-5 py-3 text-sm flex items-center space-x-1"
              >
                <span>Next</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};
