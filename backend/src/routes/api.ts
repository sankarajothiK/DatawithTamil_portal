import { Router } from 'express';
import multer from 'multer';
import {
  register,
  login,
  getProfile,
  getLearners,
  deleteLearner
} from '../controllers/authController';
import {
  getExams,
  startExam,
  getExamById,
  createExam,
  updateExam,
  deleteExam,
  duplicateExam,
  archiveExam
} from '../controllers/examController';
import {
  submitExam,
  getUserResults,
  getLearnerDashboardStats,
  getAllResults,
  getAdminDashboardStats,
  getLeaderboard
} from '../controllers/resultController';
import { protect, adminOnly } from '../middleware/auth';
import {
  extractTextFromPdf,
  parseQuestionsHeuristic,
  parseQuestionsWithAI,
  matchWithAnswerKey
} from '../services/pdfService';

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

// --- Auth Routes ---
router.post('/auth/register', register);
router.post('/auth/login', login);
router.get('/auth/profile', protect, getProfile);

// --- Learner Dashboard & Results ---
router.get('/results/my', protect, getUserResults);
router.get('/results/dashboard', protect, getLearnerDashboardStats);
router.get('/results/leaderboard/:examId', protect, getLeaderboard);
router.post('/results/submit', protect, submitExam);

// --- Exam Routes for Learners ---
router.get('/exams', protect, getExams);
router.get('/exams/:id/start', protect, startExam);

// --- Admin Endpoints ---
router.get('/admin/learners', protect, adminOnly, getLearners);
router.delete('/admin/learners/:id', protect, adminOnly, deleteLearner);

router.get('/admin/dashboard', protect, adminOnly, getAdminDashboardStats);
router.get('/admin/results', protect, adminOnly, getAllResults);

router.post('/exams', protect, adminOnly, createExam);
router.get('/exams/:id', protect, adminOnly, getExamById);
router.put('/exams/:id', protect, adminOnly, updateExam);
router.delete('/exams/:id', protect, adminOnly, deleteExam);
router.post('/exams/:id/duplicate', protect, adminOnly, duplicateExam);
router.put('/exams/:id/archive', protect, adminOnly, archiveExam);

// --- PDF Upload & AI Parsing (Admin) ---
router.post(
  '/admin/exams/import',
  protect,
  adminOnly,
  upload.fields([
    { name: 'questionsPdf', maxCount: 1 },
    { name: 'answersPdf', maxCount: 1 }
  ]),
  async (req: any, res: any) => {
    try {
      const files = req.files;
      const questionsFile = files?.questionsPdf?.[0];
      const answersFile = files?.answersPdf?.[0];

      if (!questionsFile) {
        return res.status(400).json({ message: 'Questions PDF file is required' });
      }

      // 1. Extract text from Questions PDF
      const questionsText = await extractTextFromPdf(questionsFile.buffer);

      // 2. Parse questions (via Gemini if key exists, otherwise regex heuristic)
      const apiKey = process.env.GEMINI_API_KEY;
      let parsedQuestions = [];

      if (apiKey) {
        console.log('Using Gemini AI for PDF question extraction...');
        parsedQuestions = await parseQuestionsWithAI(questionsText, apiKey);
      } else {
        console.log('Using heuristic regex engine for PDF question extraction...');
        parsedQuestions = parseQuestionsHeuristic(questionsText);
      }

      // 3. Optional: Extract and match with Answer Key PDF
      if (answersFile) {
        console.log('Parsing separate Answer Key PDF...');
        const answersText = await extractTextFromPdf(answersFile.buffer);
        parsedQuestions = matchWithAnswerKey(parsedQuestions, answersText);
      }

      return res.json({
        message: 'PDF successfully parsed',
        questionsCount: parsedQuestions.length,
        questions: parsedQuestions
      });
    } catch (error: any) {
      console.error('Error importing PDF:', error);
      return res.status(500).json({
        message: error.message || 'Failed to extract questions from PDF'
      });
    }
  }
);

export default router;
