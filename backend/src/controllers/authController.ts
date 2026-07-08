import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { UserRepo, ResultRepo } from '../models/dbService';
import { AuthRequest } from '../middleware/auth';

const generateToken = (id: string) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'super_secret_jwt_key_data_with_tamil_portal_12345', {
    expiresIn: '30d'
  });
};

export const register = async (req: Request, res: Response) => {
  const { name, email, mobile, password } = req.body;

  if (!name || !email || !mobile || !password) {
    return res.status(400).json({ message: 'All fields are required' });
  }

  try {
    const userExists = await UserRepo.findByEmail(email);
    if (userExists) {
      return res.status(400).json({ message: 'User already exists with this email' });
    }

    // Determine if this is the first user; if so, make them admin for ease of setup
    const allUsers = await UserRepo.findAll();
    const role = allUsers.length === 0 ? 'admin' : 'learner';

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await UserRepo.create({
      name,
      email,
      mobile,
      password: hashedPassword,
      role
    });

    return res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      mobile: user.mobile,
      role: user.role,
      token: generateToken(user._id)
    });
  } catch (error: any) {
    console.error(error);
    return res.status(500).json({ message: 'Server error during registration', error: error.message });
  }
};

export const login = async (req: Request, res: Response) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required' });
  }

  try {
    const user = await UserRepo.findByEmail(email);
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    return res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      mobile: user.mobile,
      role: user.role,
      token: generateToken(user._id)
    });
  } catch (error: any) {
    console.error(error);
    return res.status(500).json({ message: 'Server error during login', error: error.message });
  }
};

export const getProfile = async (req: AuthRequest, res: Response) => {
  if (req.user) {
    return res.json({
      _id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      mobile: req.user.mobile,
      role: req.user.role
    });
  }
  return res.status(404).json({ message: 'User not found' });
};

// Admin operations
export const getLearners = async (req: AuthRequest, res: Response) => {
  try {
    const allUsers = await UserRepo.findAll();
    const learners = allUsers.filter((u: any) => u.role === 'learner');

    // Attach exam summary to each learner
    const results = await ResultRepo.findAll();
    const learnersWithResults = learners.map((l: any) => {
      const userResults = results.filter((r: any) => r.userId === l._id);
      return {
        _id: l._id,
        name: l.name,
        email: l.email,
        mobile: l.mobile,
        createdAt: l.createdAt,
        totalAttempts: userResults.length,
        passedAttempts: userResults.filter((r: any) => r.passed).length,
        bestScore: userResults.length > 0 ? Math.max(...userResults.map((r: any) => r.score)) : 0
      };
    });

    return res.json(learnersWithResults);
  } catch (error: any) {
    console.error(error);
    return res.status(500).json({ message: 'Server error retrieving learners', error: error.message });
  }
};

export const deleteLearner = async (req: AuthRequest, res: Response) => {
  const id = req.params.id as string;
  try {
    const user = await UserRepo.findById(id);
    if (!user) {
      return res.status(404).json({ message: 'Learner not found' });
    }
    await UserRepo.delete(id);
    return res.json({ message: 'Learner account deleted successfully' });
  } catch (error: any) {
    console.error(error);
    return res.status(500).json({ message: 'Server error deleting learner', error: error.message });
  }
};
