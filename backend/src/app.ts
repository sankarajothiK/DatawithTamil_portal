import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { connectDB } from './config/db';
import apiRoutes from './routes/api';

// Load environmental variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS for frontend requests
app.use(cors({
  origin: '*', // Allow all origins for testing/development simplicity
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Body parser middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// Serve static assets if needed (e.g. uploaded files or logos)
app.use('/public', express.static(path.join(__dirname, '../public')));

// Connect to Database
connectDB().then(() => {
  // Mount API Routes
  app.use('/api', apiRoutes);

  // Default Route
  app.get('/', (req, res) => {
    res.json({ message: 'Welcome to the Data with Tamil Exam Portal API' });
  });

  // Start Express Server
  app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
  });
}).catch(err => {
  console.error('Failed to initialize application:', err);
});
