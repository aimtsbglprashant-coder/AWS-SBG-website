import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

async function run() {
  const publicDir = path.resolve(__dirname, '../../../client/public');
  const files = fs.readdirSync(publicDir);

  const coverFile = files.find((f) => f.toLowerCase().startsWith('cloud quest'));
  const speakerFile = files.find((f) => f.toLowerCase().startsWith('jaineet deora'));

  if (!coverFile || !speakerFile) {
    console.error('Images nahi mili client/public mein:', { coverFile, speakerFile });
    process.exit(1);
  }

  const uri = process.env.MONGODB_URI || process.env.MONGO_URI;
  await mongoose.connect(uri);

  await mongoose.connection.db.collection('events').updateOne(
    { title: 'AWS Cloud Quest Webinar' },
    {
      $set: {
        coverImage: `/${coverFile}`,
        speakerImage: `/${speakerFile}`,
      },
    }
  );

  console.log('Updated successfully!');
  console.log('coverImage   ->', `/${coverFile}`);
  console.log('speakerImage ->', `/${speakerFile}`);

  await mongoose.disconnect();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
