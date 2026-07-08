import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { LearnerDashboard } from './pages/LearnerDashboard';
import { ExamPortal } from './pages/ExamPortal';
import { ResultPage } from './pages/ResultPage';
import { AdminDashboard } from './pages/AdminDashboard';
import './App.css';

const AppContent: React.FC = () => {
  const { user, loading } = useAuth();
  const [page, setPage] = useState<string>('landing');
  const [selectedExamId, setSelectedExamId] = useState<string>('');
  const [result, setResult] = useState<any>(null);

  // Authentication and Role Route Guarding
  useEffect(() => {
    if (loading) return;

    if (!user) {
      // If user logs out or session is empty, restrict access to home/login/register pages
      if (page !== 'landing' && page !== 'login' && page !== 'register') {
        setPage('landing');
      }
    } else {
      // If user is logged in
      if (user.role === 'admin') {
        // Admins go to admin view
        if (page !== 'landing' && page !== 'admin') {
          setPage('admin');
        }
      } else {
        // Learners go to dashboard/exam/result view
        if (page === 'login' || page === 'register' || page === 'admin') {
          setPage('dashboard');
        }
      }
    }
  }, [user, loading]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-500 border-t-transparent mx-auto" />
          <p className="font-semibold text-slate-500">Checking session...</p>
        </div>
      </div>
    );
  }

  // Render components according to state routing
  switch (page) {
    case 'landing':
      return <LandingPage setPage={setPage} />;
    case 'login':
      return <LoginPage setPage={setPage} />;
    case 'register':
      return <RegisterPage setPage={setPage} />;
    case 'dashboard':
      return <LearnerDashboard setPage={setPage} setSelectedExamId={setSelectedExamId} />;
    case 'exam':
      return <ExamPortal examId={selectedExamId} setPage={setPage} setResult={setResult} />;
    case 'result':
      return <ResultPage result={result} setPage={setPage} />;
    case 'admin':
      return <AdminDashboard setPage={setPage} />;
    default:
      return <LandingPage setPage={setPage} />;
  }
};

const App: React.FC = () => {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
};

export default App;
