import dotenv from 'dotenv';
dotenv.config();

import app from './app.js';
import { connectDB } from './config/db.js';
import { startRagAutoSync } from './services/ragAutoSync.js';

const PORT = process.env.PORT || 5050;

const startServer = async () => {
  try {
    await connectDB();
    startRagAutoSync();
    app.listen(PORT, () => {
      console.log(`====================================================`);
      console.log(`🚀 AWS STUDENT BUILDER GROUP (AIMT) SERVER LIVE ON: ${PORT}`);
      console.log(`   Health: http://localhost:${PORT}/health`);
      console.log(`   Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`====================================================`);
    });
  } catch (error) {
    console.error('Fatal Server Boot Error:', error.message);
    process.exit(1);
  }
};

startServer();