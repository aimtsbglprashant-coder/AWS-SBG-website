import mongoose from 'mongoose';

let bucket = null;

export const connectDB = async (uri) => {
  const mongoURI = uri || process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/aws_sbg_aimt';
  try {
    const conn = await mongoose.connect(mongoURI, {
      serverSelectionTimeoutMS: 10000
    });
    console.log(`[MongoDB] AWS SBG AIMT Connected: ${conn.connection.host}/${conn.connection.name}`);
    
    // Initialize GridFS bucket for persistent PDF certificates
    bucket = new mongoose.mongo.GridFSBucket(conn.connection.db, {
      bucketName: 'certificates'
    });
    console.log('[GridFS] certificates bucket initialized for AWS SBG');
    return conn;
  } catch (error) {
    console.error(`[MongoDB] Connection error: ${error.message}`);
    throw error;
  }
};

export const getGridFSBucket = () => {
  if (!bucket) {
    if (mongoose.connection && mongoose.connection.db) {
      bucket = new mongoose.mongo.GridFSBucket(mongoose.connection.db, {
        bucketName: 'certificates'
      });
      return bucket;
    }
    throw new Error('GridFS Bucket is not initialized. Database not connected.');
  }
  return bucket;
};
