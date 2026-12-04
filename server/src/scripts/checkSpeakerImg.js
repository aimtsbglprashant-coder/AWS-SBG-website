import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

async function run() {
  await mongoose.connect(process.env.MONGODB_URI || process.env.MONGO_URI);
  const evt = await mongoose.connection.db.collection('events').findOne(
    { title: 'AWS Cloud Quest Webinar' },
    { projection: { speakerName: 1, speakerImage: 1 } }
  );
  console.log('DB speakerImage length:', evt?.speakerImage ? evt.speakerImage.length : 0);
  console.log('DB speakerImage preview:', evt?.speakerImage ? evt.speakerImage.slice(0, 60) : 'EMPTY');

  const publicDir = path.resolve(__dirname, '../../../client/public');
  console.log('Files in client/public:', fs.existsSync(publicDir) ? fs.readdirSync(publicDir) : 'NO DIR');
  await mongoose.disconnect();
}

run().catch(console.error);
