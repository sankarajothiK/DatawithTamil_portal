import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { BookOpen, ShieldCheck, Award, Zap, ChevronDown, ChevronUp, BarChart2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface LandingPageProps {
  setPage: (page: string) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ setPage }) => {
  const { user } = useAuth();
  const [activeFaq, setActiveFaq] = useState<number | null>(null);

  const features = [
    {
      icon: <ShieldCheck className="h-6 w-6 text-blue-600" />,
      title: "Secure Exam Environment",
      desc: "Mandatory anti-cheating fullscreen enforcement and automated submission on browser tab switching."
    },
    {
      icon: <Award className="h-6 w-6 text-blue-600" />,
      title: "Official Scorecard PDF",
      desc: "Instantly download a verifiable professional scorecard featuring a unique serial number and QR code."
    },
    {
      icon: <Zap className="h-6 w-6 text-blue-600" />,
      title: "Real-time Evaluation",
      desc: "Get instant analytics of your strengths and weaknesses right after submitting the test."
    },
    {
      icon: <BarChart2 className="h-6 w-6 text-blue-600" />,
      title: "Attempt Progression",
      desc: "Two attempts per exam with a 24-hour cooling-off period to encourage structured learning."
    }
  ];

  const faqs = [
    {
      q: "What is the 100 Days of Data Analytics Journey?",
      a: "It is a structured program by Data with Tamil on YouTube. This portal helps you test your learning across different concepts like SQL, Python, Excel, PowerBI, and Machine Learning."
    },
    {
      q: "Why did my exam terminate suddenly?",
      a: "To ensure absolute fairness, exiting fullscreen mode, pressing ESC, changing browser tabs, or switching applications will trigger automated submission of your exam immediately."
    },
    {
      q: "Can I retake an exam?",
      a: "Yes, you have up to 2 attempts for each exam. To prevent rote memorization and encourage study, a 24-hour lock is applied after your first attempt."
    },
    {
      q: "How do I download my certificate?",
      a: "Upon scoring equal to or above the passing marks, a download scorecard button will appear on your result screen. It compiles a PDF with your certificate number and a verification QR code."
    }
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Navigation */}
      <header className="sticky top-0 z-40 w-full premium-nav">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => setPage('landing')}>
            <img src="/logo.png" alt="Data with Tamil Logo" className="h-10 w-10 object-contain rounded-full shadow-md" />
            <span className="font-extrabold text-xl tracking-tight bg-gradient-to-r from-blue-700 to-indigo-600 bg-clip-text text-transparent">
              Data with Tamil
            </span>
          </div>

          <nav className="flex items-center space-x-4">
            {user ? (
              <button
                onClick={() => setPage(user.role === 'admin' ? 'admin' : 'dashboard')}
                className="btn-primary"
              >
                Go to Dashboard
              </button>
            ) : (
              <>
                <button
                  onClick={() => setPage('login')}
                  className="text-slate-600 hover:text-blue-600 font-medium transition-colors"
                >
                  Log In
                </button>
                <button
                  onClick={() => setPage('register')}
                  className="btn-primary"
                >
                  Register
                </button>
              </>
            )}
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden py-20 px-6 bg-gradient-to-b from-blue-50/50 to-transparent">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
            className="space-y-6"
          >
            <div className="inline-flex items-center space-x-2 bg-blue-100/70 border border-blue-200/50 rounded-full px-4 py-1.5 text-blue-700 text-sm font-semibold">
              <BookOpen className="h-4 w-4" />
              <span>100 Days of Data Analytics Journey</span>
            </div>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-slate-900 leading-tight">
              Validate Your Skills <br />
              <span className="text-blue-600">With Real Analytics Exams</span>
            </h1>
            <p className="text-lg text-slate-600 max-w-xl">
              Elevate your understanding. Test your logic in SQL, Python, Excel, PowerBI, and Stats under professional conditions and earn official scorecards.
            </p>
            <div className="flex flex-wrap gap-4 pt-2">
              {user ? (
                <button
                  onClick={() => setPage(user.role === 'admin' ? 'admin' : 'dashboard')}
                  className="btn-primary px-8 py-3.5 text-base"
                >
                  Access Dashboard
                </button>
              ) : (
                <>
                  <button
                    onClick={() => setPage('register')}
                    className="btn-primary px-8 py-3.5 text-base"
                  >
                    Start Free Journey
                  </button>
                  <button
                    onClick={() => setPage('login')}
                    className="btn-secondary px-8 py-3.5 text-base hover:bg-slate-50"
                  >
                    Learner Login
                  </button>
                </>
              )}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="flex justify-center"
          >
            <div className="relative w-full max-w-lg aspect-square rounded-3xl overflow-hidden shadow-2xl border border-slate-200/50 p-4 bg-white/40 backdrop-blur-md">
              <div className="absolute inset-0 bg-gradient-to-tr from-blue-500/10 to-indigo-500/10" />
              <img
                src="/logo.png"
                alt="Exam Dashboard Mockup"
                className="w-full h-full object-contain rounded-2xl bg-slate-950 p-6 shadow-inner"
              />
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-6 bg-white border-y border-slate-200/50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
            <h2 className="text-3xl md:text-4xl font-bold text-slate-900">
              Exam Platform Engineered For Excellence
            </h2>
            <p className="text-slate-600">
              Data with Tamil Exam Portal provides an industry-standard, clean, fast environment to test your technical aptitude.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: idx * 0.1 }}
                className="glass-effect p-6 rounded-2xl hover:shadow-xl hover:border-blue-200 transition-all duration-300 group"
              >
                <div className="h-12 w-12 rounded-xl bg-blue-50 flex items-center justify-center mb-6 group-hover:bg-blue-600 group-hover:text-white transition-colors duration-300">
                  {feature.icon}
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-3">{feature.title}</h3>
                <p className="text-slate-600 text-sm leading-relaxed">{feature.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* About & Founder Section */}
      <section className="py-20 px-6 bg-slate-50">
        <div className="max-w-5xl mx-auto flex flex-col gap-8">
          <div className="glass-effect-blue p-8 md:p-12 rounded-3xl shadow-xl flex flex-col md:flex-row gap-8 items-center border border-slate-200/40">
            <div className="w-24 h-24 md:w-32 md:h-32 flex-shrink-0">
              <img src="/logo.png" alt="Data with Tamil" className="w-full h-full object-contain rounded-full shadow-lg border-2 border-white bg-slate-900" />
            </div>
            <div className="space-y-4 text-center md:text-left flex-1">
              <h3 className="text-2xl font-bold text-gradient">About the Portal</h3>
              <p className="text-slate-700 leading-relaxed text-sm md:text-base">
                This exam engine is built explicitly for the learners of the <strong>100 Days of Data Analytics Journey</strong>. As our community learns SQL, Python, Excel, PowerBI, Tableau, and Statistics, this portal offers mock tests simulating professional interview environments, encouraging academic honesty with full-screen restrictions and issuing scorecard certificates.
              </p>
            </div>
          </div>

          <div className="glass-effect p-8 rounded-3xl flex flex-col md:flex-row items-center justify-between gap-6 border border-slate-200/60 shadow-md">
            <div className="flex items-center space-x-4">
              <div className="h-14 w-14 rounded-full bg-brand-100 flex items-center justify-center text-2xl shadow-inner">
                🎓
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-lg">Sankarajothi K</h4>
                <p className="text-xs text-slate-500 font-medium">Founder, Data with Tamil | B.Tech</p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-4 w-full md:w-auto">
              <div className="text-center md:text-right">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest">Learn Analytics Free</p>
                <p className="text-sm font-bold text-slate-800">Subscribe for Daily Videos</p>
              </div>
              <a
                href="https://youtube.com/@data_analytics-95?si=wRDY6ZPcW1Hos7f6"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary flex items-center justify-center space-x-2 py-3 px-6 text-sm font-bold shadow-lg shadow-brand-500/10 w-full sm:w-auto"
              >
                <span>🔴 Subscribe on YouTube</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-20 px-6 bg-white border-t border-slate-200/50">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-3xl font-bold text-slate-900 text-center mb-12">Frequently Asked Questions</h2>
          <div className="space-y-4">
            {faqs.map((faq, idx) => (
              <div key={idx} className="border border-slate-200 rounded-xl overflow-hidden transition-all duration-300">
                <button
                  onClick={() => setActiveFaq(activeFaq === idx ? null : idx)}
                  className="w-full px-6 py-4 flex items-center justify-between text-left font-semibold text-slate-800 hover:bg-slate-50"
                >
                  <span>{faq.q}</span>
                  {activeFaq === idx ? <ChevronUp className="h-5 w-5 text-blue-600" /> : <ChevronDown className="h-5 w-5 text-slate-400" />}
                </button>
                {activeFaq === idx && (
                  <div className="px-6 pb-4 text-slate-600 text-sm leading-relaxed border-t border-slate-100 pt-3 bg-slate-50/50">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto bg-slate-950 text-slate-400 py-12 px-6 border-t border-slate-800">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center space-x-3">
            <img src="/logo.png" alt="Logo" className="h-8 w-8 rounded-full" />
            <span className="text-white font-bold text-lg">Data with Tamil</span>
          </div>
          <p className="text-sm text-slate-500">
            © {new Date().getFullYear()} Data with Tamil. Founded by Sankarajothi K, B.Tech.
          </p>
          <div className="flex space-x-6 text-sm">
            <a href="https://youtube.com/@data_analytics-95?si=wRDY6ZPcW1Hos7f6" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">
              YouTube Channel
            </a>
            <span className="text-slate-800">|</span>
            <span className="text-slate-500">100 Days Analytics Portal</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
