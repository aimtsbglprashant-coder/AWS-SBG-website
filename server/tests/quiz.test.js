import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { app } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { Quiz } from '../src/models/Quiz.js';
import { QuizAttempt } from '../src/models/QuizAttempt.js';

let server;
let baseUrl;
let adminToken = '';
let testQuizId = '';
let testAttemptId = '';

test.before(async () => {
  await connectDB();
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const port = server.address().port;
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });

  // Obtain admin auth token
  const loginRes = await fetch(`${baseUrl}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'admin@awssbg-aimt.org',
      password: 'AwsSbg@Aimt2026!',
    }),
  });
  const loginData = await loginRes.json();
  adminToken = loginData.token;

  // Clean up any test quiz from previous runs
  await Quiz.deleteMany({ weekNumber: 999 });
});

test.after(async () => {
  if (testQuizId) {
    await Quiz.findByIdAndDelete(testQuizId);
    await QuizAttempt.deleteMany({ quiz: testQuizId });
  }
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await mongoose.connection.close();
});

test('Quiz Suite 1: Admin Quiz Creation & Configuration', async () => {
  const createRes = await fetch(`${baseUrl}/api/quizzes/admin/create`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({
      title: 'AWS Serverless Architecture Challenge',
      weekNumber: 999,
      category: 'AWS Lambda & Serverless',
      difficulty: 'Intermediate',
      durationMinutes: 10,
      description: 'Test your knowledge on Lambda, DynamoDB, API Gateway, and SQS.',
      scoring: { correctMarks: 1, negativeMarks: 0 },
    }),
  });

  assert.equal(createRes.status, 201);
  const data = await createRes.json();
  assert.equal(data.success, true);
  assert.equal(data.data.weekNumber, 999);
  assert.equal(data.data.status, 'draft');
  testQuizId = data.data._id;
});

test('Quiz Suite 2: Manual Question Addition & Structure Verification', async () => {
  // Add Question 1
  const q1Res = await fetch(`${baseUrl}/api/quizzes/admin/${testQuizId}/questions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({
      questionText: 'Which AWS service provides serverless compute capabilities without provisioning servers?',
      options: ['Amazon EC2', 'AWS Lambda', 'Amazon ECS', 'AWS Lightsail'],
      correctOption: 1, // B = AWS Lambda
      explanation: 'AWS Lambda is an event-driven serverless computing platform.',
    }),
  });
  assert.equal(q1Res.status, 201);

  // Add Question 2
  const q2Res = await fetch(`${baseUrl}/api/quizzes/admin/${testQuizId}/questions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({
      questionText: 'What is the maximum execution duration for an AWS Lambda function?',
      options: ['5 minutes', '10 minutes', '15 minutes', '30 minutes'],
      correctOption: 2, // C = 15 minutes
      explanation: 'Lambda functions have a maximum timeout limit of 15 minutes (900 seconds).',
    }),
  });
  assert.equal(q2Res.status, 201);

  // Add Question 3
  const q3Res = await fetch(`${baseUrl}/api/quizzes/admin/${testQuizId}/questions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({
      questionText: 'Which service is a fully managed NoSQL database service in AWS?',
      options: ['Amazon RDS', 'Amazon Aurora', 'Amazon DynamoDB', 'Amazon Redshift'],
      correctOption: 2, // C = Amazon DynamoDB
      explanation: 'DynamoDB is a fully managed NoSQL serverless database service.',
    }),
  });
  assert.equal(q3Res.status, 201);
});

test('Quiz Suite 3: Admin Publishes Quiz to LIVE', async () => {
  const pubRes = await fetch(`${baseUrl}/api/quizzes/admin/${testQuizId}/publish`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(pubRes.status, 200);
  const data = await pubRes.json();
  assert.equal(data.data.status, 'live');
});

test('Quiz Suite 4: Public Quiz Listing & Security (Zero Answer Key Leakage)', async () => {
  const listRes = await fetch(`${baseUrl}/api/quizzes`);
  assert.equal(listRes.status, 200);
  const listData = await listRes.json();
  assert.equal(listData.success, true);

  const found = listData.data.quizzes.find((q) => q._id === testQuizId);
  assert.ok(found, 'Test quiz must appear in public listing');

  // Verify answer keys are NEVER exposed publicly
  const detailsRes = await fetch(`${baseUrl}/api/quizzes/details/${testQuizId}`);
  assert.equal(detailsRes.status, 200);
  const detailsData = await detailsRes.json();
  assert.ok(detailsData.data.questions.length > 0);

  for (const q of detailsData.data.questions) {
    assert.equal(q.correctOption, undefined, 'CRITICAL SECURITY: correctOption must not be exposed');
    assert.equal(q.explanation, undefined, 'CRITICAL SECURITY: explanation must not be exposed');
  }
});

test('Quiz Suite 5: Student Registration & Attempt Start', async () => {
  const startRes = await fetch(`${baseUrl}/api/quizzes/${testQuizId}/start`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fullName: 'Aditya Srivastava',
      rollNumber: '2100520100045',
      email: 'aditya.s@aimt.edu.in',
    }),
  });

  assert.equal(startRes.status, 201);
  const startData = await startRes.json();
  assert.equal(startData.success, true);
  assert.ok(startData.data.attemptId);
  testAttemptId = startData.data.attemptId;
  assert.equal(startData.data.questions.length, 3);
  assert.equal(startData.data.participantName, 'Aditya Srivastava');

  // Check that correctOption is strictly withheld in attempt questions payload
  for (const q of startData.data.questions) {
    assert.equal(q.correctOption, undefined, 'CRITICAL SECURITY: No correctOption in attempt payload');
  }
});

test('Quiz Suite 6: Strict One-Attempt Enforcement by Roll Number', async () => {
  // Try registering same roll number again
  const dupRes = await fetch(`${baseUrl}/api/quizzes/${testQuizId}/start`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fullName: 'Aditya Srivastava (Duplicate)',
      rollNumber: '2100520100045', // same roll number
      email: 'aditya.different@gmail.com',
    }),
  });

  assert.equal(dupRes.status, 409, 'Duplicate roll number must be rejected with 409 Conflict');
  const dupData = await dupRes.json();
  assert.equal(dupData.success, false);
  assert.ok(dupData.message.includes('already submitted'));
});

test('Quiz Suite 7: Save Answer In Progress & Final Submission Evaluation', async () => {
  // Fetch attempt to get question IDs
  const attemptRes = await fetch(`${baseUrl}/api/quizzes/attempt/${testAttemptId}`);
  const attemptData = await attemptRes.json();
  const qList = attemptData.data.questions;

  // Answer Q1 correctly (index 1)
  await fetch(`${baseUrl}/api/quizzes/attempt/${testAttemptId}/answer`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      questionId: qList[0]._id,
      selectedOption: 1, // Correct!
      markedForReview: false,
    }),
  });

  // Submit entire attempt: Q1 correct (1), Q2 incorrect (0 instead of 2), Q3 unanswered (-1)
  const submitRes = await fetch(`${baseUrl}/api/quizzes/attempt/${testAttemptId}/submit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      answers: [
        { questionId: qList[0]._id, selectedOption: 1 }, // Correct (+1)
        { questionId: qList[1]._id, selectedOption: 0 }, // Incorrect (0)
        { questionId: qList[2]._id, selectedOption: -1 }, // Unanswered (0)
      ],
    }),
  });

  assert.equal(submitRes.status, 200);
  const submitData = await submitRes.json();
  assert.equal(submitData.success, true);
  assert.equal(submitData.data.correctCount, 1);
  assert.equal(submitData.data.incorrectCount, 1);
  assert.equal(submitData.data.unansweredCount, 1);
  assert.equal(submitData.data.score, 1);
  assert.equal(submitData.data.totalQuestions, 3);
  assert.equal(submitData.data.percentage, 33);
  assert.ok(submitData.data.timeTaken >= 0);
});

test('Quiz Suite 8: Live Leaderboard Ranking & Privacy Masking', async () => {
  // Register second student who gets higher score (3/3)
  const studentBStart = await fetch(`${baseUrl}/api/quizzes/${testQuizId}/start`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fullName: 'Priya Sharma',
      rollNumber: '2100520100088',
      email: 'priya.s@aimt.edu.in',
    }),
  });
  const dataB = await studentBStart.json();
  const attemptBId = dataB.data.attemptId;
  const qList = dataB.data.questions;

  // Submit all 3 correct
  await fetch(`${baseUrl}/api/quizzes/attempt/${attemptBId}/submit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      answers: [
        { questionId: qList[0]._id, selectedOption: 1 },
        { questionId: qList[1]._id, selectedOption: 2 },
        { questionId: qList[2]._id, selectedOption: 2 },
      ],
    }),
  });

  // Query Live Leaderboard
  const lbRes = await fetch(`${baseUrl}/api/quizzes/${testQuizId}/leaderboard`);
  assert.equal(lbRes.status, 200);
  const lbData = await lbRes.json();
  assert.equal(lbData.success, true);
  assert.equal(lbData.data.totalParticipants, 2);

  // Priya Sharma must be Rank 1 (Score 3)
  assert.equal(lbData.data.leaderboard[0].participantName, 'Priya Sharma');
  assert.equal(lbData.data.leaderboard[0].rank, 1);
  assert.equal(lbData.data.leaderboard[0].score, 3);

  // Aditya Srivastava must be Rank 2 (Score 1)
  assert.equal(lbData.data.leaderboard[1].participantName, 'Aditya Srivastava');
  assert.equal(lbData.data.leaderboard[1].rank, 2);
  assert.equal(lbData.data.leaderboard[1].score, 1);

  // Roll numbers must be masked for student privacy
  assert.ok(lbData.data.leaderboard[0].maskedRollNumber.includes('•••'));
  // Student emails must NOT be returned on the public leaderboard
  assert.equal(lbData.data.leaderboard[0].email, undefined);
});

test('Quiz Suite 9: Admin CSV Export Format Verification', async () => {
  const exportRes = await fetch(`${baseUrl}/api/quizzes/admin/${testQuizId}/export`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(exportRes.status, 200);
  const contentType = exportRes.headers.get('content-type');
  assert.ok(contentType.includes('text/csv'));

  const csvText = await exportRes.text();
  assert.ok(csvText.startsWith('Rank,Participant Name,Roll Number,Email,Score,Max Score'));
  assert.ok(csvText.includes('Priya Sharma'));
  assert.ok(csvText.includes('Aditya Srivastava'));
});
