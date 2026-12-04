import path from 'path';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { fileURLToPath } from 'url';
import { Event } from '../models/Event.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const updatePayload = {
  "title": "AWS Cloud Quest Webinar",
  "description": "# Cloud Quest: The First Step into AWS\n\nYour journey into the world of Cloud Computing starts here!\nCurious about Cloud Computing and want to explore how Amazon Web Services (AWS) powers today's digital world?\nJoin us for Cloud Quest: The First Step into AWS, an interactive, beginner-friendly session designed to introduce students and aspiring technology enthusiasts to the fundamentals of AWS and the possibilities of building with cloud technologies.\nOrganized by the AWS Student Builder Group at Ambalika Institute of Management and Technology, this session will help beginners understand cloud computing, explore the AWS ecosystem, and see how cloud technologies are used to build real-world applications.\n\n### What You'll Learn\n\nDuring this session, we'll explore:\n\nIntroduction to Cloud Computing: Understand cloud computing, its importance, and how it works.\nGetting Started with AWS: Discover AWS and its role in powering modern applications and businesses.\nAWS Core Fundamentals: Get introduced to essential AWS concepts, services, and infrastructure.\nReal-World Applications: Explore how AWS is used across different industries and technology domains.\nYour AWS Learning Journey: Discover resources and opportunities to continue learning and building with AWS.\n### Who Should Attend?\n\nThis session is especially for:\n\nStudents who are new to Cloud Computing.\nBeginners interested in exploring AWS.\nAspiring developers and technology enthusiasts.\nAnyone looking to understand how cloud technologies are shaping the future.\nNo prior AWS knowledge or experience is required. Just bring your curiosity and willingness to learn!\n\n### What to Expect\n\nBeginner-friendly explanations of AWS fundamentals.\nInsights and practical guidance from our invited AWS speaker.\nReal-world customer experiences and industry insights.\nA live demonstration of building a website using AWS.\nInteractive discussions and audience participation.\nDedicated Q&A session to clarify your questions.\nAn introduction to the AWS learning and community ecosystem.",
  "eventDate": "2026-11-26T00:00:00.000Z",
  "startTime": "9:30 pm",
  "endTime": "10:30 pm",
  "eventMode": "Online",
  "venue": "Google Meet(ree-mxgk-ruv)",
  "speakerName": "Mr. Jaineet Deora",
  "speakerDesignation": "Jaineet Deora is a Cloud Support Engineer at Amazon Web Services (AWS) in Gurugram, where he works with customers across the Media and Content Delivery ecosystem: Amazon CloudFront, Amazon S3, AWS Elemental MediaLive and MediaConvert, and Amazon SES. He helps teams troubleshoot critical issues during live video streaming events and designs reliable, cost-efficient ways to deliver content to users around the world.   AWS Support Engineering recognized him as a Subject Matter Expert for Amazon Simple Email Service (SES), and he won the Q3 2026 All Rounder Award in the Storage and Content Delivery domain.   He holds five AWS certifications: Solutions Architect – Associate, Developer – Associate, AI Practitioner, Generative AI Developer – Professional and AI Business Strategist.  Jaineet earned his BTech in Information Technology from Dhirubhai Ambani University (DA-IICT) in 2024. He worked as a software engineer before joining AWS in 2025. In this session he shares what he’s learned from real customer cases, and builds a live website on AWS together with the students.",
  "speakerImage": "https://drive.google.com/file/d/1_q0ozrNapSoZBrWpUikBXCZB2KDkAuH7/view?usp=drive_link",
  "coverImage": "https://drive.google.com/file/d/1C1OG69F1nwK6E4mIsvVORV4SHkE4hUzP/view?usp=drive_link",
  "meetupRegistrationUrl": "https://www.meetup.com/aws-sbg-at-ambalika-institute-of-management-and-technology/events/317569023/?eventOrigin=group_past_events",
  "topics": [
    "Introduction to Cloud Computing: Understand cloud computing, its importance, and how it works.",
    "Getting Started with AWS: Discover AWS and its role in powering modern applications and businesses.",
    "AWS Core Fundamentals: Get introduced to essential AWS concepts, services, and infrastructure.",
    "Real-World Applications: Explore how AWS is used across different industries and technology domains.",
    "Your AWS Learning Journey: Discover resources and opportunities to continue learning and building with AWS."
  ],
  "learningOutcomes": [
    "Beginner-friendly explanations of AWS fundamentals.",
    "Insights and practical guidance from our invited AWS speaker.",
    "Real-world customer experiences and industry insights.",
    "A live demonstration of building a website using AWS.",
    "Interactive discussions and audience participation.",
    "Dedicated Q&A session to clarify your questions.",
    "Dedicated Q&A session to clarify your questions."
  ]
};

async function run() {
  try {
    const mongoUri = process.env.MONGODB_URI || process.env.MONGO_URI;
    if (!mongoUri) {
      throw new Error('MONGODB_URI is missing in server/.env');
    }

    await mongoose.connect(mongoUri);
    console.log('Connected to MongoDB');

    if (updatePayload.eventDate) {
      updatePayload.eventDate = new Date(updatePayload.eventDate);
    }

    const updatedEvent = await Event.findOneAndUpdate(
      { title: 'AWS Cloud Quest Webinar' },
      { $set: updatePayload },
      { new: true, runValidators: true }
    );

    if (!updatedEvent) {
      console.error('ERROR: Event "AWS Cloud Quest Webinar" not found in database.');
      process.exit(1);
    }

    console.log('Successfully updated Event 1:', updatedEvent.title);
    console.log('Updated Fields:', Object.keys(updatePayload).join(', '));
    await mongoose.disconnect();
  } catch (err) {
    console.error('Update failed:', err);
    process.exit(1);
  }
}

run();
