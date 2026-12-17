import dotenv from 'dotenv';
dotenv.config();

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import AdmZip from 'adm-zip';

import { connectDB } from '../config/db.js';
import { Admin } from '../models/Admin.js';
import { Event } from '../models/Event.js';
import { EventRegistration } from '../models/EventRegistration.js';
import { Attendance } from '../models/Attendance.js';
import { Certificate } from '../models/Certificate.js';
import { TeamMember } from '../models/TeamMember.js';
import { Achievement } from '../models/Achievement.js';
import { GalleryAlbum, GalleryImage } from '../models/Gallery.js';
import { WebsiteSettings } from '../models/WebsiteSettings.js';
import { Quiz } from '../models/Quiz.js';
import { QuizAttempt } from '../models/QuizAttempt.js';
import { storageService } from '../services/storageService.js';
import { qrAttendanceService } from '../services/qrAttendanceService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function generatePDFBuffer(participantName, eventTitle, certificateType, rollNumber, issueDateStr) {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([842, 595]);
  const fontHelveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontHelvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontTimesBold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);

  // Background tint
  page.drawRectangle({
    x: 0,
    y: 0,
    width: 842,
    height: 595,
    color: rgb(1.0, 0.996, 0.98),
  });

  // Neo-brutalist border
  page.drawRectangle({
    x: 20,
    y: 20,
    width: 802,
    height: 555,
    borderWidth: 4,
    borderColor: rgb(0.09, 0.07, 0.12),
    color: rgb(1.0, 1.0, 1.0),
  });

  // Corner Accents
  page.drawRectangle({
    x: 28,
    y: 535,
    width: 44,
    height: 32,
    color: rgb(0.717, 1.0, 0.149), // Lime
    borderWidth: 2,
    borderColor: rgb(0.09, 0.07, 0.12),
  });

  page.drawRectangle({
    x: 770,
    y: 28,
    width: 44,
    height: 32,
    color: rgb(0.388, 0.145, 0.91), // Purple
    borderWidth: 2,
    borderColor: rgb(0.09, 0.07, 0.12),
  });

  // Top Badge Header
  const orgText = "AWS STUDENT BUILDER GROUP • AMBALIKA INSTITUTE OF MANAGEMENT & TECHNOLOGY (AIMT)";
  page.drawText(orgText, {
    x: 130,
    y: 520,
    size: 10,
    font: fontHelveticaBold,
    color: rgb(0.388, 0.145, 0.91),
  });

  // Heading
  const headerText = `CERTIFICATE OF ${certificateType.toUpperCase()}`;
  page.drawText(headerText, {
    x: 180,
    y: 450,
    size: 28,
    font: fontHelveticaBold,
    color: rgb(0.09, 0.07, 0.12),
  });

  page.drawText("THIS CERTIFICATE IS PROUDLY PRESENTED TO", {
    x: 250,
    y: 395,
    size: 12,
    font: fontHelveticaBold,
    color: rgb(0.42, 0.40, 0.46),
  });

  // Participant Name
  page.drawText(participantName, {
    x: 220,
    y: 335,
    size: 34,
    font: fontTimesBold,
    color: rgb(0.388, 0.145, 0.91),
  });

  page.drawLine({
    start: { x: 210, y: 320 },
    end: { x: 630, y: 320 },
    thickness: 3,
    color: rgb(0.717, 1.0, 0.149),
  });

  // Narrative
  const narrative = `for active and successful participation in ${eventTitle}, mastering foundational`;
  const narrative2 = `AWS Cloud services, architecture concepts, and demonstrating practical builder skills.`;
  page.drawText(narrative, {
    x: 150,
    y: 275,
    size: 13,
    font: fontHelvetica,
    color: rgb(0.15, 0.15, 0.15),
  });
  page.drawText(narrative2, {
    x: 170,
    y: 255,
    size: 13,
    font: fontHelvetica,
    color: rgb(0.15, 0.15, 0.15),
  });

  // Footer Box
  page.drawRectangle({
    x: 60,
    y: 70,
    width: 722,
    height: 100,
    color: rgb(0.97, 0.97, 0.98),
    borderWidth: 2,
    borderColor: rgb(0.09, 0.07, 0.12),
  });

  page.drawText(`Roll Number: ${rollNumber}`, {
    x: 90,
    y: 135,
    size: 12,
    font: fontHelveticaBold,
    color: rgb(0.09, 0.07, 0.12),
  });

  page.drawText(`Date of Issue: ${issueDateStr}`, {
    x: 90,
    y: 110,
    size: 11,
    font: fontHelvetica,
    color: rgb(0.35, 0.35, 0.35),
  });

  page.drawText(`Platform: AWS SBG AIMT Integrated Credential Engine`, {
    x: 90,
    y: 88,
    size: 10,
    font: fontHelvetica,
    color: rgb(0.5, 0.5, 0.5),
  });

  // Seal
  page.drawRectangle({
    x: 610,
    y: 85,
    width: 140,
    height: 70,
    color: rgb(1.0, 0.827, 0.16),
    borderWidth: 2,
    borderColor: rgb(0.09, 0.07, 0.12),
  });

  page.drawText("OFFICIAL SEAL", {
    x: 625,
    y: 130,
    size: 11,
    font: fontHelveticaBold,
    color: rgb(0.09, 0.07, 0.12),
  });

  page.drawText("VERIFIED CREDENTIAL", {
    x: 618,
    y: 105,
    size: 9,
    font: fontHelveticaBold,
    color: rgb(0.388, 0.145, 0.91),
  });

  const pdfBytes = await pdfDoc.save();
  return Buffer.from(pdfBytes);
}

async function runSeed() {
  console.log('--- STARTING AWS SBG AIMT SEED PROCESS ---');
  await connectDB();

  // 1. Admin Account Check (never seed hardcoded/default credentials)
  const adminCount = await Admin.countDocuments();
  let admin = await Admin.findOne().sort({ createdAt: 1 });
  if (adminCount === 0 && process.env.SEED_ADMIN_EMAIL && process.env.SEED_ADMIN_PASSWORD) {
    admin = await Admin.create({
      name: process.env.SEED_ADMIN_NAME || 'AWS SBG Lead Administrator',
      email: process.env.SEED_ADMIN_EMAIL.toLowerCase().trim(),
      password: process.env.SEED_ADMIN_PASSWORD,
      role: 'superadmin'
    });
    console.log(`[Seed] Superadmin provisioned: ${admin.email}`);
  } else if (admin) {
    console.log(`[Seed] Using existing administrator account: ${admin.email}`);
  } else {
    console.log('[Seed] No administrator exists. Run "node src/scripts/provisionAdmin.js <email> <strong-password>" to create one.');
  }

  // 2. Default Website Settings
  let settings = await WebsiteSettings.findOne();
  if (!settings) {
    settings = await WebsiteSettings.create({
      organizationName: 'AWS Student Builder Group',
      institutionName: 'Ambalika Institute of Management & Technology (AIMT), Lucknow',
      heroHeadline: 'BUILD YOUR FUTURE IN THE CLOUD.',
      heroSubheadline: 'Learn AWS. Explore Cloud Technologies. Build Real-World Solutions. Grow Together.',
      aboutText: 'AWS Student Builder Group at Ambalika Institute of Management & Technology (AIMT), Lucknow, is a student-led technical community focused on AWS technologies, Cloud Computing, Artificial Intelligence, Cloud Security, Business Analytics, technical workshops, practical learning and student development.',
      contactEmail: 'aws.sbg@ambalika.co.in',
      contactPhone: '+91 522 281 7600',
      campusAddress: 'Mohanlalganj, Raebareli Road, Lucknow, Uttar Pradesh 226301, India',
      socialLinks: {
        meetup: 'https://www.meetup.com/aws-student-builder-group-aimt/',
        linkedin: 'https://www.linkedin.com/company/aws-sbg-aimt/',
        twitter: 'https://twitter.com/awssbg_aimt',
        instagram: 'https://instagram.com/awssbg.aimt',
        github: 'https://github.com/awssbg-aimt'
      }
    });
    console.log('[Seed] Website settings initialized.');
  }

  // 3. Clear & Populate Initial Events
  const eventsCount = await Event.countDocuments();
  if (eventsCount === 0) {
    console.log('[Seed] Seeding verified events...');

    // REQUIRED FEATURED EVENT: Cloud Quest – The First Step into AWS (26 Nov 2026 -> Completed)
    const event1 = await Event.create({
      title: 'Cloud Quest – The First Step into AWS',
      slug: 'cloud-quest-the-first-step-into-aws',
      description: 'Hands-on immersive introductory session into the Amazon Web Services ecosystem. Covering real-world cloud architectures, compute, storage, security, and live demonstration of hosting a modern web application.',
      eventDate: new Date('2026-11-26T11:00:00.000Z'), // Past event
      startTime: '11:00 AM',
      endTime: '01:00 PM',
      eventMode: 'Online',
      venue: 'Google Meet',
      coverImage: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800&auto=format&fit=crop&q=80',
      speakerName: 'Jaineet Deora',
      speakerDesignation: 'Cloud Support Engineer, AWS',
      speakerImage: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80',
      topics: [
        'Introduction to Cloud Computing & AWS Global Infrastructure',
        'Core Compute & Serverless: EC2, AWS Lambda',
        'Storage & Databases: Amazon S3, Amazon RDS',
        'Identity & Access Management (IAM) Best Practices',
        'Introduction to Generative AI with Amazon Bedrock',
        'Live Demonstration: Deploying a Scalable Web App'
      ],
      learningOutcomes: [
        'Understand foundational cloud principles and shared responsibility model',
        'Learn how to architect cost-effective cloud services',
        'Gain practical insights directly from an AWS Cloud Support Engineer',
        'Qualify for official event E-Certificate verified through CertifyHub'
      ],
      meetupRegistrationUrl: 'https://www.meetup.com/aws-student-builder-group-aimt/events/cloud-quest-2026/',
      registrationStatus: 'closed',
      publicationStatus: 'published',
      createdBy: admin._id
    });
    await qrAttendanceService.generateEventQR(event1);

    // UPCOMING EVENT 1: GenAI & Bedrock
    const event2 = await Event.create({
      title: 'AWS GenAI DeepDive: Building Intelligent Agents with Amazon Bedrock',
      slug: 'aws-genai-deepdive-amazon-bedrock',
      description: 'Comprehensive hands-on workshop building autonomous generative AI applications, prompt engineering, and integrating Claude 3.5 & Titan foundation models on AWS.',
      eventDate: new Date('2026-12-15T10:00:00.000Z'), // Future upcoming
      startTime: '10:00 AM',
      endTime: '02:00 PM',
      eventMode: 'Hybrid',
      venue: 'Main Auditorium, AIMT Campus & Live Stream',
      coverImage: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=80',
      speakerName: 'Dr. Cloud Architect (Guest Specialist)',
      speakerDesignation: 'Principal Solutions Architect',
      topics: ['Foundation Models Overview', 'RAG Architecture on AWS', 'Amazon Bedrock Knowledge Bases', 'Security & Guardrails for AI'],
      learningOutcomes: ['Deploy a production GenAI chatbot on AWS', 'Understand fine-tuning vs retrieval-augmented generation'],
      meetupRegistrationUrl: 'https://www.meetup.com/aws-student-builder-group-aimt/events/genai-bedrock-2026/',
      registrationStatus: 'open',
      publicationStatus: 'published',
      createdBy: admin._id
    });
    await qrAttendanceService.generateEventQR(event2);

    // UPCOMING EVENT 2: Cloud Security
    const event3 = await Event.create({
      title: 'Zero Trust Cloud Security & Defense Masterclass',
      slug: 'zero-trust-cloud-security-masterclass',
      description: 'Master enterprise cloud security, penetration defense, AWS WAF, GuardDuty, and compliance standards for modern cloud infrastructures.',
      eventDate: new Date('2026-12-28T14:00:00.000Z'), // Future upcoming
      startTime: '02:00 PM',
      endTime: '04:30 PM',
      eventMode: 'Online',
      venue: 'Virtual Cloud Lab',
      coverImage: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=800&auto=format&fit=crop&q=80',
      speakerName: 'AWS Security Community Lead',
      speakerDesignation: 'Cloud Security Engineer',
      topics: ['AWS IAM Policies & Role Delegation', 'AWS KMS Encryption in Transit & Rest', 'Security Hub & CloudTrail Auditing'],
      learningOutcomes: ['Configure ironclad VPC architectures', 'Automate real-time security alerts'],
      meetupRegistrationUrl: 'https://www.meetup.com/aws-student-builder-group-aimt/events/security-masterclass-2026/',
      registrationStatus: 'open',
      publicationStatus: 'published',
      createdBy: admin._id
    });
    await qrAttendanceService.generateEventQR(event3);

    console.log('[Seed] Events created with QR codes.');
  }

  // 4. STRICT REQUIREMENT: TEAM PAGE - ONLY THREE POSITIONS
  const teamCount = await TeamMember.countDocuments();
  if (teamCount === 0) {
    console.log('[Seed] Initializing 3 Institutional Leadership Profiles...');
    await TeamMember.create([
      {
        name: 'Dr. Priya Verma',
        designation: 'Faculty Advisor',
        department: 'Department of Computer Science & Engineering, AIMT',
        biography: 'Guiding student builders at AIMT Lucknow in exploring cloud computing, serverless architectures, and AWS industry certifications.',
        profileImage: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80',
        linkedIn: 'https://www.linkedin.com/school/ambalika-institute-of-management-and-technology/',
        displayOrder: 1,
        isPublished: true
      },
      {
        name: 'Er. Abhishek Kumar',
        designation: 'Deputy HOD – CSE Department',
        department: 'Department of Computer Science & Engineering, AIMT',
        biography: 'Fostering academic excellence, practical lab engineering, and modern technical student community development at AIMT.',
        profileImage: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80',
        linkedIn: 'https://www.linkedin.com/school/ambalika-institute-of-management-and-technology/',
        displayOrder: 2,
        isPublished: true
      },
      {
        name: 'Prof. (Dr.) Rajesh Pathak',
        designation: 'HOD – CSE Department',
        department: 'Department of Computer Science & Engineering, AIMT',
        biography: 'Leading the Computer Science & Engineering department towards innovation, institutional industry tie-ups, and cloud enablement.',
        profileImage: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&auto=format&fit=crop&q=80',
        linkedIn: 'https://www.linkedin.com/school/ambalika-institute-of-management-and-technology/',
        displayOrder: 3,
        isPublished: true
      }
    ]);
    console.log('[Seed] 3 Leadership profiles created.');
  }

  // 8. Achievements
  const achCount = await Achievement.countDocuments();
  if (achCount === 0) {
    await Achievement.create([
      {
        title: 'Cloud Quest Inaugural Cohort Completed',
        description: 'Successfully hosted the flagship "Cloud Quest" introductory session with speaker Jaineet Deora (AWS Cloud Support Engineer), introducing 100+ learners to AWS core services.',
        date: new Date('2026-11-26'),
        category: 'Event Achievements',
        image: 'https://images.unsplash.com/photo-1523580494863-6f3031224c94?w=800&auto=format&fit=crop&q=80',
        featured: true,
        isPublished: true
      },
      {
        title: 'Institutional Technical Community Recognition',
        description: 'Recognized as the premier cloud computing student chapter at Ambalika Institute of Management & Technology (AIMT), Lucknow.',
        date: new Date('2026-10-15'),
        category: 'Community Milestones',
        image: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=800&auto=format&fit=crop&q=80',
        featured: true,
        isPublished: true
      },
      {
        title: 'AIMT Cloud Innovation Challenge',
        description: 'Student builders completed practical architectural deployments across Amazon EC2, Lambda, and S3 with zero infrastructure downtime.',
        date: new Date('2026-09-20'),
        category: 'Technical Recognitions',
        image: 'https://images.unsplash.com/photo-1531482615713-2afd69097998?w=800&auto=format&fit=crop&q=80',
        featured: false,
        isPublished: true
      }
    ]);
    console.log('[Seed] Achievements initialized.');
  }

  // 9. Gallery Albums & Photos
  const galCount = await GalleryAlbum.countDocuments();
  if (galCount === 0) {
    const album1 = await GalleryAlbum.create({
      title: 'Cloud Quest 2026 Live Session',
      description: 'Glimpses and moments from the Cloud Quest workshop conducted by Jaineet Deora, Cloud Support Engineer at AWS.',
      coverImage: 'https://images.unsplash.com/photo-1515187029135-18ee286d815b?w=800&auto=format&fit=crop&q=80',
      category: 'Workshop',
      imageCount: 3,
      isPublished: true
    });

    await GalleryImage.create([
      {
        albumId: album1._id,
        title: 'Keynote & Architecture Overview',
        caption: 'Explaining AWS global infrastructure, compute, and security boundaries.',
        imageUrl: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800&auto=format&fit=crop&q=80',
        category: 'Session'
      },
      {
        albumId: album1._id,
        title: 'Live Deployment Demonstration',
        caption: 'Demonstrating web application deployment on Amazon EC2 and S3.',
        imageUrl: 'https://images.unsplash.com/photo-1531403009284-440f080d1e12?w=800&auto=format&fit=crop&q=80',
        category: 'Live Demo'
      },
      {
        albumId: album1._id,
        title: 'Student Q&A & Interactive Discussion',
        caption: 'Engaging discussion on AWS career pathways and certifications.',
        imageUrl: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=800&auto=format&fit=crop&q=80',
        category: 'Discussion'
      }
    ]);
    console.log('[Seed] Gallery albums and images created.');
  }

  // 10. Seed AWS Weekly Quizzes & Live Leaderboard
  const existingQuizzes = await Quiz.countDocuments();
  if (existingQuizzes === 0) {
    console.log('[Seed] Seeding initial AWS Weekly Quizzes...');
    const now = new Date();
    const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const oneWeekLater = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    const week1Quiz = new Quiz({
      title: 'AWS Cloud Fundamentals & Core Services',
      slug: 'week-1-aws-cloud-fundamentals-core-services',
      weekNumber: 1,
      category: 'AWS Cloud Practitioner Prep',
      difficulty: 'Beginner',
      durationMinutes: 15,
      description: 'Test your understanding of the AWS Global Infrastructure, Shared Responsibility Model, EC2, S3, and IAM security best practices.',
      status: 'live',
      scoring: { correctMarks: 1, negativeMarks: 0 },
      startAt: oneWeekAgo,
      endAt: oneWeekLater,
      resultVisibility: true,
      answerReviewEnabled: false,
      leaderboardVisibility: true,
      questions: [
        {
          questionText: 'Which AWS service provides object storage with 99.999999999% (11 9s) of data durability?',
          options: ['Amazon EBS', 'Amazon S3', 'Amazon EFS', 'AWS Storage Gateway'],
          correctOption: 1,
          explanation: 'Amazon Simple Storage Service (Amazon S3) is designed for 99.999999999% of durability for objects stored across multiple Availability Zones.',
          order: 0,
        },
        {
          questionText: 'Under the AWS Shared Responsibility Model, which of the following is the customer responsibility?',
          options: [
            'Physical data center security',
            'Patching the hypervisor software',
            'Configuring customer data encryption and IAM policies',
            'Disposal of decommissioned storage drives',
          ],
          correctOption: 2,
          explanation: 'Security IN the cloud (customer data, IAM credentials, firewall configurations, OS patches on EC2) is the customer responsibility.',
          order: 1,
        },
        {
          questionText: 'Which AWS service is best suited for serverless event-driven compute workloads?',
          options: ['AWS Lambda', 'Amazon EC2', 'Amazon Elastic Beanstalk', 'AWS OpsWorks'],
          correctOption: 0,
          explanation: 'AWS Lambda lets you run code without provisioning or managing servers, scaling automatically in response to events.',
          order: 2,
        },
        {
          questionText: 'What is an AWS Region composed of?',
          options: [
            'A single data center building',
            'Two or more Availability Zones connected via low-latency links',
            'A global collection of edge locations',
            'A private virtual cloud hosted on premises',
          ],
          correctOption: 1,
          explanation: 'Each AWS Region consists of multiple, isolated, and physically separate Availability Zones within a geographic area.',
          order: 3,
        },
        {
          questionText: 'Which IAM entity is used to delegate temporary credentials to an AWS service or EC2 instance?',
          options: ['IAM Group', 'IAM User', 'IAM Role', 'IAM Access Key Pair'],
          correctOption: 2,
          explanation: 'An IAM Role is an identity that you can assume to gain temporary access to AWS permissions without hardcoding permanent credentials.',
          order: 4,
        },
      ],
      createdBy: admin._id,
      publishedAt: oneWeekAgo,
    });

    await week1Quiz.save();

    // Seed sample leaderboard participants for Week 1 Quiz
    const sampleAttempts = [
      {
        quiz: week1Quiz._id,
        participantName: 'Aarav Patel',
        rollNumber: '2100520100012',
        normalizedRollNumber: '2100520100012',
        email: 'aarav.p@aimt.edu.in',
        normalizedEmail: 'aarav.p@aimt.edu.in',
        startedAt: new Date(now.getTime() - 48 * 60 * 60 * 1000),
        expiresAt: new Date(now.getTime() - 48 * 60 * 60 * 1000 + 15 * 60 * 1000),
        submittedAt: new Date(now.getTime() - 48 * 60 * 60 * 1000 + 4 * 60 * 1000),
        score: 5,
        correctCount: 5,
        incorrectCount: 0,
        unansweredCount: 0,
        totalQuestions: 5,
        percentage: 100,
        timeTaken: 240, // 4 mins
        status: 'completed',
      },
      {
        quiz: week1Quiz._id,
        participantName: 'Sanya Gupta',
        rollNumber: '2100520100049',
        normalizedRollNumber: '2100520100049',
        email: 'sanya.g@aimt.edu.in',
        normalizedEmail: 'sanya.g@aimt.edu.in',
        startedAt: new Date(now.getTime() - 36 * 60 * 60 * 1000),
        expiresAt: new Date(now.getTime() - 36 * 60 * 60 * 1000 + 15 * 60 * 1000),
        submittedAt: new Date(now.getTime() - 36 * 60 * 60 * 1000 + 5 * 60 * 1000 + 30 * 1000),
        score: 4,
        correctCount: 4,
        incorrectCount: 1,
        unansweredCount: 0,
        totalQuestions: 5,
        percentage: 80,
        timeTaken: 330, // 5m 30s
        status: 'completed',
      },
      {
        quiz: week1Quiz._id,
        participantName: 'Vikram Singh',
        rollNumber: '2100520100078',
        normalizedRollNumber: '2100520100078',
        email: 'vikram.s@aimt.edu.in',
        normalizedEmail: 'vikram.s@aimt.edu.in',
        startedAt: new Date(now.getTime() - 24 * 60 * 60 * 1000),
        expiresAt: new Date(now.getTime() - 24 * 60 * 60 * 1000 + 15 * 60 * 1000),
        submittedAt: new Date(now.getTime() - 24 * 60 * 60 * 1000 + 6 * 60 * 1000),
        score: 4,
        correctCount: 4,
        incorrectCount: 1,
        unansweredCount: 0,
        totalQuestions: 5,
        percentage: 80,
        timeTaken: 360, // 6m
        status: 'completed',
      },
      {
        quiz: week1Quiz._id,
        participantName: 'Neha Kumari',
        rollNumber: '2100520100092',
        normalizedRollNumber: '2100520100092',
        email: 'neha.k@aimt.edu.in',
        normalizedEmail: 'neha.k@aimt.edu.in',
        startedAt: new Date(now.getTime() - 12 * 60 * 60 * 1000),
        expiresAt: new Date(now.getTime() - 12 * 60 * 60 * 1000 + 15 * 60 * 1000),
        submittedAt: new Date(now.getTime() - 12 * 60 * 60 * 1000 + 7 * 60 * 1000),
        score: 3,
        correctCount: 3,
        incorrectCount: 2,
        unansweredCount: 0,
        totalQuestions: 5,
        percentage: 60,
        timeTaken: 420,
        status: 'completed',
      },
    ];

    await QuizAttempt.insertMany(sampleAttempts);

    // Week 2: Upcoming
    const week2Quiz = new Quiz({
      title: 'Amazon EC2 & VPC Networking Deep Dive',
      slug: 'week-2-amazon-ec2-vpc-networking-deep-dive',
      weekNumber: 2,
      category: 'AWS Networking & Compute',
      difficulty: 'Intermediate',
      durationMinutes: 20,
      description: 'Subnets, Route Tables, Internet Gateways, NAT Gateways, Security Groups, and NACLs.',
      status: 'scheduled',
      scoring: { correctMarks: 1, negativeMarks: 0 },
      startAt: oneWeekLater,
      endAt: new Date(oneWeekLater.getTime() + 7 * 24 * 60 * 60 * 1000),
      resultVisibility: true,
      answerReviewEnabled: false,
      leaderboardVisibility: true,
      questions: [
        {
          questionText: 'What is the primary difference between a Security Group and a Network ACL (NACL)?',
          options: [
            'Security Groups are stateless; NACLs are stateful',
            'Security Groups operate at the instance level and are stateful; NACLs operate at the subnet level and are stateless',
            'Security Groups only allow outbound traffic; NACLs only allow inbound traffic',
            'Security Groups cannot block IP addresses; NACLs cannot allow IP addresses',
          ],
          correctOption: 1,
          explanation: 'Security Groups are stateful firewalls at the ENI/instance level, whereas Network ACLs are stateless firewalls at the subnet boundary.',
          order: 0,
        },
      ],
      createdBy: admin._id,
    });

    await week2Quiz.save();
    console.log('[Seed] AWS Weekly Quizzes seeded successfully with live leaderboard.');
  }

  // 11. Sample Bulk ZIP & CSV for Admin Testing
  const sampleDir = path.join(__dirname, '../../sample-upload');
  if (!fs.existsSync(sampleDir)) {
    fs.mkdirSync(sampleDir, { recursive: true });
  }

  const bulkParticipants = [
    { name: 'Devendra Joshi', email: 'devendra@example.com', roll: '230101', type: 'Participation', file: 'devendra.pdf' },
    { name: 'Ananya Roy', email: 'ananya@example.com', roll: '230102', type: 'Winner', file: 'ananya.pdf' },
    { name: 'Kunal Verma', email: 'kunal@example.com', roll: '230103', type: 'Special Mention', file: 'kunal.pdf' }
  ];

  const zip = new AdmZip();
  let csvContent = 'fileName,email,rollNumber,participantName,certificateType\n';

  for (const bp of bulkParticipants) {
    const pdfBuf = await generatePDFBuffer(bp.name, 'Cloud Quest – The First Step into AWS', bp.type, bp.roll, 'November 2026');
    zip.addFile(bp.file, pdfBuf);
    csvContent += `${bp.file},${bp.email},${bp.roll},${bp.name},${bp.type}\n`;
  }

  zip.writeZip(path.join(sampleDir, 'sample_certificates.zip'));
  fs.writeFileSync(path.join(sampleDir, 'sample_participants.csv'), csvContent, 'utf-8');

  console.log('--- SEED COMPLETED SUCCESSFULLY FOR AWS SBG AIMT ---');
  await mongoose.disconnect();
}

runSeed().catch((err) => {
  console.error('[Seed Error]:', err);
  process.exit(1);
});
