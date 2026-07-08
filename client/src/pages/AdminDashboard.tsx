import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Users, BookOpen, BarChart2, Award, Settings, Plus, Edit, Trash2, Copy, FileText, 
  Search, Filter, Download, ArrowUp, ArrowDown, ChevronRight, Eye, Trash, 
  Play, CheckCircle, XCircle, RefreshCw, Upload, Sparkles, LogOut, ShieldAlert
} from 'lucide-react';
import { useAuth, API_BASE } from '../context/AuthContext';

interface AdminDashboardProps {
  setPage: (page: string) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ setPage }) => {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<'overview' | 'exams' | 'import' | 'learners' | 'results'>('overview');
  
  // Data States
  const [stats, setStats] = useState<any>(null);
  const [exams, setExams] = useState<any[]>([]);
  const [learners, setLearners] = useState<any[]>([]);
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Search/Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedExamFilter, setSelectedExamFilter] = useState('');

  // Exam Form States
  const [showExamModal, setShowExamModal] = useState(false);
  const [editingExam, setEditingExam] = useState<any>(null);
  const [examTitle, setExamTitle] = useState('');
  const [examDesc, setExamDesc] = useState('');
  const [examDuration, setExamDuration] = useState(30);
  const [examPassing, setExamPassing] = useState(70);
  const [examCategory, setExamCategory] = useState('');
  const [examDifficulty, setExamDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [examInstructions, setExamInstructions] = useState('');
  const [examQuestions, setExamQuestions] = useState<any[]>([]);

  // Question Form States (Inside Exam Form)
  const [showQuestionForm, setShowQuestionForm] = useState(false);
  const [editingQuestionIdx, setEditingQuestionIdx] = useState<number | null>(null);
  const [qText, setQText] = useState('');
  const [qOptA, setQOptA] = useState('');
  const [qOptB, setQOptB] = useState('');
  const [qOptC, setQOptC] = useState('');
  const [qOptD, setQOptD] = useState('');
  const [qAns, setQAns] = useState<'A' | 'B' | 'C' | 'D'>('A');
  const [qExplanation, setQExplanation] = useState('');

  // AI PDF Import States
  const [questionsFile, setQuestionsFile] = useState<File | null>(null);
  const [answersFile, setAnswersFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [importLogs, setImportLogs] = useState<string[]>([]);
  const [importedQuestions, setImportedQuestions] = useState<any[]>([]);

  const headers = { 'Authorization': `Bearer ${user?.token}` };

  const loadData = async () => {
    try {
      // Get Stats
      const statsRes = await fetch(`${API_BASE}/admin/dashboard`, { headers });
      const statsData = await statsRes.json();
      setStats(statsData);

      // Get Exams
      const examsRes = await fetch(`${API_BASE}/exams`, { headers });
      const examsData = await examsRes.json();
      setExams(examsData);

      // Get Learners
      const learnersRes = await fetch(`${API_BASE}/admin/learners`, { headers });
      const learnersData = await learnersRes.json();
      setLearners(learnersData);

      // Get Results
      const resultsRes = await fetch(`${API_BASE}/admin/results`, { headers });
      const resultsData = await resultsRes.json();
      setResults(resultsData);

      setLoading(false);
    } catch (e) {
      console.error(e);
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) loadData();
  }, [user]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  // --- Exam CRUD Actions ---
  const handleOpenCreateExam = () => {
    setEditingExam(null);
    setExamTitle('');
    setExamDesc('');
    setExamDuration(30);
    setExamPassing(70);
    setExamCategory('');
    setExamDifficulty('medium');
    setExamInstructions('1. Full Screen Mode is Mandatory.\n2. Do not exit Full Screen.\n3. The timer starts immediately.');
    setExamQuestions([]);
    setShowQuestionForm(false);
    setShowExamModal(true);
  };

  const handleOpenEditExam = (exam: any) => {
    setEditingExam(exam);
    setExamTitle(exam.title);
    setExamDesc(exam.description);
    setExamDuration(exam.duration);
    setExamPassing(exam.passingMarks);
    setExamCategory(exam.category);
    setExamDifficulty(exam.difficulty || 'medium');
    setExamInstructions(exam.instructions);
    setExamQuestions(exam.questions || []);
    setShowQuestionForm(false);
    setShowExamModal(true);
  };

  const handleSaveExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!examTitle || !examDesc || !examCategory) {
      alert('Please fill out all required exam details.');
      return;
    }

    const payload = {
      title: examTitle,
      description: examDesc,
      duration: examDuration,
      passingMarks: examPassing,
      category: examCategory,
      difficulty: examDifficulty,
      instructions: examInstructions,
      questions: examQuestions
    };

    try {
      let res;
      if (editingExam) {
        // Update
        res = await fetch(`${API_BASE}/exams/${editingExam._id}`, {
          method: 'PUT',
          headers: { ...headers, 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      } else {
        // Create
        res = await fetch(`${API_BASE}/exams`, {
          method: 'POST',
          headers: { ...headers, 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      }

      if (res.ok) {
        setShowExamModal(false);
        handleRefresh();
      } else {
        const err = await res.json();
        alert(err.message || 'Error saving exam.');
      }
    } catch (e) {
      console.error(e);
      alert('Network error occurred.');
    }
  };

  const handleDeleteExam = async (id: string) => {
    if (window.confirm('Are you sure you want to permanently delete this exam?')) {
      try {
        const res = await fetch(`${API_BASE}/exams/${id}`, { method: 'DELETE', headers });
        if (res.ok) handleRefresh();
      } catch (e) {
        console.error(e);
      }
    }
  };

  const handleDuplicateExam = async (id: string) => {
    try {
      const res = await fetch(`${API_BASE}/exams/${id}/duplicate`, { method: 'POST', headers });
      if (res.ok) handleRefresh();
    } catch (e) {
      console.error(e);
    }
  };

  const handleToggleArchiveExam = async (id: string) => {
    try {
      const res = await fetch(`${API_BASE}/exams/${id}/archive`, { method: 'PUT', headers });
      if (res.ok) handleRefresh();
    } catch (e) {
      console.error(e);
    }
  };

  // --- Question Form Actions (Inside Exam Creator) ---
  const handleOpenAddQuestion = () => {
    setEditingQuestionIdx(null);
    setQText('');
    setQOptA('');
    setQOptB('');
    setQOptC('');
    setQOptD('');
    setQAns('A');
    setQExplanation('');
    setShowQuestionForm(true);
  };

  const handleOpenEditQuestion = (idx: number) => {
    const q = examQuestions[idx];
    setEditingQuestionIdx(idx);
    setQText(q.questionText);
    setQOptA(q.optionA);
    setQOptB(q.optionB);
    setQOptC(q.optionC);
    setQOptD(q.optionD);
    setQAns(q.correctAnswer);
    setQExplanation(q.explanation || '');
    setShowQuestionForm(true);
  };

  const handleSaveQuestion = () => {
    if (!qText || !qOptA || !qOptB || !qOptC || !qOptD) {
      alert('Please fill out all question options.');
      return;
    }

    const questionObj = {
      questionText: qText,
      optionA: qOptA,
      optionB: qOptB,
      optionC: qOptC,
      optionD: qOptD,
      correctAnswer: qAns,
      marks: 1,
      explanation: qExplanation
    };

    if (editingQuestionIdx !== null) {
      // Edit in place
      const updated = [...examQuestions];
      updated[editingQuestionIdx] = questionObj;
      setExamQuestions(updated);
    } else {
      // Add new
      setExamQuestions([...examQuestions, questionObj]);
    }
    setShowQuestionForm(false);
  };

  const handleDeleteQuestion = (idx: number) => {
    const updated = examQuestions.filter((_, i) => i !== idx);
    setExamQuestions(updated);
  };

  const moveQuestion = (idx: number, direction: 'up' | 'down') => {
    if (direction === 'up' && idx === 0) return;
    if (direction === 'down' && idx === examQuestions.length - 1) return;

    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    const updated = [...examQuestions];
    const temp = updated[idx];
    updated[idx] = updated[targetIdx];
    updated[targetIdx] = temp;
    setExamQuestions(updated);
  };

  // --- AI PDF Bulk Import ---
  const handlePdfUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionsFile) {
      alert('Questions PDF is required.');
      return;
    }

    setImporting(true);
    setImportLogs(['Uploading documents...', 'Analyzing content blocks...']);

    const formData = new FormData();
    formData.append('questionsPdf', questionsFile);
    if (answersFile) {
      formData.append('answersPdf', answersFile);
    }

    try {
      setImportLogs(prev => [...prev, 'Running OCR & AI parsing service...']);
      const res = await fetch(`${API_BASE}/admin/exams/import`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${user?.token}` },
        body: formData
      });

      const data = await res.json();
      if (res.ok) {
        setImportLogs(prev => [...prev, 'Parsing complete! Structured questions extracted.']);
        setImportedQuestions(data.questions);
      } else {
        alert(data.message || 'Failed to extract questions.');
      }
    } catch (e) {
      console.error(e);
      alert('Error during file parsing.');
    } finally {
      setImporting(false);
    }
  };

  const handleSaveImportedExam = async () => {
    if (!examTitle || !examCategory || importedQuestions.length === 0) {
      alert('Please fill out Exam Title, Category, and ensure questions are imported.');
      return;
    }

    const payload = {
      title: examTitle,
      description: examDesc || 'Imported exam from PDF.',
      duration: examDuration,
      passingMarks: examPassing,
      category: examCategory,
      difficulty: examDifficulty,
      instructions: examInstructions || '1. Full Screen Mode is Mandatory.\n2. Do not exit Full Screen.',
      questions: importedQuestions
    };

    try {
      const res = await fetch(`${API_BASE}/exams`, {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        alert('Exam created successfully from imported questions!');
        setImportedQuestions([]);
        setQuestionsFile(null);
        setAnswersFile(null);
        setActiveTab('exams');
        handleRefresh();
      } else {
        const err = await res.json();
        alert(err.message || 'Failed to save exam.');
      }
    } catch (e) {
      console.error(e);
    }
  };

  // --- Learner Actions ---
  const handleDeleteLearner = async (id: string) => {
    if (window.confirm('Delete this learner account permanently? This deletes all associated exam records.')) {
      try {
        const res = await fetch(`${API_BASE}/admin/learners/${id}`, { method: 'DELETE', headers });
        if (res.ok) handleRefresh();
      } catch (e) {
        console.error(e);
      }
    }
  };

  // --- Export Results to CSV ---
  const exportResultsToCsv = () => {
    if (results.length === 0) return;
    
    const headersCsv = ['Learner Name', 'Exam Name', 'Attempt', 'Score (%)', 'Date', 'Certificate Number'];
    const rowsCsv = results.map(r => [
      r.userName,
      r.examTitle,
      `#${r.attemptNumber}`,
      `${r.percentage}%`,
      new Date(r.date).toLocaleDateString(),
      r.certificateNumber
    ]);

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headersCsv.join(','), ...rowsCsv.map(e => e.map(val => `"${val}"`).join(','))].join('\n');
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `DWT_Exam_Results_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-500 border-t-transparent mx-auto" />
          <p className="font-semibold text-slate-600">Loading Admin Dashboard...</p>
        </div>
      </div>
    );
  }

  // Filters results based on search query and exam selection
  const filteredResults = results.filter(r => {
    const matchSearch = r.userName.toLowerCase().includes(searchQuery.toLowerCase()) || 
                        r.examTitle.toLowerCase().includes(searchQuery.toLowerCase());
    const matchFilter = selectedExamFilter ? r.examId === selectedExamFilter : true;
    return matchSearch && matchFilter;
  });

  return (
    <div className="min-h-screen bg-slate-50 flex">
      
      {/* Sidebar Panel */}
      <aside className="w-64 bg-slate-900 text-slate-300 flex-shrink-0 flex flex-col justify-between hidden md:flex">
        <div>
          <div className="h-16 flex items-center px-6 border-b border-slate-800 space-x-3 bg-slate-950">
            <img src="/logo.png" alt="Logo" className="h-8 w-8 rounded-full bg-slate-900 p-0.5" />
            <span className="font-extrabold text-white text-base">Admin Portal</span>
          </div>

          <nav className="p-4 space-y-2">
            <button
              onClick={() => setActiveTab('overview')}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl font-medium text-sm transition-colors ${
                activeTab === 'overview' ? 'bg-brand-500 text-white' : 'hover:bg-slate-800 text-slate-400'
              }`}
            >
              <BarChart2 className="h-4 w-4" />
              <span>Overview</span>
            </button>
            <button
              onClick={() => setActiveTab('exams')}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl font-medium text-sm transition-colors ${
                activeTab === 'exams' ? 'bg-brand-500 text-white' : 'hover:bg-slate-800 text-slate-400'
              }`}
            >
              <Settings className="h-4 w-4" />
              <span>Manage Exams</span>
            </button>
            <button
              onClick={() => {
                setActiveTab('import');
                setImportedQuestions([]);
                setExamTitle('');
                setExamCategory('');
              }}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl font-medium text-sm transition-colors ${
                activeTab === 'import' ? 'bg-brand-500 text-white' : 'hover:bg-slate-800 text-slate-400'
              }`}
            >
              <Sparkles className="h-4 w-4" />
              <span>AI Exam Import</span>
            </button>
            <button
              onClick={() => setActiveTab('learners')}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl font-medium text-sm transition-colors ${
                activeTab === 'learners' ? 'bg-brand-500 text-white' : 'hover:bg-slate-800 text-slate-400'
              }`}
            >
              <Users className="h-4 w-4" />
              <span>Learner Directory</span>
            </button>
            <button
              onClick={() => setActiveTab('results')}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl font-medium text-sm transition-colors ${
                activeTab === 'results' ? 'bg-brand-500 text-white' : 'hover:bg-slate-800 text-slate-400'
              }`}
            >
              <Award className="h-4 w-4" />
              <span>Exam Results</span>
            </button>
          </nav>
        </div>

        <div className="p-4 border-t border-slate-800 bg-slate-950/40">
          <button
            onClick={() => { logout(); setPage('landing'); }}
            className="w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-red-400 hover:bg-red-950/20 font-semibold text-sm transition-colors"
          >
            <LogOut className="h-4 w-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Container */}
      <div className="flex-1 flex flex-col overflow-x-hidden">
        {/* Navbar */}
        <header className="h-16 premium-nav px-6 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            {/* Mobile Sidebar Hamburger triggers (simple) */}
            <span className="font-extrabold text-slate-900 text-lg md:text-xl capitalize">
              {activeTab === 'import' ? 'AI PDF Exam Scraper' : activeTab}
            </span>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="p-2 text-slate-500 hover:bg-slate-100 rounded-xl transition-all"
              title="Refresh Data"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
            
            <div className="h-6 w-px bg-slate-200" />
            
            <span className="text-xs text-slate-500 font-semibold bg-slate-100 px-3 py-1.5 rounded-full">
              👑 Administrator
            </span>

            {/* Logout for mobile view */}
            <button
              onClick={() => { logout(); setPage('landing'); }}
              className="p-2 text-red-500 hover:bg-red-50 rounded-xl md:hidden transition-all"
            >
              <LogOut className="h-4.5 w-4.5" />
            </button>
          </div>
        </header>

        {/* Tab content panel */}
        <main className="p-6 md:p-10 max-w-7xl mx-auto w-full space-y-8 flex-1">
          
          {/* Tab 1: OVERVIEW TAB */}
          {activeTab === 'overview' && stats && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8">
              {/* Stats Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
                  <div>
                    <span className="text-slate-400 font-bold text-xs uppercase tracking-wider block">Learners</span>
                    <span className="text-3xl font-extrabold text-slate-950 mt-1 block">{stats.totalLearners}</span>
                  </div>
                  <div className="h-12 w-12 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600">
                    <Users className="h-6 w-6" />
                  </div>
                </div>

                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
                  <div>
                    <span className="text-slate-400 font-bold text-xs uppercase tracking-wider block">Total Exams</span>
                    <span className="text-3xl font-extrabold text-slate-950 mt-1 block">{stats.totalExams}</span>
                  </div>
                  <div className="h-12 w-12 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600">
                    <BookOpen className="h-6 w-6" />
                  </div>
                </div>

                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
                  <div>
                    <span className="text-slate-400 font-bold text-xs uppercase tracking-wider block">Total Attempts</span>
                    <span className="text-3xl font-extrabold text-slate-950 mt-1 block">{stats.totalAttempts}</span>
                  </div>
                  <div className="h-12 w-12 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600">
                    <BarChart2 className="h-6 w-6" />
                  </div>
                </div>

                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
                  <div>
                    <span className="text-slate-400 font-bold text-xs uppercase tracking-wider block">Average Score</span>
                    <span className="text-3xl font-extrabold text-slate-950 mt-1 block">{stats.averageScore}%</span>
                  </div>
                  <div className="h-12 w-12 bg-amber-50 rounded-xl flex items-center justify-center text-amber-600">
                    <Award className="h-6 w-6" />
                  </div>
                </div>

                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
                  <div>
                    <span className="text-slate-400 font-bold text-xs uppercase tracking-wider block">Active Today</span>
                    <span className="text-3xl font-extrabold text-slate-950 mt-1 block">{stats.activeUsers}</span>
                  </div>
                  <div className="h-12 w-12 bg-violet-50 rounded-xl flex items-center justify-center text-violet-600">
                    <Play className="h-6 w-6" />
                  </div>
                </div>
              </div>

              {/* Quick Actions / Recent Activity layout */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-sm">
                  <h3 className="font-bold text-slate-800 text-lg">Quick Actions</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <button
                      onClick={handleOpenCreateExam}
                      className="p-4 bg-slate-50 hover:bg-blue-50 border border-slate-100 rounded-xl text-left hover:border-blue-200 transition-all flex flex-col items-start space-y-2 group"
                    >
                      <Plus className="h-5 w-5 text-blue-600" />
                      <span className="font-semibold text-slate-800 text-sm">Create Exam</span>
                      <span className="text-[10px] text-slate-400">Design custom exam manually</span>
                    </button>

                    <button
                      onClick={() => {
                        setActiveTab('import');
                        setImportedQuestions([]);
                        setExamTitle('');
                        setExamCategory('');
                      }}
                      className="p-4 bg-slate-50 hover:bg-indigo-50 border border-slate-100 rounded-xl text-left hover:border-indigo-200 transition-all flex flex-col items-start space-y-2 group"
                    >
                      <Sparkles className="h-5 w-5 text-indigo-600" />
                      <span className="font-semibold text-slate-800 text-sm">AI PDF Import</span>
                      <span className="text-[10px] text-slate-400">Parse questions from PDF files</span>
                    </button>
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-sm">
                  <h3 className="font-bold text-slate-800 text-lg">Top Exam Results</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="text-slate-400 border-b border-slate-100 font-medium">
                          <th className="pb-3">Learner</th>
                          <th className="pb-3">Exam</th>
                          <th className="pb-3 text-right">Score</th>
                        </tr>
                      </thead>
                      <tbody>
                        {results.slice(0, 5).map((r, idx) => (
                          <tr key={idx} className="border-b border-slate-50 last:border-0">
                            <td className="py-2.5 font-medium text-slate-800">{r.userName}</td>
                            <td className="py-2.5 text-slate-500">{r.examTitle}</td>
                            <td className={`py-2.5 text-right font-bold ${r.passed ? 'text-emerald-600' : 'text-red-500'}`}>
                              {r.percentage}%
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* Tab 2: MANAGE EXAMS TAB */}
          {activeTab === 'exams' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
              <div className="flex justify-between items-center">
                <h3 className="font-bold text-slate-800 text-xl">Configured Exams</h3>
                <button onClick={handleOpenCreateExam} className="btn-primary flex items-center space-x-2">
                  <Plus className="h-4 w-4" />
                  <span>Create Exam</span>
                </button>
              </div>

              {exams.length === 0 ? (
                <div className="bg-white rounded-2xl border p-12 text-center border-slate-200">
                  <BookOpen className="h-10 w-10 text-slate-300 mx-auto mb-3" />
                  <p className="font-semibold text-slate-500">No exams configured yet</p>
                  <button onClick={handleOpenCreateExam} className="btn-primary mt-4 py-2 text-xs">
                    Create your first exam
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {exams.map((exam) => (
                    <div
                      key={exam._id}
                      className={`bg-white p-6 rounded-2xl border shadow-sm flex flex-col justify-between hover:shadow-md transition-all ${
                        exam.status === 'archived' ? 'border-dashed border-slate-300 opacity-60' : 'border-slate-200'
                      }`}
                    >
                      <div>
                        <div className="flex justify-between items-start mb-3">
                          <span className="text-xs bg-slate-100 text-slate-500 px-2 py-0.5 rounded border">
                            {exam.category}
                          </span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                            exam.status === 'active' ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-500'
                          }`}>
                            {exam.status}
                          </span>
                        </div>

                        <h4 className="font-bold text-slate-900 text-lg leading-tight mb-2 truncate">{exam.title}</h4>
                        <p className="text-slate-500 text-xs line-clamp-3 mb-6">{exam.description}</p>
                      </div>

                      <div>
                        {/* Metas */}
                        <div className="grid grid-cols-3 gap-2 py-3 border-y border-slate-50 mb-6 text-center">
                          <div>
                            <span className="text-[9px] text-slate-400 uppercase font-bold block">Questions</span>
                            <span className="text-xs font-bold text-slate-700">{exam.questions ? exam.questions.length : exam.questionCount}</span>
                          </div>
                          <div>
                            <span className="text-[9px] text-slate-400 uppercase font-bold block">Duration</span>
                            <span className="text-xs font-bold text-slate-700">{exam.duration}m</span>
                          </div>
                          <div>
                            <span className="text-[9px] text-slate-400 uppercase font-bold block">Passing</span>
                            <span className="text-xs font-bold text-slate-700">{exam.passingMarks}%</span>
                          </div>
                        </div>

                        {/* Exam Actions Row */}
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleOpenEditExam(exam)}
                            className="flex-1 py-2 border hover:bg-slate-50 text-slate-700 font-bold rounded-xl text-xs transition-colors flex items-center justify-center space-x-1"
                          >
                            <Edit className="h-3.5 w-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            onClick={() => handleDuplicateExam(exam._id)}
                            className="p-2 border hover:bg-slate-50 text-slate-600 rounded-xl"
                            title="Duplicate"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => handleToggleArchiveExam(exam._id)}
                            className={`p-2 border hover:bg-slate-50 rounded-xl ${exam.status === 'active' ? 'text-slate-500' : 'text-blue-500'}`}
                            title={exam.status === 'active' ? 'Archive' : 'Activate'}
                          >
                            <FileText className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteExam(exam._id)}
                            className="p-2 border hover:bg-red-50 text-red-500 border-red-100 rounded-xl"
                            title="Delete"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {/* Tab 3: AI EXAM IMPORT TAB */}
          {activeTab === 'import' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8">
              <div className="max-w-xl bg-white border border-slate-200 p-8 rounded-3xl shadow-sm space-y-6">
                <div>
                  <h3 className="font-extrabold text-slate-900 text-lg flex items-center space-x-2">
                    <Sparkles className="h-5 w-5 text-indigo-600" />
                    <span>Upload Exam PDFs</span>
                  </h3>
                  <p className="text-slate-500 text-sm mt-1">Our engine automatically isolates questions, option listings, and merges answer keys.</p>
                </div>

                <form onSubmit={handlePdfUploadSubmit} className="space-y-4">
                  {/* Question PDF Upload */}
                  <div>
                    <label className="block text-slate-700 font-medium text-xs mb-1.5">Questions PDF (Mandatory)</label>
                    <div className="relative border border-dashed border-slate-300 hover:border-blue-500 rounded-2xl p-4 transition-colors bg-slate-50/50 flex flex-col items-center justify-center">
                      <Upload className="h-6 w-6 text-slate-400 mb-2" />
                      {questionsFile ? (
                        <span className="text-xs font-bold text-slate-800 truncate max-w-xs">{questionsFile.name}</span>
                      ) : (
                        <span className="text-xs text-slate-500">Drag & drop or browse for Questions file</span>
                      )}
                      <input
                        type="file"
                        accept="application/pdf"
                        onChange={(e) => { if (e.target.files?.[0]) setQuestionsFile(e.target.files[0]); }}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      />
                    </div>
                  </div>

                  {/* Answers PDF Upload */}
                  <div>
                    <label className="block text-slate-700 font-medium text-xs mb-1.5">Answer Key PDF (Optional)</label>
                    <div className="relative border border-dashed border-slate-300 hover:border-blue-500 rounded-2xl p-4 transition-colors bg-slate-50/50 flex flex-col items-center justify-center">
                      <Upload className="h-6 w-6 text-slate-400 mb-2" />
                      {answersFile ? (
                        <span className="text-xs font-bold text-slate-800 truncate max-w-xs">{answersFile.name}</span>
                      ) : (
                        <span className="text-xs text-slate-500">Optional: Separate Answer Key file to assign correct answers</span>
                      )}
                      <input
                        type="file"
                        accept="application/pdf"
                        onChange={(e) => { if (e.target.files?.[0]) setAnswersFile(e.target.files[0]); }}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={importing || !questionsFile}
                    className="w-full btn-primary font-bold py-3.5 flex justify-center items-center space-x-2 text-sm disabled:opacity-50"
                  >
                    {importing ? (
                      <div className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <>
                        <Sparkles className="h-4.5 w-4.5" />
                        <span>Run AI Extraction</span>
                      </>
                    )}
                  </button>
                </form>

                {/* Import logs */}
                {importLogs.length > 0 && (
                  <div className="p-4 bg-slate-950 text-slate-300 rounded-2xl border border-slate-800 font-mono text-[10px] space-y-1.5 max-h-40 overflow-y-auto">
                    {importLogs.map((log, idx) => (
                      <div key={idx} className="flex items-center space-x-2">
                        <span className="text-blue-500">→</span>
                        <span>{log}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Imported Questions Preview Editor */}
              {importedQuestions.length > 0 && (
                <div className="bg-white border border-slate-200 p-6 md:p-8 rounded-3xl shadow-sm space-y-6">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                      <h4 className="font-extrabold text-slate-900 text-lg">Extracted Questions Preview ({importedQuestions.length})</h4>
                      <p className="text-slate-500 text-sm">Please provide Exam details below to configure and save this exam.</p>
                    </div>
                    <button
                      onClick={handleSaveImportedExam}
                      className="btn-primary py-3 px-6 text-sm"
                    >
                      Save As Exam
                    </button>
                  </div>

                  {/* Form config for imported exam */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 p-6 bg-slate-50 rounded-2xl border border-slate-200/50">
                    <div>
                      <label className="block text-slate-700 font-medium text-xs mb-1.5">Exam Title*</label>
                      <input
                        type="text"
                        placeholder="e.g. SQL Advanced Mock"
                        value={examTitle}
                        onChange={(e) => setExamTitle(e.target.value)}
                        className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-slate-700 font-medium text-xs mb-1.5">Category*</label>
                      <input
                        type="text"
                        placeholder="e.g. SQL"
                        value={examCategory}
                        onChange={(e) => setExamCategory(e.target.value)}
                        className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                        required
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-slate-700 font-medium text-xs mb-1.5">Duration (m)</label>
                        <input
                          type="number"
                          value={examDuration}
                          onChange={(e) => setExamDuration(Number(e.target.value))}
                          className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-700 font-medium text-xs mb-1.5">Passing (%)</label>
                        <input
                          type="number"
                          value={examPassing}
                          onChange={(e) => setExamPassing(Number(e.target.value))}
                          className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2"
                        />
                      </div>
                    </div>
                  </div>

                  {/* List extracted questions */}
                  <div className="space-y-4 pt-4">
                    {importedQuestions.map((q, idx) => (
                      <div key={idx} className="border border-slate-200 rounded-2xl p-6 bg-slate-50/20 space-y-4">
                        <div className="flex justify-between items-start">
                          <span className="font-bold text-sm text-indigo-700">Question {idx + 1}</span>
                          <div className="flex space-x-2">
                            {/* Simple Answer selector in preview */}
                            <select
                              value={q.correctAnswer}
                              onChange={(e) => {
                                const updated = [...importedQuestions];
                                updated[idx].correctAnswer = e.target.value;
                                setImportedQuestions(updated);
                              }}
                              className="px-3 py-1 bg-white border text-xs font-bold rounded-lg focus:outline-none"
                            >
                              {['A', 'B', 'C', 'D'].map(val => (
                                <option key={val} value={val}>Answer: {val}</option>
                              ))}
                            </select>
                            <button
                              onClick={() => {
                                const updated = importedQuestions.filter((_, i) => i !== idx);
                                setImportedQuestions(updated);
                              }}
                              className="text-red-500 hover:bg-red-50 p-1.5 rounded-lg border border-red-100"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>

                        <input
                          type="text"
                          value={q.questionText}
                          onChange={(e) => {
                            const updated = [...importedQuestions];
                            updated[idx].questionText = e.target.value;
                            setImportedQuestions(updated);
                          }}
                          className="w-full bg-white border border-slate-200 p-3 rounded-xl focus:outline-none focus:ring-2 text-sm font-semibold"
                        />

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {['A', 'B', 'C', 'D'].map(letter => (
                            <div key={letter} className="flex items-center space-x-2">
                              <span className="font-bold text-xs text-slate-400 w-4">{letter}</span>
                              <input
                                type="text"
                                value={q[`option${letter}`]}
                                onChange={(e) => {
                                  const updated = [...importedQuestions];
                                  updated[idx][`option${letter}`] = e.target.value;
                                  setImportedQuestions(updated);
                                }}
                                className="flex-1 bg-white border border-slate-200 px-3 py-2 rounded-xl focus:outline-none text-xs"
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {/* Tab 4: LEARNERS TAB */}
          {activeTab === 'learners' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                <h3 className="font-bold text-slate-800 text-xl">Learners Directory</h3>
                {/* Search */}
                <div className="relative w-full sm:w-80">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                    <Search className="h-4 w-4" />
                  </span>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by name or email..."
                    className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 text-sm"
                  />
                </div>
              </div>

              {/* Learners List Table */}
              <div className="bg-white border rounded-2xl overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-100 text-slate-400 font-bold">
                        <th className="p-4">Name</th>
                        <th className="p-4">Email</th>
                        <th className="p-4">Mobile</th>
                        <th className="p-4 text-center">Attempts</th>
                        <th className="p-4 text-center">Best Score</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {learners
                        .filter(l => l.name.toLowerCase().includes(searchQuery.toLowerCase()) || l.email.toLowerCase().includes(searchQuery.toLowerCase()))
                        .map((l) => (
                          <tr key={l._id} className="border-b border-slate-50 hover:bg-slate-50/50 last:border-0">
                            <td className="p-4 font-bold text-slate-800">{l.name}</td>
                            <td className="p-4 text-slate-500">{l.email}</td>
                            <td className="p-4 text-slate-500">{l.mobile}</td>
                            <td className="p-4 text-center text-slate-800 font-medium">{l.totalAttempts}</td>
                            <td className="p-4 text-center font-bold text-indigo-600">{l.bestScore}%</td>
                            <td className="p-4 text-right">
                              <button
                                onClick={() => handleDeleteLearner(l._id)}
                                className="p-2 border border-red-100 hover:bg-red-50 text-red-500 rounded-xl transition-all"
                                title="Delete Learner"
                              >
                                <Trash className="h-4 w-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </motion.div>
          )}

          {/* Tab 5: EXAM RESULTS TAB */}
          {activeTab === 'results' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                <h3 className="font-bold text-slate-800 text-xl">Learner Submissions</h3>
                <div className="flex items-center gap-4 w-full sm:w-auto">
                  {/* Select Exam Filter */}
                  <select
                    value={selectedExamFilter}
                    onChange={(e) => setSelectedExamFilter(e.target.value)}
                    className="px-4 py-2 border bg-white rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 text-xs w-full sm:w-48"
                  >
                    <option value="">Filter by Exam: All</option>
                    {exams.map(e => <option key={e._id} value={e._id}>{e.title}</option>)}
                  </select>

                  <button
                    onClick={exportResultsToCsv}
                    className="btn-secondary py-2 text-xs flex items-center space-x-2 shrink-0 bg-white border border-slate-200 hover:bg-slate-50"
                  >
                    <Download className="h-4 w-4 text-slate-500" />
                    <span>CSV Export</span>
                  </button>
                </div>
              </div>

              {/* Table list */}
              <div className="bg-white border rounded-2xl overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-100 text-slate-400 font-bold">
                        <th className="p-4">Learner Name</th>
                        <th className="p-4">Exam Title</th>
                        <th className="p-4 text-center">Attempt</th>
                        <th className="p-4 text-center">Score</th>
                        <th className="p-4 text-center">Status</th>
                        <th className="p-4 text-center">Date</th>
                        <th className="p-4 text-right">Serial</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredResults.map((r) => (
                        <tr key={r._id} className="border-b border-slate-50 hover:bg-slate-50/50 last:border-0">
                          <td className="p-4 font-bold text-slate-800">{r.userName}</td>
                          <td className="p-4 text-slate-500 font-medium">{r.examTitle}</td>
                          <td className="p-4 text-center text-slate-700 font-medium">#{r.attemptNumber}</td>
                          <td className="p-4 text-center font-bold text-slate-900">{r.percentage}%</td>
                          <td className="p-4 text-center">
                            <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              r.passed ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-red-50 text-red-500 border border-red-100'
                            }`}>
                              {r.passed ? 'PASS' : 'FAIL'}
                            </span>
                          </td>
                          <td className="p-4 text-center text-slate-400 text-xs">
                            {new Date(r.date).toLocaleDateString()}
                          </td>
                          <td className="p-4 text-right font-mono text-xs text-blue-600">
                            {r.certificateNumber}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </motion.div>
          )}

        </main>
      </div>

      {/* --- EXAM CREATOR / EDITOR FULLSCREEN MODAL --- */}
      {showExamModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-3xl w-full max-w-4xl max-h-[90vh] overflow-hidden shadow-2xl border border-slate-100 flex flex-col"
          >
            {/* Modal Header */}
            <div className="p-6 bg-slate-950 text-white flex justify-between items-center border-b border-slate-800">
              <div>
                <h3 className="font-extrabold text-xl">{editingExam ? 'Edit Exam Setup' : 'Create New Exam'}</h3>
                <p className="text-xs text-slate-400 mt-0.5">Design questions and configuration properties manually</p>
              </div>
              <button
                onClick={() => setShowExamModal(false)}
                className="text-white/60 hover:text-white font-bold text-lg"
              >
                ✕
              </button>
            </div>

            {/* Modal Scroll Content */}
            <div className="p-6 overflow-y-auto flex-1 space-y-6 text-sm text-slate-700">
              
              {/* Form Config Block */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                <div className="sm:col-span-2">
                  <label className="block text-slate-700 font-semibold mb-1 text-xs uppercase">Exam Title*</label>
                  <input
                    type="text"
                    value={examTitle}
                    onChange={(e) => setExamTitle(e.target.value)}
                    placeholder="e.g. Python Fundamentals mock"
                    className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    required
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1 text-xs uppercase">Category*</label>
                  <input
                    type="text"
                    value={examCategory}
                    onChange={(e) => setExamCategory(e.target.value)}
                    placeholder="e.g. Python"
                    className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    required
                  />
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-slate-700 font-semibold mb-1 text-xs uppercase">Description*</label>
                  <textarea
                    value={examDesc}
                    onChange={(e) => setExamDesc(e.target.value)}
                    placeholder="Provide exam outline or description..."
                    rows={2}
                    className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    required
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1 text-xs uppercase">Duration (Minutes)*</label>
                  <input
                    type="number"
                    value={examDuration}
                    onChange={(e) => setExamDuration(Number(e.target.value))}
                    className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    required
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1 text-xs uppercase">Passing Mark (%)*</label>
                  <input
                    type="number"
                    value={examPassing}
                    onChange={(e) => setExamPassing(Number(e.target.value))}
                    className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2"
                    required
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1 text-xs uppercase">Difficulty</label>
                  <select
                    value={examDifficulty}
                    onChange={(e: any) => setExamDifficulty(e.target.value)}
                    className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2"
                  >
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-slate-700 font-semibold mb-1 text-xs uppercase">Instructions</label>
                  <textarea
                    value={examInstructions}
                    onChange={(e) => setExamInstructions(e.target.value)}
                    rows={3}
                    className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 font-mono text-xs"
                  />
                </div>
              </div>

              {/* Question Editor Grid */}
              <div className="border-t border-slate-100 pt-6 space-y-4">
                <div className="flex justify-between items-center">
                  <h4 className="font-extrabold text-slate-900 text-base">Questions ({examQuestions.length})</h4>
                  {!showQuestionForm && (
                    <button
                      type="button"
                      onClick={handleOpenAddQuestion}
                      className="btn-secondary py-1.5 px-4 text-xs font-bold flex items-center space-x-1 border-blue-200 hover:bg-blue-50 text-blue-700 bg-white"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add Question</span>
                    </button>
                  )}
                </div>

                {/* Inline Question editor sub-form */}
                {showQuestionForm && (
                  <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200 space-y-4">
                    <span className="font-bold text-xs text-indigo-700 block uppercase">
                      {editingQuestionIdx !== null ? `Edit Question #${editingQuestionIdx + 1}` : 'Add New Question'}
                    </span>

                    <div>
                      <label className="block text-slate-600 text-xs font-semibold mb-1.5">Question Text*</label>
                      <input
                        type="text"
                        value={qText}
                        onChange={(e) => setQText(e.target.value)}
                        placeholder="Write question description..."
                        className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl focus:outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {['A', 'B', 'C', 'D'].map(letter => (
                        <div key={letter}>
                          <label className="block text-slate-600 text-xs font-medium mb-1">Option {letter}*</label>
                          <input
                            type="text"
                            value={letter === 'A' ? qOptA : letter === 'B' ? qOptB : letter === 'C' ? qOptC : qOptD}
                            onChange={(e) => {
                              const val = e.target.value;
                              if (letter === 'A') setQOptA(val);
                              else if (letter === 'B') setQOptB(val);
                              else if (letter === 'C') setQOptC(val);
                              else setQOptD(val);
                            }}
                            placeholder={`Text for option ${letter}...`}
                            className="w-full px-4 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none"
                          />
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-slate-600 text-xs font-semibold mb-1">Correct Answer*</label>
                        <select
                          value={qAns}
                          onChange={(e: any) => setQAns(e.target.value)}
                          className="w-full px-4 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none"
                        >
                          {['A', 'B', 'C', 'D'].map(val => (
                            <option key={val} value={val}>Option {val}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-slate-600 text-xs font-medium mb-1">Optional Explanation</label>
                        <input
                          type="text"
                          value={qExplanation}
                          onChange={(e) => setQExplanation(e.target.value)}
                          placeholder="Why is this option correct..."
                          className="w-full px-4 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end space-x-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setShowQuestionForm(false)}
                        className="px-4 py-2 border text-xs font-bold rounded-xl bg-white hover:bg-slate-100"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleSaveQuestion}
                        className="px-4 py-2 bg-blue-600 text-white text-xs font-bold rounded-xl hover:bg-blue-700"
                      >
                        {editingQuestionIdx !== null ? 'Update Question' : 'Save Question'}
                      </button>
                    </div>
                  </div>
                )}

                {/* Question List View */}
                {examQuestions.length === 0 ? (
                  <p className="text-xs text-slate-400 italic">No questions added yet. Every exam must have questions.</p>
                ) : (
                  <div className="space-y-3.5 max-h-96 overflow-y-auto no-scrollbar pr-1">
                    {examQuestions.map((q, idx) => (
                      <div key={idx} className="p-4 border rounded-xl bg-slate-50/50 flex items-center justify-between gap-4">
                        <div className="truncate">
                          <span className="text-[10px] font-bold text-slate-400"># {idx + 1}</span>
                          <p className="font-semibold text-slate-800 text-xs truncate mt-0.5">{q.questionText}</p>
                          <span className="text-[10px] text-slate-500 block mt-1">
                            Options: A) {q.optionA} | Correct Ans: <strong className="text-blue-600">{q.correctAnswer}</strong>
                          </span>
                        </div>

                        {/* Order management buttons & Action triggers */}
                        <div className="flex items-center space-x-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => moveQuestion(idx, 'up')}
                            disabled={idx === 0}
                            className="p-1 hover:bg-slate-200 border rounded-lg text-slate-500 disabled:opacity-30"
                          >
                            <ArrowUp className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveQuestion(idx, 'down')}
                            disabled={idx === examQuestions.length - 1}
                            className="p-1 hover:bg-slate-200 border rounded-lg text-slate-500 disabled:opacity-30"
                          >
                            <ArrowDown className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenEditQuestion(idx)}
                            className="p-1 text-slate-600 hover:bg-slate-200 border rounded-lg"
                          >
                            <Edit className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteQuestion(idx)}
                            className="p-1 text-red-500 hover:bg-red-50 border border-red-100 rounded-lg"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </div>

            {/* Modal Footer Actions */}
            <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-end space-x-3">
              <button
                type="button"
                onClick={() => setShowExamModal(false)}
                className="btn-secondary py-2.5 text-xs bg-white border"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveExam}
                className="btn-primary py-2.5 text-xs px-6"
              >
                Save Exam
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};
