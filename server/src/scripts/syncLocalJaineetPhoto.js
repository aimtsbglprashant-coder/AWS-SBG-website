import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

async function run() {
  const publicDir = path.resolve(__dirname, '../../../client/public');
  const localPhotoPath = path.join(publicDir, 'Jaineet Deora.jpeg');

  if (!fs.existsSync(localPhotoPath)) {
    throw new Error(`Local file nahi mili: ${localPhotoPath}`);
  }

  const buf = fs.readFileSync(localPhotoPath);
  const dataUrl = `data:image/jpeg;base64,${buf.toString('base64')}`;

  await mongoose.connect(process.env.MONGODB_URI || process.env.MONGO_URI);
  const eventsCol = mongoose.connection.db.collection('events');

  const res = await eventsCol.updateMany(
    {
      $or: [
        { title: 'AWS Cloud Quest Webinar' },
        { speakerName: /jaineet deora/i },
      ],
    },
    {
      $set: {
        speakerImage: dataUrl,
      },
    }
  );

  console.log(`Local photo size : ${Math.round(buf.length / 1024)} KB`);
  console.log(`DB Matched       : ${res.matchedCount}`);
  console.log(`DB Modified      : ${res.modifiedCount}`);

  await mongoose.disconnect();
}

run().catch((err) => {
  console.error('Error:', err);
  process.exit(1);
});
