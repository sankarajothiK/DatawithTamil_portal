import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Award, BookOpen, Calendar, Clock, HelpCircle, CheckCircle, Lock, AlertCircle, LogOut } from 'lucide-react';
import { useAuth, API_BASE } from '../context/AuthContext';

interface LearnerDashboardProps {
  setPage: (page: string) => void;
  setSelectedExamId: (id: string) => void;
}

export const LearnerDashboard: React.FC<LearnerDashboardProps> = ({ setPage, setSelectedExamId }) => {
  const { user, logout } = useAuth();
  const [stats, setStats] = useState<any>(null);
  const [exams, setExams] = useState<any[]>([]);
  const [userResults, setUserResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Rules Modal State
  const [showRulesModal, setShowRulesModal] = useState(false);
  const [modalExam, setModalExam] = useState<any>(null);
  const [agreedToRules, setAgreedToRules] = useState(false);

  // Leaderboard Modal State
  const [showLeaderboardModal, setShowLeaderboardModal] = useState(false);
  const [leaderboardExam, setLeaderboardExam] = useState<any>(null);
  const [leaderboardData, setLeaderboardData] = useState<any[]>([]);
  const [loadingLeaderboard, setLoadingLeaderboard] = useState(false);

  useEffect(() => {
    if (!user) return;

    const fetchData = async () => {
      try {
        const headers = { 'Authorization': `Bearer ${user.token}` };

        // Fetch Dashboard Stats
        const statsRes = await fetch(`${API_BASE}/results/dashboard`, { headers });
        const statsData = await statsRes.json();

        // Fetch Exams
        const examsRes = await fetch(`${API_BASE}/exams`, { headers });
        const examsData = await examsRes.json();

        // Fetch User Results
        const resultsRes = await fetch(`${API_BASE}/results/my`, { headers });
        const resultsData = await resultsRes.json();

        setStats(statsData);
        setExams(examsData);
        setUserResults(resultsData);
      } catch (err) {
        console.error(err);
        setError('Failed to load dashboard data. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user]);

  const handleStartExamClick = (exam: any) => {
    setModalExam(exam);
    setAgreedToRules(false);
    setShowRulesModal(true);
  };

  const handleConfirmStartExam = () => {
    if (!agreedToRules || !modalExam) return;
    setShowRulesModal(false);
    setSelectedExamId(modalExam._id);
    setPage('exam');
  };

  const handleViewLeaderboard = async (exam: any) => {
    setLeaderboardExam(exam);
    setLeaderboardData([]);
    setLoadingLeaderboard(true);
    setShowLeaderboardModal(true);

    try {
      const res = await fetch(`${API_BASE}/results/leaderboard/${exam._id}`, {
        headers: { 'Authorization': `Bearer ${user?.token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setLeaderboardData(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingLeaderboard(false);
    }
  };

  const getExamAttemptStatus = (examId: string) => {
    const examResults = userResults.filter(r => r.examId === examId);
    
    if (examResults.length === 0) {
      return { status: 'available', text: 'Attempt 1 Available', badgeColor: 'bg-emerald-100 text-emerald-800' };
    }

    if (examResults.length === 1) {
      const attempt = examResults[0];
      const attemptTime = new Date(attempt.date).getTime();
      const cooldownMs = 24 * 60 * 60 * 1000;
      const now = new Date().getTime();
      const remainingMs = attemptTime + cooldownMs - now;

      if (remainingMs > 0) {
        const hours = Math.ceil(remainingMs / (1000 * 60 * 60));
        return { 
          status: 'cooldown', 
          text: `Attempt 2: Cooldown (${hours}h left)`, 
          badgeColor: 'bg-amber-100 text-amber-800',
          remainingHours: hours,
          score: attempt.percentage
        };
      } else {
        return { 
          status: 'available-second', 
          text: 'Attempt 2 Available', 
          badgeColor: 'bg-blue-100 text-blue-800',
          score: attempt.percentage
        };
      }
    }

    // Sort attempts by score or date
    const bestPercentage = Math.max(...examResults.map(r => r.percentage));
    return { 
      status: 'completed', 
      text: `Attempts Finished (Best: ${bestPercentage}%)`, 
      badgeColor: 'bg-slate-200 text-slate-700',
      score: bestPercentage
    };
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="w-full max-w-7xl space-y-8 animate-pulse">
          <div className="h-8 bg-slate-200 w-1/4 rounded-md" />
          <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
            {[1, 2, 3, 4, 5].map(i => <div key={i} className="h-28 bg-slate-200 rounded-2xl" />)}
          </div>
          <div className="h-6 bg-slate-200 w-1/6 rounded-md" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map(i => <div key={i} className="h-56 bg-slate-200 rounded-3xl" />)}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      {/* Navbar */}
      <header className="sticky top-0 z-40 w-full premium-nav">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3 cursor-pointer animate-fade-in" onClick={() => setPage('dashboard')}>
            <img src="/logo.png" alt="Logo" className="h-10 w-10 object-contain rounded-full shadow" />
            <span className="font-extrabold text-xl text-gradient">
              Data with Tamil
            </span>
          </div>

          <div className="flex items-center space-x-4">
            <span className="text-slate-600 text-sm hidden sm:inline-block font-medium bg-slate-100 px-3 py-1.5 rounded-full">
              🧑‍🎓 {user?.name}
            </span>
            <button
              onClick={() => { logout(); setPage('landing'); }}
              className="inline-flex items-center space-x-2 text-red-600 hover:bg-red-50 px-4 py-2 rounded-xl transition-colors font-semibold text-sm"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 mt-10 space-y-10">
        {/* Welcome */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900">Hello, {user?.name}!</h1>
            <p className="text-slate-500 mt-1">Check your status and available tests for the Data Journey</p>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
          <div className="glass-effect p-6 rounded-2xl border border-slate-100 flex flex-col justify-between shadow-sm hover:shadow-md transition-shadow">
            <span className="text-slate-400 font-bold text-xs uppercase tracking-wider">Total Exams</span>
            <span className="text-3xl font-extrabold text-blue-900 mt-2">{stats?.totalExams || 0}</span>
          </div>

          <div className="glass-effect p-6 rounded-2xl border border-slate-100 flex flex-col justify-between shadow-sm hover:shadow-md transition-shadow">
            <span className="text-slate-400 font-bold text-xs uppercase tracking-wider">Completed Exams</span>
            <span className="text-3xl font-extrabold text-emerald-700 mt-2">{stats?.completedExams || 0}</span>
          </div>

          <div className="glass-effect p-6 rounded-2xl border border-slate-100 flex flex-col justify-between shadow-sm hover:shadow-md transition-shadow">
            <span className="text-slate-400 font-bold text-xs uppercase tracking-wider">Available Exams</span>
            <span className="text-3xl font-extrabold text-indigo-700 mt-2">{stats?.availableExams || 0}</span>
          </div>

          <div className="glass-effect p-6 rounded-2xl border border-slate-100 flex flex-col justify-between shadow-sm hover:shadow-md transition-shadow">
            <span className="text-slate-400 font-bold text-xs uppercase tracking-wider">Best Score</span>
            <span className="text-3xl font-extrabold text-indigo-900 mt-2">{stats?.bestScore || 0}%</span>
          </div>

          <div className="glass-effect p-6 rounded-2xl border border-slate-100 flex flex-col justify-between shadow-sm hover:shadow-md transition-shadow sm:col-span-2 lg:col-span-1">
            <span className="text-slate-400 font-bold text-xs uppercase tracking-wider">Latest Result</span>
            {stats?.latestResult ? (
              <div className="mt-2 text-slate-800">
                <div className="font-semibold truncate text-sm">{stats.latestResult.examTitle}</div>
                <div className="flex items-center space-x-1.5 mt-0.5 text-xs text-slate-500">
                  <span className="font-extrabold text-indigo-600">{stats.latestResult.percentage}%</span>
                  <span>•</span>
                  <span className={stats.latestResult.passed ? 'text-emerald-600 font-medium' : 'text-red-500 font-medium'}>
                    {stats.latestResult.passed ? 'Pass' : 'Fail'}
                  </span>
                </div>
              </div>
            ) : (
              <span className="text-sm text-slate-400 mt-2 italic">No exams taken</span>
            )}
          </div>
        </div>

        {/* Exams List */}
        <div>
          <h2 className="text-2xl font-bold text-slate-800 mb-6">Available Exams</h2>
          {exams.length === 0 ? (
            <div className="glass-effect p-12 text-center rounded-3xl border border-slate-200/50">
              <BookOpen className="h-12 w-12 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-500 font-semibold">No active exams found</p>
              <p className="text-sm text-slate-400 mt-1">Please ask the administrator to create exams.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {exams.map((exam) => {
                const attemptInfo = getExamAttemptStatus(exam._id);
                const difficultyColors: any = {
                  easy: 'bg-emerald-50 text-emerald-700 border-emerald-100',
                  medium: 'bg-amber-50 text-amber-700 border-amber-100',
                  hard: 'bg-red-50 text-red-700 border-red-100'
                };

                return (
                  <motion.div
                    key={exam._id}
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="glass-effect p-6 rounded-3xl border border-slate-200/50 flex flex-col justify-between relative shadow-sm hover:shadow-xl hover:border-blue-200 transition-all duration-300 group"
                  >
                    <div>
                      {/* Difficulty & Status Badge */}
                      <div className="flex justify-between items-start mb-4">
                        <span className={`text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border ${difficultyColors[exam.difficulty || 'medium']}`}>
                          {exam.difficulty}
                        </span>
                        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${attemptInfo.badgeColor}`}>
                          {attemptInfo.text}
                        </span>
                      </div>

                      {/* Info */}
                      <h3 className="text-xl font-bold text-slate-900 group-hover:text-blue-700 transition-colors mb-2">
                        {exam.title}
                      </h3>
                      <p className="text-slate-500 text-sm line-clamp-3 mb-6">
                        {exam.description}
                      </p>
                    </div>

                    <div>
                      {/* Metas */}
                      <div className="grid grid-cols-3 gap-4 border-t border-slate-100 pt-4 mb-6">
                        <div className="flex flex-col items-center justify-center p-2 bg-slate-50 rounded-xl">
                          <Clock className="h-4 w-4 text-slate-400 mb-1" />
                          <span className="text-[10px] text-slate-400 font-bold uppercase">Duration</span>
                          <span className="text-xs font-bold text-slate-800">{exam.duration}m</span>
                        </div>
                        <div className="flex flex-col items-center justify-center p-2 bg-slate-50 rounded-xl">
                          <HelpCircle className="h-4 w-4 text-slate-400 mb-1" />
                          <span className="text-[10px] text-slate-400 font-bold uppercase">Questions</span>
                          <span className="text-xs font-bold text-slate-800">{exam.questionCount}</span>
                        </div>
                        <div className="flex flex-col items-center justify-center p-2 bg-slate-50 rounded-xl">
                          <CheckCircle className="h-4 w-4 text-slate-400 mb-1" />
                          <span className="text-[10px] text-slate-400 font-bold uppercase">Passing</span>
                          <span className="text-xs font-bold text-slate-800">{exam.passingMarks}%</span>
                        </div>
                      </div>

                      {/* Action Button & Rankings Row */}
                      <div className="flex gap-3">
                        {attemptInfo.status === 'completed' ? (
                          <button
                            disabled
                            className="flex-1 py-3 bg-slate-100 text-slate-400 font-bold rounded-xl flex items-center justify-center space-x-2 cursor-not-allowed text-xs"
                          >
                            <Lock className="h-3.5 w-3.5" />
                            <span>Locked</span>
                          </button>
                        ) : attemptInfo.status === 'cooldown' ? (
                          <button
                            disabled
                            className="flex-1 py-3 bg-amber-50/50 text-amber-500 font-bold rounded-xl border border-amber-200/50 flex items-center justify-center space-x-1.5 cursor-not-allowed text-[11px]"
                          >
                            <Clock className="h-3.5 w-3.5" />
                            <span>Cooldown</span>
                          </button>
                        ) : (
                          <button
                            onClick={() => handleStartExamClick(exam)}
                            className="flex-[2] btn-primary text-xs py-3"
                          >
                            Start Exam
                          </button>
                        )}
                        <button
                          onClick={() => handleViewLeaderboard(exam)}
                          className="flex-1 py-3 bg-white hover:bg-slate-50 text-slate-700 font-bold rounded-xl border border-slate-200 flex items-center justify-center space-x-1.5 text-xs transition-all cursor-pointer"
                        >
                          <span>🏆</span>
                          <span>Rankings</span>
                        </button>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </main>

      {/* Rules & Instructions Modal */}
      {showRulesModal && modalExam && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl border border-slate-100 flex flex-col"
          >
            <div className="p-6 bg-gradient-to-r from-blue-900 to-indigo-950 text-white flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-xl">{modalExam.title}</h3>
                <p className="text-xs text-blue-200 mt-0.5">Please review the rules before beginning</p>
              </div>
              <button
                onClick={() => setShowRulesModal(false)}
                className="text-white/60 hover:text-white font-bold text-lg"
              >
                ✕
              </button>
            </div>

            <div className="p-6 overflow-y-auto max-h-[60vh] space-y-4 text-slate-700 text-sm">
              <div className="bg-blue-50 border border-blue-200/50 rounded-2xl p-4 flex items-start space-x-3 text-blue-800">
                <AlertCircle className="h-5 w-5 mt-0.5 flex-shrink-0" />
                <div>
                  <span className="font-bold block">Mandatory Full Screen Enforcement</span>
                  <span className="text-xs leading-relaxed">
                    This portal operates under strict security criteria. Exiting fullscreen mode, changing browser tabs, minimizing the window, or pressing Escape will instantly terminate the exam.
                  </span>
                </div>
              </div>

              <div>
                <span className="font-bold text-slate-800 text-base block mb-3">Exam Instructions:</span>
                <ul className="space-y-2.5 list-disc list-inside">
                  <li><strong>Full Screen Mode</strong> is initialized automatically upon starting.</li>
                  <li><strong>Remaining Time</strong> is displayed in the top bar. Submit before it reaches zero.</li>
                  <li>You have a maximum of <strong>2 attempts</strong> for this test.</li>
                  <li>If this is your first attempt, the second attempt is locked for <strong>exactly 24 hours</strong>.</li>
                  <li>There is <strong>no negative marking</strong>. Ensure you answer every question.</li>
                  <li>You can flag questions for review and navigate freely.</li>
                </ul>
              </div>

              <div className="pt-2">
                <label className="flex items-start space-x-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={agreedToRules}
                    onChange={(e) => setAgreedToRules(e.target.checked)}
                    className="mt-1 h-4 w-4 text-blue-600 focus:ring-blue-500 rounded border-slate-300"
                  />
                  <span className="text-slate-600 font-medium">
                    I understand that violating fullscreen mode will lead to immediate exam termination and auto-submission of answers.
                  </span>
                </label>
              </div>
            </div>

            <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-end space-x-3">
              <button
                onClick={() => setShowRulesModal(false)}
                className="btn-secondary py-2 text-sm"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmStartExam}
                disabled={!agreedToRules}
                className="btn-primary py-2 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Start Exam
              </button>
            </div>
          </motion.div>
        </div>
      )}
      {/* Leaderboard / Ranking Board Modal */}
      {showLeaderboardModal && leaderboardExam && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl border border-slate-100 flex flex-col"
          >
            {/* Header */}
            <div className="p-6 bg-gradient-to-r from-blue-900 to-indigo-950 text-white flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-xl">🏆 Ranking Board</h3>
                <p className="text-xs text-blue-200 mt-0.5">{leaderboardExam.title}</p>
              </div>
              <button
                onClick={() => setShowLeaderboardModal(false)}
                className="text-white/60 hover:text-white font-bold text-lg cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Content list */}
            <div className="p-6 overflow-y-auto max-h-[60vh] space-y-4">
              {loadingLeaderboard ? (
                <div className="py-12 flex flex-col items-center justify-center space-y-2">
                  <div className="animate-spin rounded-full h-8 w-8 border-4 border-blue-500 border-t-transparent" />
                  <span className="text-xs text-slate-400 font-semibold">Retrieving standings...</span>
                </div>
              ) : leaderboardData.length === 0 ? (
                <div className="py-12 text-center text-slate-400 italic text-sm">
                  No submissions recorded yet for this exam. Be the first to rank on this board!
                </div>
              ) : (
                <div className="space-y-2.5">
                  {leaderboardData.map((row) => {
                    const isTop3 = row.rank <= 3;
                    const medals: { [key: number]: string } = { 1: '🥇', 2: '🥈', 3: '🥉' };
                    const rankColor: { [key: number]: string } = {
                      1: 'bg-amber-50 border-amber-200 text-amber-950',
                      2: 'bg-slate-50 border-slate-200 text-slate-900',
                      3: 'bg-orange-50 border-orange-200 text-orange-950'
                    };

                    return (
                      <div
                        key={row.rank}
                        className={`flex items-center justify-between p-3.5 rounded-2xl border text-sm transition-all hover:translate-x-1 ${
                          isTop3 ? `${rankColor[row.rank]} font-bold` : 'bg-slate-50/50 border-slate-100 text-slate-700'
                        }`}
                      >
                        <div className="flex items-center space-x-3">
                          <span className="w-8 text-center text-lg">
                            {isTop3 ? medals[row.rank] : `#${row.rank}`}
                          </span>
                          <span className="font-semibold">{row.userName}</span>
                        </div>

                        <div className="flex items-center space-x-6">
                          <div className="text-right">
                            <span className="text-xs text-slate-400 block font-normal">Score</span>
                            <span className="font-bold text-indigo-700">{row.percentage}%</span>
                          </div>
                          <div className="text-right">
                            <span className="text-xs text-slate-400 block font-normal">Time</span>
                            <span className="text-xs text-slate-500">
                              {Math.floor(row.timeTaken / 60)}m {row.timeTaken % 60}s
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => setShowLeaderboardModal(false)}
                className="btn-secondary py-2 px-5 text-xs font-bold"
              >
                Close Rankings
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};
