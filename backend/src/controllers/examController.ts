import { Request, Response } from 'express';
import { ExamRepo, ResultRepo } from '../models/dbService';
import { AuthRequest } from '../middleware/auth';

// Learners can get all active exams
export const getExams = async (req: AuthRequest, res: Response) => {
  try {
    const exams = await ExamRepo.findAll();
    
    // For admin, return everything. For learner, filter active ones and remove questions to save bandwidth.
    if (req.user?.role === 'admin') {
      return res.json(exams);
    }

    const activeExams = exams
      .filter((e: any) => e.status === 'active')
      .map((e: any) => ({
        _id: e._id,
        title: e.title,
        description: e.description,
        duration: e.duration,
        passingMarks: e.passingMarks,
        category: e.category,
        difficulty: e.difficulty,
        instructions: e.instructions,
        status: e.status,
        questionCount: e.questions ? e.questions.length : 0,
        createdAt: e.createdAt
      }));

    return res.json(activeExams);
  } catch (error: any) {
    console.error(error);
    return res.status(500).json({ message: 'Server error retrieving exams', error: error.message });
  }
};

// Start exam - returns questions but STRIPS correct answers for security
export const startExam = async (req: AuthRequest, res: Response) => {
  const id = req.params.id as string;
  const userId = req.user._id;

  try {
    const exam = await ExamRepo.findById(id);
    if (!exam) {
      return res.status(404).json({ message: 'Exam not found' });
    }

    if (exam.status !== 'active' && req.user?.role !== 'admin') {
      return res.status(400).json({ message: 'This exam is not active' });
    }

    // Attempt control checks
    const results = await ResultRepo.findByUserAndExam(userId, id);
    if (results.length >= 2) {
      return res.status(400).json({ message: 'Maximum 2 attempts allowed. Exam is locked.' });
    }

    if (results.length === 1) {
      const firstAttemptDate = new Date(results[0].date).getTime();
      const now = new Date().getTime();
      const cooldownMs = 24 * 60 * 60 * 1000; // 24 hours
      const remainingMs = firstAttemptDate + cooldownMs - now;

      if (remainingMs > 0) {
        const remainingHours = Math.ceil(remainingMs / (60 * 60 * 1000));
        return res.status(400).json({
          message: `Second attempt available only after 24 hours. Remaining time: ${remainingHours} hours.`
        });
      }
    }

    // Strip answers from questions before sending to client
    const secureQuestions = exam.questions.map((q: any) => ({
      id: q.id || q._id,
      questionText: q.questionText,
      optionA: q.optionA,
      optionB: q.optionB,
      optionC: q.optionC,
      optionD: q.optionD,
      marks: q.marks
    }));

    return res.json({
      _id: exam._id,
      title: exam.title,
      description: exam.description,
      duration: exam.duration,
      instructions: exam.instructions,
      questions: secureQuestions,
      attemptNumber: results.length + 1
    });
  } catch (error: any) {
    console.error(error);
    return res.status(500).json({ message: 'Server error starting exam', error: error.message });
  }
};

// Get single exam details (with correct answers, only for Admin)
export const getExamById = async (req: AuthRequest, res: Response) => {
  const id = req.params.id as string;
  try {
    const exam = await ExamRepo.findById(id);
    if (!exam) {
      return res.status(404).json({ message: 'Exam not found' });
    }
    return res.json(exam);
  } catch (error: any) {
    console.error(error);
    return res.status(500).json({ message: 'Server error retrieving exam details', error: error.message });
  }
};

// Admin operations
export const createExam = async (req: AuthRequest, res: Response) => {
  const { title, description, duration, passingMarks, category, difficulty, instructions, questions } = req.body;

  if (!title || !description || !duration || !passingMarks || !category || !instructions) {
    return res.status(400).json({ message: 'Please provide all required fields' });
  }

  try {
    const newExam = await ExamRepo.create({
      title,
      description,
      duration: Number(duration),
      passingMarks: Number(passingMarks),
      category,
      difficulty: difficulty || 'medium',
      instructions,
      questions: questions || []
    });
    return res.status(201).json(newExam);
  } catch (error: any) {
    console.error(error);
    return res.status(500).json({ message: 'Server error creating exam', error: error.message });
  }
};

export const updateExam = async (req: AuthRequest, res: Response) => {
  const id = req.params.id as string;
  try {
    const updated = await ExamRepo.update(id, req.body);
    if (!updated) {
      return res.status(404).json({ message: 'Exam not found' });
    }
    return res.json(updated);
  } catch (error: any) {
    console.error(error);
    return res.status(500).json({ message: 'Server error updating exam', error: error.message });
  }
};

export const deleteExam = async (req: AuthRequest, res: Response) => {
  const id = req.params.id as string;
  try {
    await ExamRepo.delete(id);
    return res.json({ message: 'Exam deleted successfully' });
  } catch (error: any) {
    console.error(error);
    return res.status(500).json({ message: 'Server error deleting exam', error: error.message });
  }
};

export const duplicateExam = async (req: AuthRequest, res: Response) => {
  const id = req.params.id as string;
  try {
    const exam = await ExamRepo.findById(id);
    if (!exam) {
      return res.status(404).json({ message: 'Exam not found' });
    }

    const duplicatedExam = await ExamRepo.create({
      title: `${exam.title} (Copy)`,
      description: exam.description,
      duration: exam.duration,
      passingMarks: exam.passingMarks,
      category: exam.category,
      difficulty: exam.difficulty,
      instructions: exam.instructions,
      status: 'active',
      questions: exam.questions.map((q: any) => ({
        questionText: q.questionText,
        optionA: q.optionA,
        optionB: q.optionB,
        optionC: q.optionC,
        optionD: q.optionD,
        correctAnswer: q.correctAnswer,
        marks: q.marks,
        explanation: q.explanation
      }))
    });

    return res.status(201).json(duplicatedExam);
  } catch (error: any) {
    console.error(error);
    return res.status(500).json({ message: 'Server error duplicating exam', error: error.message });
  }
};

export const archiveExam = async (req: AuthRequest, res: Response) => {
  const id = req.params.id as string;
  try {
    const exam = await ExamRepo.findById(id);
    if (!exam) {
      return res.status(404).json({ message: 'Exam not found' });
    }

    const status = exam.status === 'active' ? 'archived' : 'active';
    const updated = await ExamRepo.update(id, { status });

    return res.json(updated);
  } catch (error: any) {
    console.error(error);
    return res.status(500).json({ message: 'Server error changing status', error: error.message });
  }
};
