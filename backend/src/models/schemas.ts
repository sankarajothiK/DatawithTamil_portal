import mongoose, { Schema } from 'mongoose';

// User Schema
export const UserSchema = new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  mobile: { type: String, required: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['learner', 'admin'], default: 'learner' },
  createdAt: { type: Date, default: Date.now }
});

export const UserModel = mongoose.model('User', UserSchema);

// Question Schema (Embedded in Exam)
export const QuestionSchema = new Schema({
  id: { type: String, required: true },
  questionText: { type: String, required: true },
  optionA: { type: String, required: true },
  optionB: { type: String, required: true },
  optionC: { type: String, required: true },
  optionD: { type: String, required: true },
  correctAnswer: { type: String, enum: ['A', 'B', 'C', 'D'], required: true },
  marks: { type: Number, default: 1 },
  explanation: { type: String }
});

// Exam Schema
export const ExamSchema = new Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  duration: { type: Number, required: true }, // in minutes
  passingMarks: { type: Number, required: true },
  category: { type: String, required: true },
  difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium' },
  instructions: { type: String, required: true },
  status: { type: String, enum: ['active', 'archived'], default: 'active' },
  questions: [QuestionSchema],
  createdAt: { type: Date, default: Date.now }
});

export const ExamModel = mongoose.model('Exam', ExamSchema);

// Result Schema
export const ResultSchema = new Schema({
  userId: { type: String, required: true },
  userName: { type: String, required: true },
  examId: { type: String, required: true },
  examTitle: { type: String, required: true },
  attemptNumber: { type: Number, required: true },
  score: { type: Number, required: true },
  totalMarks: { type: Number, required: true },
  correctCount: { type: Number, required: true },
  wrongCount: { type: Number, required: true },
  unansweredCount: { type: Number, required: true },
  percentage: { type: Number, required: true },
  passed: { type: Boolean, required: true },
  timeTaken: { type: Number, required: true }, // in seconds
  date: { type: Date, default: Date.now },
  certificateNumber: { type: String, required: true, unique: true }
});

export const ResultModel = mongoose.model('Result', ResultSchema);
