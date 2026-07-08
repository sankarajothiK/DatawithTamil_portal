import { Response } from 'express';
import { ExamRepo, ResultRepo, UserRepo } from '../models/dbService';
import { AuthRequest } from '../middleware/auth';

// Helper to generate a unique certificate/scorecard serial number
const generateCertificateNumber = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let rand = '';
  for (let i = 0; i < 6; i++) {
    rand += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  return `DWT-${dateStr}-${rand}`;
};

export const submitExam = async (req: AuthRequest, res: Response) => {
  const { examId, answers, timeTaken } = req.body; // answers is an object: { [questionId]: 'A' | 'B' | 'C' | 'D' }
  const userId = req.user._id;
  const userName = req.user.name;

  if (!examId || !answers) {
    return res.status(400).json({ message: 'Exam ID and answers are required' });
  }

  try {
    const exam = await ExamRepo.findById(examId);
    if (!exam) {
      return res.status(404).json({ message: 'Exam not found' });
    }

    // Determine current attempt number
    const pastAttempts = await ResultRepo.findByUserAndExam(userId, examId);
    const attemptNumber = pastAttempts.length + 1;

    if (pastAttempts.length >= 2) {
      return res.status(400).json({ message: 'Maximum attempts (2) reached for this exam.' });
    }

    let correctCount = 0;
    let wrongCount = 0;
    let unansweredCount = 0;
    let score = 0;
    let totalMarks = 0;

    const detailedAnswers = exam.questions.map((q: any) => {
      const qId = q.id || q._id;
      const userAnswer = answers[qId] || '';
      const isCorrect = userAnswer === q.correctAnswer;
      totalMarks += q.marks;

      if (!userAnswer) {
        unansweredCount++;
      } else if (isCorrect) {
        correctCount++;
        score += q.marks;
      } else {
        wrongCount++;
      }

      return {
        questionId: qId,
        questionText: q.questionText,
        optionA: q.optionA,
        optionB: q.optionB,
        optionC: q.optionC,
        optionD: q.optionD,
        userAnswer,
        correctAnswer: q.correctAnswer,
        explanation: q.explanation || '',
        isCorrect,
        marks: q.marks
      };
    });

    const percentage = totalMarks > 0 ? Number(((score / totalMarks) * 100).toFixed(2)) : 0;
    // Check passing status (passingMarks is stored as a percentage, e.g. 70)
    const passed = percentage >= exam.passingMarks;

    const certificateNumber = generateCertificateNumber();

    const result = await ResultRepo.create({
      userId,
      userName,
      examId,
      examTitle: exam.title,
      attemptNumber,
      score,
      totalMarks,
      correctCount,
      wrongCount,
      unansweredCount,
      percentage,
      passed,
      timeTaken: Number(timeTaken) || 0,
      certificateNumber
    });

    return res.status(201).json({
      resultId: result._id,
      examTitle: exam.title,
      attemptNumber,
      score,
      totalMarks,
      correctCount,
      wrongCount,
      unansweredCount,
      percentage,
      passed,
      timeTaken: result.timeTaken,
      date: result.date,
      certificateNumber,
      detailedAnswers
    });
  } catch (error: any) {
    console.error(error);
    return res.status(500).json({ message: 'Server error submitting exam', error: error.message });
  }
};

export const getUserResults = async (req: AuthRequest, res: Response) => {
  const userId = req.user._id;
  try {
    const results = await ResultRepo.findByUser(userId);
    return res.json(results);
  } catch (error: any) {
    console.error(error);
    return res.status(500).json({ message: 'Server error retrieving user results', error: error.message });
  }
};

export const getLearnerDashboardStats = async (req: AuthRequest, res: Response) => {
  const userId = req.user._id;
  try {
    const results = await ResultRepo.findByUser(userId);
    const exams = await ExamRepo.findAll();
    const activeExams = exams.filter((e: any) => e.status === 'active');

    const totalExams = activeExams.length;
    const completedExams = new Set(results.filter((r: any) => r.passed).map((r: any) => r.examId)).size;
    const availableExams = activeExams.filter((e: any) => {
      const examResults = results.filter((r: any) => r.examId === e._id);
      return examResults.length < 2; // Learner has not exhausted attempts
    }).length;

    const bestScore = results.length > 0 ? Math.max(...results.map((r: any) => r.percentage)) : 0;
    const latestResult = results.length > 0 ? results.sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime())[0] : null;

    return res.json({
      totalExams,
      completedExams,
      availableExams,
      bestScore,
      latestResult: latestResult ? {
        examTitle: latestResult.examTitle,
        percentage: latestResult.percentage,
        passed: latestResult.passed,
        date: latestResult.date
      } : null
    });
  } catch (error: any) {
    console.error(error);
    return res.status(500).json({ message: 'Server error generating dashboard stats', error: error.message });
  }
};

// Admin operations
export const getAllResults = async (req: AuthRequest, res: Response) => {
  try {
    const results = await ResultRepo.findAll();
    return res.json(results);
  } catch (error: any) {
    console.error(error);
    return res.status(500).json({ message: 'Server error retrieving results', error: error.message });
  }
};

export const getAdminDashboardStats = async (req: AuthRequest, res: Response) => {
  try {
    const users = await UserRepo.findAll();
    const exams = await ExamRepo.findAll();
    const results = await ResultRepo.findAll();

    const totalLearners = users.filter((u: any) => u.role === 'learner').length;
    const totalExams = exams.length;
    const totalAttempts = results.length;
    const avgScore = results.length > 0 ? Number((results.reduce((acc: number, r: any) => acc + r.percentage, 0) / results.length).toFixed(2)) : 0;
    
    // Simulate active users based on recent attempts/users
    const activeUsers = new Set(results.filter((r: any) => {
      const attemptDate = new Date(r.date).getTime();
      const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000;
      return attemptDate > oneDayAgo;
    }).map((r: any) => r.userId)).size || Math.min(totalLearners, 3); // Fallback to a small number for demo

    return res.json({
      totalLearners,
      totalExams,
      totalAttempts,
      averageScore: avgScore,
      activeUsers
    });
  } catch (error: any) {
    console.error(error);
    return res.status(500).json({ message: 'Server error generating dashboard stats', error: error.message });
  }
};

export const getLeaderboard = async (req: AuthRequest, res: Response) => {
  const examId = req.params.examId as string;
  try {
    const results = await ResultRepo.findByExam(examId);
    
    // Group by user, take best score per user
    const userBestScores: { [userId: string]: any } = {};
    results.forEach((r: any) => {
      if (!userBestScores[r.userId] || userBestScores[r.userId].percentage < r.percentage) {
        userBestScores[r.userId] = r;
      }
    });

    const leaderboard = Object.values(userBestScores)
      .sort((a: any, b: any) => b.percentage - a.percentage || a.timeTaken - b.timeTaken)
      .slice(0, 10) // Top 10
      .map((r: any, index: number) => ({
        rank: index + 1,
        userName: r.userName,
        percentage: r.percentage,
        timeTaken: r.timeTaken,
        date: r.date
      }));

    return res.json(leaderboard);
  } catch (error: any) {
    console.error(error);
    return res.status(500).json({ message: 'Server error retrieving leaderboard', error: error.message });
  }
};
