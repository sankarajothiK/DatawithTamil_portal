import { isLocalDb, localDb } from '../config/db';
import { UserModel, ExamModel, ResultModel } from './schemas';

// Helper to generate IDs for local database
const generateId = () => Math.random().toString(36).substr(2, 9);

// User Repository
export const UserRepo = {
  async findByEmail(email: string) {
    if (isLocalDb) {
      const users = localDb.read('users');
      return users.find((u: any) => u.email.toLowerCase() === email.toLowerCase()) || null;
    }
    return UserModel.findOne({ email });
  },

  async findById(id: string) {
    if (isLocalDb) {
      const users = localDb.read('users');
      const user = users.find((u: any) => u.id === id || u._id === id);
      return user ? { ...user, _id: user.id || user._id } : null;
    }
    return UserModel.findById(id);
  },

  async create(userData: any) {
    if (isLocalDb) {
      const users = localDb.read('users');
      const newUser = {
        ...userData,
        id: generateId(),
        _id: '',
        createdAt: new Date()
      };
      newUser._id = newUser.id;
      users.push(newUser);
      localDb.write('users', users);
      return newUser;
    }
    return UserModel.create(userData);
  },

  async findAll() {
    if (isLocalDb) {
      return localDb.read('users').map(u => ({ ...u, _id: u.id || u._id }));
    }
    return UserModel.find();
  },

  async delete(id: string) {
    if (isLocalDb) {
      const users = localDb.read('users');
      const filtered = users.filter((u: any) => u.id !== id && u._id !== id);
      localDb.write('users', filtered);
      return true;
    }
    return UserModel.findByIdAndDelete(id);
  }
};

// Exam Repository
export const ExamRepo = {
  async findAll() {
    if (isLocalDb) {
      return localDb.read('exams').map(e => ({ ...e, _id: e.id || e._id }));
    }
    return ExamModel.find();
  },

  async findById(id: string) {
    if (isLocalDb) {
      const exams = localDb.read('exams');
      const exam = exams.find((e: any) => e.id === id || e._id === id);
      return exam ? { ...exam, _id: exam.id || exam._id } : null;
    }
    return ExamModel.findById(id);
  },

  async create(examData: any) {
    const formattedQuestions = (examData.questions || []).map((q: any) => ({
      ...q,
      id: q.id || q._id || generateId()
    }));
    const finalData = { ...examData, questions: formattedQuestions };

    if (isLocalDb) {
      const exams = localDb.read('exams');
      const newExam = {
        ...finalData,
        id: generateId(),
        _id: '',
        createdAt: new Date()
      };
      newExam._id = newExam.id;
      exams.push(newExam);
      localDb.write('exams', exams);
      return newExam;
    }
    return ExamModel.create(finalData);
  },

  async update(id: string, examData: any) {
    const formattedQuestions = examData.questions 
      ? examData.questions.map((q: any) => ({
          ...q,
          id: q.id || q._id || generateId()
        }))
      : undefined;

    const finalData = formattedQuestions 
      ? { ...examData, questions: formattedQuestions }
      : examData;

    if (isLocalDb) {
      const exams = localDb.read('exams');
      const idx = exams.findIndex((e: any) => e.id === id || e._id === id);
      if (idx === -1) return null;
      exams[idx] = {
        ...exams[idx],
        ...finalData
      };
      localDb.write('exams', exams);
      return exams[idx];
    }
    return ExamModel.findByIdAndUpdate(id, finalData, { new: true });
  },

  async delete(id: string) {
    if (isLocalDb) {
      const exams = localDb.read('exams');
      const filtered = exams.filter((e: any) => e.id !== id && e._id !== id);
      localDb.write('exams', filtered);
      return true;
    }
    return ExamModel.findByIdAndDelete(id);
  }
};

// Result Repository
export const ResultRepo = {
  async findAll() {
    if (isLocalDb) {
      return localDb.read('results').map(r => ({ ...r, _id: r.id || r._id }));
    }
    return ResultModel.find();
  },

  async findByUser(userId: string) {
    if (isLocalDb) {
      const results = localDb.read('results');
      return results
        .filter((r: any) => r.userId === userId)
        .map(r => ({ ...r, _id: r.id || r._id }));
    }
    return ResultModel.find({ userId });
  },

  async findByExam(examId: string) {
    if (isLocalDb) {
      const results = localDb.read('results');
      return results
        .filter((r: any) => r.examId === examId)
        .map(r => ({ ...r, _id: r.id || r._id }));
    }
    return ResultModel.find({ examId });
  },

  async findByUserAndExam(userId: string, examId: string) {
    if (isLocalDb) {
      const results = localDb.read('results');
      return results
        .filter((r: any) => r.userId === userId && r.examId === examId)
        .map(r => ({ ...r, _id: r.id || r._id }));
    }
    return ResultModel.find({ userId, examId });
  },

  async create(resultData: any) {
    if (isLocalDb) {
      const results = localDb.read('results');
      const newResult = {
        ...resultData,
        id: generateId(),
        _id: '',
        date: new Date()
      };
      newResult._id = newResult.id;
      results.push(newResult);
      localDb.write('results', results);
      return newResult;
    }
    return ResultModel.create(resultData);
  }
};
