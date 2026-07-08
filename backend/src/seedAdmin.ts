import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';

// Load env variables
dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI;
const localDbDir = path.join(__dirname, '../../local_db');

const adminEmail = 'admin@datawithtamil.com';
const adminPassword = 'AdminPassword123';
const adminName = 'Data With Tamil Admin';
const adminMobile = '9876543210';

async function seed() {
  const hashedPassword = await bcrypt.hash(adminPassword, 10);
  const adminData = {
    name: adminName,
    email: adminEmail,
    mobile: adminMobile,
    password: hashedPassword,
    role: 'admin',
    createdAt: new Date()
  };

  // 1. Seed Local File Database (Fallback)
  try {
    if (!fs.existsSync(localDbDir)) {
      fs.mkdirSync(localDbDir, { recursive: true });
    }
    const localUsersPath = path.join(localDbDir, 'users.json');
    let localUsers: any[] = [];
    if (fs.existsSync(localUsersPath)) {
      localUsers = JSON.parse(fs.readFileSync(localUsersPath, 'utf8') || '[]');
    }

    // Filter out existing admin
    localUsers = localUsers.filter((u: any) => u.email.toLowerCase() !== adminEmail.toLowerCase());
    
    localUsers.push({
      ...adminData,
      id: 'admin_local_id',
      _id: 'admin_local_id'
    });

    fs.writeFileSync(localUsersPath, JSON.stringify(localUsers, null, 2));
    console.log('✅ Local file database seeded with Admin credentials.');
  } catch (err) {
    console.error('Error seeding local database:', err);
  }

  // 2. Seed MongoDB Atlas Database
  if (!MONGODB_URI) {
    console.log('⚠️ MONGODB_URI not defined in .env. Skipping MongoDB Atlas seeding.');
    process.exit(0);
  }

  try {
    console.log('Connecting to MongoDB Atlas...');
    await mongoose.connect(MONGODB_URI);
    console.log('Connected successfully.');

    const UserSchema = new mongoose.Schema({
      name: { type: String, required: true },
      email: { type: String, required: true, unique: true },
      mobile: { type: String, required: true },
      password: { type: String, required: true },
      role: { type: String, enum: ['learner', 'admin'], default: 'learner' },
      createdAt: { type: Date, default: Date.now }
    });

    const User = mongoose.models.User || mongoose.model('User', UserSchema);

    // Remove existing admin if present to avoid unique duplicate key error
    await User.deleteOne({ email: adminEmail });

    // Insert new admin
    const newAdmin = new User(adminData);
    await newAdmin.save();

    console.log('✅ MongoDB Atlas seeded with Admin credentials successfully.');
    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('❌ MongoDB Atlas seeding failed:', error);
    process.exit(1);
  }
}

seed();
