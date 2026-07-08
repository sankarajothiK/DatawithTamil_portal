import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';

const localDbDir = path.join(__dirname, '../../local_db');
if (!fs.existsSync(localDbDir)) {
  fs.mkdirSync(localDbDir, { recursive: true });
}

export let isLocalDb = false;

// Simple file-based local JSON DB for robust failover
export const localDb = {
  read: (collection: string): any[] => {
    const filePath = path.join(localDbDir, `${collection}.json`);
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, JSON.stringify([]));
      return [];
    }
    try {
      const data = fs.readFileSync(filePath, 'utf8');
      return JSON.parse(data);
    } catch {
      return [];
    }
  },
  write: (collection: string, data: any[]): void => {
    const filePath = path.join(localDbDir, `${collection}.json`);
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
  }
};

export const connectDB = async () => {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.warn('⚠️ MONGODB_URI not found in env. Falling back to local file-based database.');
    isLocalDb = true;
    return;
  }

  try {
    mongoose.set('strictQuery', false);
    await mongoose.connect(uri);
    console.log('✅ Connected to MongoDB Atlas successfully.');
  } catch (error) {
    console.error('❌ MongoDB Connection Error:', error);
    console.warn('⚠️ Falling back to local file-based database due to connection failure.');
    isLocalDb = true;
  }
};
