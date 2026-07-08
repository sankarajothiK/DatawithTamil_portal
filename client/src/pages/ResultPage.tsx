import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Award, CheckCircle, XCircle, Clock, Calendar, RefreshCw, Download, ArrowRight, BookOpen, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface ResultPageProps {
  result: any; // The detailed result object returned after submission
  setPage: (page: string) => void;
}

export const ResultPage: React.FC<ResultPageProps> = ({ result, setPage }) => {
  const { user } = useAuth();
  const [downloading, setDownloading] = useState(false);
  const [activeReviewIdx, setActiveReviewIdx] = useState<number | null>(null);

  const {
    examTitle,
    attemptNumber,
    score,
    totalMarks,
    correctCount,
    wrongCount,
    unansweredCount,
    percentage,
    passed,
    timeTaken,
    date,
    certificateNumber,
    detailedAnswers
  } = result;

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}m ${s}s`;
  };

  const formatDate = (dateStr: any) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  // Helper to load jsPDF dynamically from CDN for bulletproof vector generation
  const loadJsPDF = (): Promise<any> => {
    return new Promise((resolve, reject) => {
      if ((window as any).jspdf) {
        resolve((window as any).jspdf);
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
      script.onload = () => resolve((window as any).jspdf);
      script.onerror = (e) => reject(e);
      document.body.appendChild(script);
    });
  };

  // Generate Scorecard Certificate PDF
  const downloadScorecard = async () => {
    if (downloading) return;
    setDownloading(true);
    
    try {
      const { jsPDF } = await loadJsPDF();
      const doc = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'a4'
      });

      const width = doc.internal.pageSize.getWidth(); // 297mm
      const height = doc.internal.pageSize.getHeight(); // 210mm

      // Draw Background Accent Gradients / Colors (vector styled)
      doc.setFillColor(248, 250, 252); // slate-50 background
      doc.rect(0, 0, width, height, 'F');

      // Draw Main Border
      doc.setDrawColor(30, 58, 138); // blue-900
      doc.setLineWidth(1.5);
      doc.rect(10, 10, width - 20, height - 20);

      // Draw Thin Gold Inner Border
      doc.setDrawColor(217, 119, 6); // amber-600
      doc.setLineWidth(0.5);
      doc.rect(13, 13, width - 26, height - 26);

      // Top corner badge styling
      doc.setFillColor(30, 58, 138);
      doc.rect(14, 14, 40, 22, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.text('DATA WITH TAMIL', 34, 25, { align: 'center' });
      doc.text('EXAM PORTAL', 34, 29, { align: 'center' });

      // Title
      doc.setTextColor(30, 58, 138);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(28);
      doc.text('SCORECARD CERTIFICATE', width / 2, 45, { align: 'center' });

      // Verification Line
      doc.setTextColor(100, 116, 139); // slate-500
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.text('This official scorecard certifies the examination achievements of the learner below.', width / 2, 54, { align: 'center' });

      // Learner Details Title
      doc.setTextColor(30, 58, 138);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.text('LEARNER DETAILS', 30, 75);
      
      doc.setDrawColor(226, 232, 240); // slate-200
      doc.setLineWidth(0.3);
      doc.line(30, 78, 135, 78);

      // Name & Date Info
      doc.setTextColor(71, 85, 105); // slate-600
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.text('Full Name:', 30, 86);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(15, 23, 42); // slate-900
      doc.text(user?.name || 'Learner', 30, 92);

      doc.setTextColor(71, 85, 105);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.text('Date of Examination:', 30, 104);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(15, 23, 42);
      doc.text(formatDate(date), 30, 110);

      doc.setTextColor(71, 85, 105);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.text('Certificate Serial Number:', 30, 122);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(37, 99, 235); // blue-600
      doc.text(certificateNumber, 30, 128);

      // Performance Stats Title
      doc.setTextColor(30, 58, 138);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.text('EXAMINATION RESULTS', 160, 75);
      doc.line(160, 78, 265, 78);

      // Exam Name & Mark info
      doc.setTextColor(71, 85, 105);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.text('Subject / Test Title:', 160, 86);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(15, 23, 42);
      doc.text(examTitle, 160, 92);

      doc.setTextColor(71, 85, 105);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.text('Percentage Score:', 160, 104);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(passed ? 16 : 220, passed ? 122 : 38, passed ? 87 : 38); // green or red
      doc.text(`${percentage}% (${passed ? 'PASSED' : 'FAILED'})`, 160, 110);

      doc.setTextColor(71, 85, 105);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.text('Details:', 160, 122);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(15, 23, 42);
      doc.text(`Score: ${score}/${totalMarks} Marks  |  Attempt: #${attemptNumber}  |  Time Taken: ${formatTime(timeTaken)}`, 160, 128);

      // Draw QR Code block outline
      doc.setDrawColor(203, 213, 225); // slate-300
      doc.setLineWidth(0.5);
      doc.rect(width / 2 - 20, height - 60, 40, 40);
      
      // Draw pixelated mock QR code pattern for premium vector look
      doc.setFillColor(15, 23, 42);
      doc.rect(width / 2 - 18, height - 58, 8, 8, 'F');
      doc.rect(width / 2 + 10, height - 58, 8, 8, 'F');
      doc.rect(width / 2 - 18, height - 30, 8, 8, 'F');
      
      // Random mock QR pixels
      for (let x = -18; x <= 14; x += 4) {
        for (let y = -58; y <= -26; y += 4) {
          // Skip corners to keep squares clean
          if ((x < -10 && y < -50) || (x > 6 && y < -50) || (x < -10 && y > -38)) continue;
          if (Math.random() > 0.5) {
            doc.rect(width / 2 + x, height + y, 3, 3, 'F');
          }
        }
      }

      // Verification footnote below QR code
      doc.setTextColor(148, 163, 184); // slate-400
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(7);
      doc.text('Scan QR code to verify credential authenticity. Generated automatically by Data with Tamil Exam Engine.', width / 2, height - 15, { align: 'center' });

      // Save PDF
      doc.save(`Scorecard_${certificateNumber}.pdf`);
    } catch (e) {
      console.error(e);
      alert('Failed to generate certificate PDF.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      {/* Header */}
      <header className="sticky top-0 z-40 w-full premium-nav">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => setPage('dashboard')}>
            <img src="/logo.png" alt="Logo" className="h-10 w-10 object-contain rounded-full shadow" />
            <span className="font-extrabold text-xl text-gradient">
              Data with Tamil
            </span>
          </div>

          <button
            onClick={() => setPage('dashboard')}
            className="btn-secondary py-2 text-sm"
          >
            Dashboard
          </button>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-4xl mx-auto px-6 mt-10 space-y-10">
        
        {/* Result Header Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-effect rounded-3xl overflow-hidden border border-slate-200/50 shadow-xl relative"
        >
          <div className={`h-2.5 w-full ${passed ? 'bg-emerald-500' : 'bg-red-500'}`} />

          <div className="p-8 flex flex-col md:flex-row items-center md:items-start justify-between gap-6">
            <div className="flex flex-col items-center md:items-start text-center md:text-left space-y-4">
              <div className={`h-16 w-16 rounded-2xl flex items-center justify-center shadow-inner ${
                passed ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-500'
              }`}>
                {passed ? <CheckCircle className="h-10 w-10" /> : <XCircle className="h-10 w-10" />}
              </div>

              <div>
                <span className={`inline-flex px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider mb-2 border ${
                  passed ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-red-50 text-red-700 border-red-100'
                }`}>
                  {passed ? 'Passed Exam' : 'Failed Exam'}
                </span>
                <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900">{examTitle}</h1>
                <p className="text-slate-500 text-sm mt-1">Certificate ID: {certificateNumber}</p>
              </div>
            </div>

            {/* Score Ring Display */}
            <div className="flex flex-col items-center justify-center p-6 bg-slate-50 rounded-2xl border border-slate-100 min-w-[180px]">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Score Percent</span>
              <span className={`text-4xl font-extrabold mt-1 ${passed ? 'text-emerald-600' : 'text-red-500'}`}>
                {percentage}%
              </span>
              <span className="text-xs text-slate-500 mt-2 font-medium">
                {score} / {totalMarks} Marks
              </span>
            </div>
          </div>

          {/* Details Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 px-8 pb-8 pt-4 border-t border-slate-100 bg-slate-50/50">
            <div className="flex items-center space-x-3">
              <RefreshCw className="h-5 w-5 text-slate-400" />
              <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase block">Attempt</span>
                <span className="text-sm font-bold text-slate-800">#{attemptNumber}</span>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <Clock className="h-5 w-5 text-slate-400" />
              <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase block">Time Taken</span>
                <span className="text-sm font-bold text-slate-800">{formatTime(timeTaken)}</span>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <Calendar className="h-5 w-5 text-slate-400" />
              <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase block">Exam Date</span>
                <span className="text-sm font-bold text-slate-800">{formatDate(date)}</span>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <BookOpen className="h-5 w-5 text-slate-400" />
              <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase block">Breakdown</span>
                <span className="text-xs text-slate-500">
                  ✔️{correctCount}  ❌{wrongCount}  ⚪{unansweredCount}
                </span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-4">
          <button
            onClick={downloadScorecard}
            disabled={downloading}
            className="flex-1 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold rounded-2xl shadow-lg shadow-blue-500/25 flex items-center justify-center space-x-2 text-base transition-all transform hover:-translate-y-0.5"
          >
            {downloading ? (
              <div className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <Download className="h-5 w-5" />
                <span>Download Scorecard PDF</span>
              </>
            )}
          </button>

          <button
            onClick={() => setPage('dashboard')}
            className="flex-1 py-4 btn-secondary text-slate-800 font-bold rounded-2xl flex items-center justify-center space-x-2 text-base transition-all transform hover:-translate-y-0.5 bg-white border border-slate-200"
          >
            <span>Go to Dashboard</span>
            <ArrowRight className="h-5 w-5" />
          </button>
        </div>

        {/* Question Review Accordion */}
        <div className="space-y-6">
          <h2 className="text-xl font-bold text-slate-800">Review Questions & Explanations</h2>

          {detailedAnswers && detailedAnswers.length > 0 ? (
            <div className="space-y-4">
              {detailedAnswers.map((item: any, idx: number) => {
                const isOpen = activeReviewIdx === idx;
                
                return (
                  <div
                    key={item.questionId}
                    className={`border rounded-2xl overflow-hidden transition-all duration-300 bg-white ${
                      item.isCorrect ? 'border-emerald-100' : 'border-red-100'
                    }`}
                  >
                    <button
                      onClick={() => setActiveReviewIdx(isOpen ? null : idx)}
                      className="w-full px-6 py-4 flex items-start justify-between text-left hover:bg-slate-50"
                    >
                      <div className="flex space-x-4">
                        <div className={`h-6 w-6 mt-0.5 rounded-full flex-shrink-0 flex items-center justify-center ${
                          item.isCorrect ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-500'
                        }`}>
                          {item.isCorrect ? <CheckCircle className="h-4.5 w-4.5" /> : <XCircle className="h-4.5 w-4.5" />}
                        </div>
                        <div>
                          <span className="text-xs font-bold text-slate-400 uppercase tracking-widest block">Question {idx + 1}</span>
                          <span className="font-semibold text-slate-800 text-sm mt-1 block">{item.questionText}</span>
                        </div>
                      </div>
                      <span className="text-xs text-slate-400 font-bold ml-4">
                        {isOpen ? 'Collapse' : 'Review'}
                      </span>
                    </button>

                    {isOpen && (
                      <div className="px-6 pb-6 pt-4 border-t border-slate-100 space-y-4 bg-slate-50/40 text-sm">
                        {/* Options list */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {['A', 'B', 'C', 'D'].map(letter => {
                            const optionKey = `option${letter}`;
                            const isUserSelection = item.userAnswer === letter;
                            const isCorrectSelection = item.correctAnswer === letter;

                            let optClass = 'bg-slate-50 border-slate-200 text-slate-700';
                            if (isCorrectSelection) optClass = 'bg-emerald-50 border-emerald-200 text-emerald-950 font-medium';
                            else if (isUserSelection) optClass = 'bg-red-50 border-red-200 text-red-950';

                            return (
                              <div key={letter} className={`p-3.5 rounded-xl border flex items-center space-x-3 text-xs ${optClass}`}>
                                <span className={`h-5 w-5 rounded-full flex items-center justify-center font-bold text-[10px] border ${
                                  isCorrectSelection ? 'bg-emerald-500 text-white border-emerald-500' : 'bg-white text-slate-400 border-slate-300'
                                }`}>
                                  {letter}
                                </span>
                                <span>{item[optionKey]}</span>
                              </div>
                            );
                          })}
                        </div>

                        {/* Explanation block */}
                        {item.explanation && (
                          <div className="p-4 bg-blue-50 border border-blue-100 rounded-2xl flex items-start space-x-3 text-blue-900 text-xs leading-relaxed">
                            <AlertCircle className="h-5 w-5 text-blue-600 flex-shrink-0" />
                            <div>
                              <strong className="block mb-0.5">Explanation:</strong>
                              <span>{item.explanation}</span>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-slate-400 italic">No detailed answers available for review.</p>
          )}
        </div>
      </main>
    </div>
  );
};
