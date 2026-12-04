import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

// [participantName, rollNumber, email, branch, courseYear, section]
const REG_ROWS = [
  ["Abhay gupta", "2503630100003", "abhayguptajps@gmail.com", "CSE", "B.Tech 2nd Year", "A"],
  ["Abhinav Verma", "2503630100006", "vabhinav7050@gmail.com", "CSE", "B.Tech 2nd Year", "A"],
  ["Abhishek Singh", null, "abhisheksingh85385@gmail.com", "AIML", "B.Tech 3rd Year", "E"],
  ["Adarsh Mishra", "2503630100012", "badperson1232@gmail.com", "CSE", "B.Tech 2nd Year", "A"],
  ["Aditya Jaiswal", "2503630100014", "jaiswaladitya1243@gmail.com", "CSE", "B.Tech 2nd Year", "A"],
  ["Aditya Kumar", null, "aadityakumar4984@gmail.com", "CSE", "B.Tech 2nd Year", "C"],
  ["Ahem Saxena", null, "saxenaahem9@gmail.com", "AIML", "B.Tech 1st Year", "A"],
  ["Akanksha Gupta", "2503630100016", "akankshagupta5322@gmail.com", "CSE", "B.Tech 2nd Year", "A"],
  ["Aman rah", "2503630100020", "amanraj76548094@gmail.com", "CSE", "B.Tech 2nd Year", "A"],
  ["Amit Kumar", "2403630100027", "amit726180@gmail.com", "CSE", "B.Tech 3rd Year", "A"],
  ["Amrit Sharma", "2503630100021", "amritsharma5563@gmail.com", "CSE", "B.Tech 2nd Year", "A"],
  ["Anamika", null, "anamikavermaav31@gmail.com", "IT", "B.Tech 2nd Year", "F"],
  ["Anand Kumar", "2403630100029", "anandgupta875728@gmail.com", "CSE", "B.Tech 3rd Year", "A"],
  ["Anivesh Pratap Singh", "2503630100025", "aniveshpratap717@gmail.com", "CSE", "B.Tech 2nd Year", "A"],
  ["Ankit Chauhan", "2503630100026", "chauhanankit5594@gmail.com", "CSE", "B.Tech 2nd Year", "A"],
  ["Anshika Prajapati", "2503630100031", "anshikaprj07@gmail.com", "CSE", "B.Tech 2nd Year", "A"],
  ["Arpita Vishwakarma", "2503630100038", "bittuvishwakarma350.email.com@gmail.com", "CSE", "B.Tech 2nd Year", "A"],
  ["Aryan Singh Dhiman", "2503630109004", "aryansinghdhiman01@gmail.com", "CSE", "B.Tech 3rd Year", "C"],
  ["Ashirwad Tiwari", "2503630100045", "ashirwad978@gmail.com", "CSE", "B.Tech 2nd Year", "A"],
  ["Ashish Kumar Dhanuk", null, "ashishku2425@gmail.com", "AIML", "B.Tech 2nd Year", "E"],
  ["ATUL SAHU", "2403630100050", "atulsahu22032006@gmail.com", "CSE", "B.Tech 3rd Year", "A"],
  ["AYUSH KUMAR", null, "ayushsingh841434a@gmail.com", "CSE", "B.Tech 3rd Year", "A"],
  ["Ayush Maurya", "2503630100001", "ayushmaurya630739@gmail.com", "CSE", "B.Tech 2nd Year", "A"],
  ["Ayush Srivastava", "2403630100055", "ayush2006srivastava@gmail.com", "CSE", "B.Tech 3rd Year", "A"],
  ["Deepak kumar Yadav", null, "dky52525243@gmail.com", "CSE", "B.Tech 2nd Year", "A"],
  ["Deepali Srivastava", null, "deepalisrivastava2006@gmail.com", "IT", "B.Tech 3rd Year", "F"],
  ["Dev Raj", null, "dev863382@gmail.com", "IT", "B.Tech 2nd Year", "F"],
  ["DHIRESH KUMAR GUPTA", null, "dhireshgupta51@gmail.com", "DS", "B.Tech 2nd Year", "F"],
  ["Diksha Gupta", null, "d81419630@gmail.com", "AIML", "B.Tech 2nd Year", "E"],
  ["Dr. Bindeshwar Singh Kushwaha", null, "bindeshwar.web@gmail.com", "AIML", "B.Tech", null],
  ["Eben Lal", null, null, "BCA", "BCA - 2025", null],
  ["Hanee Tiwari", null, "haneetiwari5@gmail.com", "DS", "B.Tech 2nd Year", "F"],
  ["Iqra Fatima", null, "iqrarizvi9753@gmail.com", "AIML", "B.Tech", "E"],
  ["Irfan alam", null, "alamirfan9792@gmail.com", "DS", "B.Tech 3rd Year", "F"],
  ["Janvi Agarwal", null, "janviagarwal335@gmail.com", "DS", "B.Tech 3rd Year", "F"],
  ["Kamaldeep Yadav", "2503630100072", "kamaldeepyadav9c@gmail.com", "CSE", "B.Tech 2nd Year", "B"],
  ["Kashish Kumari", "2503630100074", "kashishkumari2408@gmail.com", "CSE", "B.Tech 2nd Year", "B"],
  ["Krishna Murari", "2503630100081", "krishna8084murari@gmail.com", "CSE", "B.Tech 2nd Year", "B"],
  ["Mahto Saraswati Nandkishor", null, "saraswatimahto1181@gmail.com", "AGRICULTURE", null, null],
  ["Manvi Sharma", null, "manvisha3333@gmail.com", "AIML", "B.Tech 2nd Year", "E"],
  ["Meetanshi Yadav", null, "meetanshiyadav128@gmail.com", "DS", "B.Tech 2nd Year", "F"],
  ["Mohd Asif", null, "mohd.asif.khan.7233@gmail.com", "AIML", "B.Tech 2nd Year", "E"],
  ["Muskan Tripathi", "2503630100093", "muskantripathi1617@gmail.com", "CSE", "B.Tech 2nd Year", "B"],
  ["Naimish Gupta", null, "naimishguptaqwqw@gmail.com", "AIML", "B.Tech", "E"],
  ["Nirjala kumari", "2503630100099", "nirjalakumari2402@gmail.com", "CSE", "B.Tech 2nd Year", "B"],
  ["PAVITHRA GNANAVEL", null, "gpavithra767@gmail.com", "CSE", "B.Tech 2nd Year", null],
  ["Piyush Sharma", "2403630100122", "piyushsharma8726785992@gmail.com", "CSE", "B.Tech 3rd Year", "B"],
  ["Pragati Gupta", "2503630100105", null, "CSE", "B.Tech 2nd Year", "B"],
  ["Pratiyush Kumar Singh", "2403630100124", "pratiyush2022@gmail.com", "CSE", "B.Tech 3rd Year", "B"],
  ["Priyanshi Yadav", "2503630100108", "priyanshiyadav021117@gmail.com", "CSE", "B.Tech 2nd Year", "B"],
  ["Raghvendra maurya", null, "mauryaraghvendra020@gmail.com", "IT", "B.Tech 2nd Year", "F"],
  ["Rajan Kushwaha", null, null, "CSE", "B.Tech 2nd Year", null],
  ["Rishita mishra", null, "mishrarishita699@gmail.com", "IT", "B.Tech 2nd Year", "F"],
  ["SARVAGYA SOHAM", "2403630100154", "sarvagyasohammishra@gmail.com", "CSE", "B.Tech 3rd Year", "C"],
  ["Saurabh Kumar", null, "saurabh2120kumar@gmail.com", "DS", "B.Tech 3rd Year", "F"],
  ["shivam sharma", null, "ssapple825@gmail.com", "CSE", "B.Tech 3rd Year", "C"],
  ["Shourya mishra", null, "shouryamishra8080@gmail.com", "AIML", "B.Tech 2nd Year", "E"],
  ["Sneha shukla", "2503630100149", "snehashukla2405@gmail.com", "CSE", "B.Tech 2nd Year", "C"],
  ["Sohil bharti", "2503630100150", "skkumar4089@gmail.com", "CSE", "B.Tech 2nd Year", "C"],
  ["Sudhanshu Pal", "2503630100151", "sudhanshupal2008@gmail.com", "CSE", "B.Tech 2nd Year", "C"],
  ["Sumeet Jeet Kaur", "2503630100152", "sumeetkaur683@gmail.com", "CSE", "B.Tech 2nd Year", "C"],
  ["Suraj Gupta", null, "surajgupta6648392@gmail.com", "CSE", "B.Tech 2nd Year", "C"],
  ["Surya Pratap Singh", null, "suryaprataps049@gmail.com", "CSE", "B.Tech 2nd Year", "C"],
  ["Tushar Sarolkar", null, "tusharsarolkar5@gmail.com", "CSE", "B.Tech", null],
  ["Vijay Kumar", "2503630100163", "monukumar229101@gmail.com", "CSE", "B.Tech 2nd Year", "C"],
  ["Vishesh Shukla", null, "shuklavishesh84@gmail.com", "CSE", "B.Tech 2nd Year", "C"],
  ["Yash Nag", null, "yashnag500@gmail.com", "AIML", "B.Tech 2nd Year", "E"]
];

// [participantName, rollNumber, email, branch, courseYear, section, attendedAt, minutesPresent]
const ATT_ROWS = [
  ["Abhay gupta", "2503630100003", "abhayguptajps@gmail.com", "CSE", "B.Tech 2nd Year", "A", "2026-11-26T21:28:17+05:30", 58.83],
  ["Adarsh Mishra", "2503630100012", "badperson1232@gmail.com", "CSE", "B.Tech 2nd Year", "A", "2026-11-26T21:31:42+05:30", 70.83],
  ["Aditya Jaiswal", "2503630100014", "jaiswaladitya1243@gmail.com", "CSE", "B.Tech 2nd Year", "A", "2026-11-26T21:34:47+05:30", 67.75],
  ["Akanksha Gupta", "2503630100016", "akankshagupta5322@gmail.com", "CSE", "B.Tech 2nd Year", "A", "2026-11-26T21:30:37+05:30", 71.92],
  ["Aman rah", "2503630100020", "amanraj76548094@gmail.com", "CSE", "B.Tech 2nd Year", "A", "2026-11-26T21:27:32+05:30", 75.0],
  ["Amit Kumar", "2403630100027", "amit726180@gmail.com", "CSE", "B.Tech 3rd Year", "A", "2026-11-26T21:48:57+05:30", 3.0],
  ["Amrit Sharma", "2503630100021", "amritsharma5563@gmail.com", "CSE", "B.Tech 2nd Year", "A", "2026-11-26T21:34:47+05:30", 67.75],
  ["Anamika", null, "anamikavermaav31@gmail.com", "IT", "B.Tech 2nd Year", "F", "2026-11-26T21:30:37+05:30", 71.92],
  ["Anand Kumar", "2403630100029", "anandgupta875728@gmail.com", "CSE", "B.Tech 3rd Year", "A", "2026-11-26T21:57:12+05:30", 3.08],
  ["Ankit Chauhan", "2503630100026", "chauhanankit5594@gmail.com", "CSE", "B.Tech 2nd Year", "A", "2026-11-26T21:31:42+05:30", 14.42],
  ["Anshika Prajapati", "2503630100031", "anshikaprj07@gmail.com", "CSE", "B.Tech 2nd Year", "A", "2026-11-26T21:27:32+05:30", 75.0],
  ["Aryan Singh Dhiman", "2503630109004", "aryansinghdhiman01@gmail.com", "CSE", "B.Tech 3rd Year", "C", "2026-11-26T21:27:32+05:30", 46.42],
  ["Ayush Maurya", "2503630100001", "ayushmaurya630739@gmail.com", "CSE", "B.Tech 2nd Year", "A", "2026-11-26T21:55:57+05:30", 4.33],
  ["Deepak kumar Yadav", null, "dky52525243@gmail.com", "CSE", "B.Tech 2nd Year", "A", "2026-11-26T21:34:47+05:30", 67.75],
  ["Diksha Gupta", null, "d81419630@gmail.com", "AIML", "B.Tech 2nd Year", "E", "2026-11-26T21:58:52+05:30", 43.67],
  ["Dr. Bindeshwar Singh Kushwaha", null, "bindeshwar.web@gmail.com", "AIML", "B.Tech", null, "2026-11-26T21:34:47+05:30", 72.91],
  ["Janvi Agarwal", null, "janviagarwal335@gmail.com", "DS", "B.Tech 3rd Year", "F", "2026-11-26T21:42:22+05:30", 65.33],
  ["Kashish Kumari", "2503630100074", "kashishkumari2408@gmail.com", "CSE", "B.Tech 2nd Year", "B", "2026-11-26T21:27:32+05:30", 75.0],
  ["Krishna Murari", "2503630100081", "krishna8084murari@gmail.com", "CSE", "B.Tech 2nd Year", "B", "2026-11-26T21:27:32+05:30", 75.0],
  ["Muskan Tripathi", "2503630100093", "muskantripathi1617@gmail.com", "CSE", "B.Tech 2nd Year", "B", "2026-11-26T21:31:42+05:30", 70.83],
  ["Naimish Gupta", null, "naimishguptaqwqw@gmail.com", "AIML", "B.Tech", "E", "2026-11-26T21:34:47+05:30", 67.75],
  ["PAVITHRA GNANAVEL", null, "gpavithra767@gmail.com", "CSE", "B.Tech 2nd Year", null, "2026-11-26T21:27:32+05:30", 75.0],
  ["Priyanshi Yadav", "2503630100108", "priyanshiyadav021117@gmail.com", "CSE", "B.Tech 2nd Year", "B", "2026-11-26T21:28:17+05:30", 68.25],
  ["Saurabh Kumar", null, "saurabh2120kumar@gmail.com", "DS", "B.Tech 3rd Year", "F", "2026-11-26T21:30:37+05:30", 71.92],
  ["shivam sharma", null, "ssapple825@gmail.com", "CSE", "B.Tech 3rd Year", "C", "2026-11-26T21:29:37+05:30", 49.25],
  ["Sohil bharti", "2503630100150", "skkumar4089@gmail.com", "CSE", "B.Tech 2nd Year", "C", "2026-11-26T21:28:32+05:30", 74.0],
  ["Vishesh Shukla", null, "shuklavishesh84@gmail.com", "CSE", "B.Tech 2nd Year", "C", "2026-11-26T21:27:32+05:30", 67.17],
  ["Yash Nag", null, "yashnag500@gmail.com", "AIML", "B.Tech 2nd Year", "E", "2026-11-26T21:27:32+05:30", 75.0],
  ["AAKASH KUMAR", null, null, null, null, null, "2026-11-26T21:28:32+05:30", 14.83],
  ["Abhi Kumar", null, null, null, null, null, "2026-11-26T21:54:17+05:30", 42.75],
  ["Abhinash Vishwakarma", "2503630100004", null, "CSE", "B.Tech 2nd Year", "A", "2026-11-26T21:42:32+05:30", 60.0],
  ["ABHISHEK KUMAR", null, null, null, null, null, "2026-11-26T21:30:37+05:30", 72.99],
  ["Adesh Dubey", "2503630100013", null, "CSE", "B.Tech 2nd Year", "A", "2026-11-26T21:28:17+05:30", 70.17],
  ["Amritanshu Shrivastva", null, null, null, null, null, "2026-11-26T21:42:32+05:30", 57.42],
  ["Anil Maurya", null, null, null, null, null, "2026-11-26T21:34:47+05:30", 4.25],
  ["Ankita Rani", "2403630100036", null, "CSE", "B.Tech 3rd Year", "A", "2026-11-26T21:31:42+05:30", 70.83],
  ["Anshul Vishwakarma", "2503630100033", null, "CSE", "B.Tech 2nd Year", "A", "2026-11-26T22:01:57+05:30", 40.58],
  ["Anup Singh", null, null, null, null, null, "2026-11-26T21:28:52+05:30", 73.67],
  ["Anushka Tiwari", null, null, "AIML", "B.Tech 3rd Year", null, "2026-11-26T21:34:47+05:30", 14.0],
  ["Aparna Trivedi", null, null, "AIML", "B.Tech 3rd Year", null, "2026-11-26T21:27:32+05:30", 9.42],
  ["arpita", null, null, null, null, null, "2026-11-26T21:27:32+05:30", 74.0],
  ["Arpita Srivastava", "2403630100043", null, "CSE", "B.Tech 3rd Year", "A", "2026-11-26T21:29:27+05:30", 28.75],
  ["Arvind Kumar", "2503630100041", null, "CSE", "B.Tech 2nd Year", "A", "2026-11-26T21:27:32+05:30", 74.0],
  ["Aryan Yadav", "2503630100043", null, "CSE", "B.Tech 2nd Year", "A", "2026-11-26T22:07:57+05:30", 2.25],
  ["Asif Bhai", null, null, null, null, null, "2026-11-26T21:27:32+05:30", 75.0],
  ["Astha Agarwal", null, null, "DS", "B.Tech 2nd Year", null, "2026-11-26T21:17:32+05:30", 85.0],
  ["Atebar Haider", null, null, null, null, null, "2026-11-26T21:17:32+05:30", 34.67],
  ["Avinash Kumar Singh", null, null, "IT", "B.Tech 3rd Year", null, "2026-11-26T21:47:32+05:30", 55.66],
  ["Ayush Jaiswal", "2503630100051", null, "CSE", "B.Tech 2nd Year", "A", "2026-11-26T21:28:27+05:30", 74.08],
  ["Bindresh Yadav", "2403630100059", null, "CSE", "B.Tech 3rd Year", "A", "2026-11-26T21:34:47+05:30", 33.5],
  ["CM of bihar", null, null, null, null, null, "2026-11-26T21:27:32+05:30", 8.42],
  ["Devansh Tiwari", null, null, "BCA", "BCA 2nd Year", null, "2026-11-26T21:34:47+05:30", 58.41],
  ["Devesh Gupta", null, null, null, null, null, "2026-11-26T21:57:12+05:30", 31.08],
  ["Durgesh Yadav", null, null, null, null, null, "2026-11-26T21:57:12+05:30", 11.66],
  ["Golu Raj", null, null, null, null, null, "2026-11-26T21:34:47+05:30", 57.58],
  ["HARSH Singh", null, null, null, null, null, "2026-11-26T21:42:37+05:30", 54.92],
  ["Himanshu Sahani", "2503630100065", null, "CSE", "B.Tech 2nd Year", "B", "2026-11-26T21:28:22+05:30", 6.33],
  ["Himanshu Yadav", "2503630100066", null, "CSE", "B.Tech 2nd Year", "B", "2026-11-26T21:29:12+05:30", 26.92],
  ["Honey Mall", null, null, null, null, null, "2026-11-26T21:28:17+05:30", 3.42],
  ["Jagriti Yadav", "2403630100072", null, "CSE", "B.Tech 3rd Year", "B", "2026-11-26T21:28:27+05:30", 74.08],
  ["Jahnvi Upadhyay", "2403630100073", null, "CSE", "B.Tech 3rd Year", "B", "2026-11-26T21:55:57+05:30", 1.17],
  ["Jaineet Deora", null, null, null, null, null, "2026-11-26T21:27:32+05:30", 75.0],
  ["keep_off", null, null, null, null, null, "2026-11-26T21:41:02+05:30", 42.4],
  ["Khushi Tiwari", null, null, null, null, null, "2026-11-26T21:30:37+05:30", 71.92],
  ["Km Divya", null, null, null, null, null, "2026-11-26T21:30:37+05:30", 2.0],
  ["Komal Kumari", "2503630100078", null, "CSE", "B.Tech 2nd Year", "B", "2026-11-26T22:16:07+05:30", 7.83],
  ["Komal Yadav", "2503630100079", null, "CSE", "B.Tech 2nd Year", "B", "2026-11-26T21:31:42+05:30", 50.08],
  ["Krishna Kant Mishra", "2503630100080", null, "CSE", "B.Tech 2nd Year", "B", "2026-11-26T21:28:17+05:30", 73.0],
  ["Krishna Pathak", "2403630100083", null, "CSE", "B.Tech 3rd Year", "B", "2026-11-26T21:31:42+05:30", 9.92],
  ["Lost World", null, null, null, null, null, "2026-11-26T21:56:07+05:30", 46.42],
  ["Mahi Singh", null, null, null, null, null, "2026-11-26T21:27:32+05:30", 27.25],
  ["Mayank Dixit", "2403630100090", null, "CSE", "B.Tech 3rd Year", "B", "2026-11-26T21:34:47+05:30", 67.75],
  ["Md Dilshad", "2403630100094", null, "CSE", "B.Tech 3rd Year", "B", "2026-11-26T21:17:57+05:30", 82.5],
  ["Mohit Singh", null, null, null, null, null, "2026-11-26T21:27:32+05:30", 75.0],
  ["Monu Kumar", null, null, null, null, null, "2026-11-26T21:27:32+05:30", 75.66],
  ["Mr. srivastava", null, null, null, null, null, "2026-11-26T21:27:32+05:30", 6.08],
  ["Naveen Mishra", null, null, null, null, null, "2026-11-26T21:37:52+05:30", 64.67],
  ["Nirbhay Kumar", "2503630100098", null, "CSE", "B.Tech 2nd Year", "B", "2026-11-26T21:27:32+05:30", 75.0],
  ["Palak Chaurasiya", null, null, "AIML", "B.Tech 3rd Year", null, "2026-11-26T21:34:47+05:30", 14.0],
  ["Pankit Kumar", "2403630100119", null, "CSE", "B.Tech 3rd Year", "B", "2026-11-26T21:30:37+05:30", 71.92],
  ["Pawan Kumar", "2503630100103", null, "CSE", "B.Tech 2nd Year", "B", "2026-11-26T21:34:47+05:30", 67.75],
  ["Prasant Shukla", null, null, null, null, null, "2026-11-26T21:29:42+05:30", 3.92],
  ["Praveen Gupta", null, null, null, null, null, "2026-11-26T22:16:12+05:30", 24.75],
  ["Prerna Tripathi", "2503630109007", null, "CSE", "B.Tech 3rd Year", "C", "2026-11-26T21:29:22+05:30", 1.25],
  ["Priyanshi Chaubey", null, null, null, null, null, "2026-11-26T21:31:42+05:30", 16.0],
  ["RAHUL SINGH", null, null, null, null, null, "2026-11-26T22:06:47+05:30", 11.75],
  ["Raj Patel", "2503630100113", null, "CSE", "B.Tech 2nd Year", "B", "2026-11-26T21:37:52+05:30", 62.42],
  ["Rajeev Kumar", "2503630100114", null, "CSE", "B.Tech 2nd Year", "B", "2026-11-26T21:28:27+05:30", 5.33],
  ["Rashib", null, null, null, null, null, "2026-11-26T21:34:47+05:30", 67.75],
  ["Rohan Srivastava", "2403630100145", null, "CSE", "B.Tech 3rd Year", "C", "2026-11-26T21:19:42+05:30", 81.34],
  ["Rohit Rajbhar", "2503630100127", null, "CSE", "B.Tech 2nd Year", "C", "2026-11-26T21:34:47+05:30", 67.75],
  ["Sahil Razza", null, null, "AIML", "B.Tech 2nd Year", null, "2026-11-26T21:30:37+05:30", 71.92],
  ["Satyam Shukla", "2503630100131", null, "CSE", "B.Tech 2nd Year", "C", "2026-11-26T21:55:57+05:30", 2.25],
  ["Satyam Yadav", null, null, null, null, null, "2026-11-26T21:34:47+05:30", 5.5],
  ["Saurya", null, null, null, null, null, "2026-11-26T21:28:22+05:30", 78.49],
  ["Shiv Kumar", null, null, null, null, null, "2026-11-26T21:28:17+05:30", 20.5],
  ["Shiva rai", "2403630100162", null, "CSE", "B.Tech 3rd Year", "C", "2026-11-26T21:29:07+05:30", 13.25],
  ["Shivam Mishra", null, null, "AIML", "B.Tech 2nd Year", null, "2026-11-26T21:34:47+05:30", 67.75],
  ["Shivam Shukla", "2403630100165", null, "CSE", "B.Tech 3rd Year", "C", "2026-11-26T21:29:27+05:30", 1.33],
  ["Shivangi Yadav", "2503630100140", null, "CSE", "B.Tech 2nd Year", "C", "2026-11-26T21:27:32+05:30", 75.0],
  ["Sonu Sk", null, null, null, null, null, "2026-11-26T21:27:32+05:30", 22.33],
  ["Study All", null, null, null, null, null, "2026-11-26T21:28:52+05:30", 39.42],
  ["Venkata Ramana Kanti Kiran Nyayapati", null, null, null, null, null, "2026-11-26T21:44:33+05:30", 7.41],
  ["zoom_in", null, null, null, null, null, "2026-11-26T21:41:07+05:30", 59.42],
  ["ɪɴɴᴏᴄᴇɴᴛꜱ Daxter", null, null, null, null, null, "2026-11-26T21:34:47+05:30", 21.33]
];

function patchModelFile(relPath) {
  const fullPath = path.resolve(__dirname, relPath);
  if (!fs.existsSync(fullPath)) return;
  let code = fs.readFileSync(fullPath, 'utf8');
  if (!code.includes('partialFilterExpression')) {
    code = code.replace(
      /\.index\(\s*\{\s*event:\s*1,\s*email:\s*1\s*\}\s*,\s*\{\s*unique:\s*true\s*\}\s*\)/g,
      ".index({ event: 1, email: 1 }, { unique: true, partialFilterExpression: { email: { $type: 'string' } } })"
    );
    code = code.replace(
      /\.index\(\s*\{\s*event:\s*1,\s*rollNumber:\s*1\s*\}\s*,\s*\{\s*unique:\s*true\s*\}\s*\)/g,
      ".index({ event: 1, rollNumber: 1 }, { unique: true, partialFilterExpression: { rollNumber: { $type: 'string' } } })"
    );
    fs.writeFileSync(fullPath, code);
  }
}

async function ensureNullSafeIndexes(col) {
  const indexes = await col.indexes();
  for (const idx of indexes) {
    if (idx.name !== '_id_' && (idx.key.rollNumber || idx.key.email)) {
      await col.dropIndex(idx.name).catch(() => {});
    }
  }
  await col.createIndex(
    { event: 1, email: 1 },
    { unique: true, partialFilterExpression: { email: { $type: 'string' } } }
  );
  await col.createIndex(
    { event: 1, rollNumber: 1 },
    { unique: true, partialFilterExpression: { rollNumber: { $type: 'string' } } }
  );
}

async function run() {
  patchModelFile('../models/EventRegistration.js');
  patchModelFile('../models/Attendance.js');

  const uri = process.env.MONGODB_URI || process.env.MONGO_URI;
  await mongoose.connect(uri);
  const db = mongoose.connection.db;

  const event = await db.collection('events').findOne({ title: 'AWS Cloud Quest Webinar' });
  if (!event) throw new Error('Event "AWS Cloud Quest Webinar" nahi mila!');

  const regCol = db.collection('eventregistrations');
  const attCol = db.collection('attendances');

  const oldSample = await regCol.findOne({ event: event._id });
  console.log('BEFORE Update (Sample Reg RollNo):', oldSample?.rollNumber);

  await ensureNullSafeIndexes(regCol);
  await ensureNullSafeIndexes(attCol);

  await regCol.deleteMany({ event: event._id });
  await attCol.deleteMany({ event: event._id });

  const now = new Date();
  const regDocs = REG_ROWS.map(([participantName, rollNumber, email, branch, courseYear, section]) => ({
    event: event._id,
    participantName,
    rollNumber: rollNumber || null,
    email: email || null,
    registrationStatus: 'PARTICIPANT_CONFIRMED',
    branch: branch || null,
    courseYear: courseYear || null,
    section: section || null,
    createdAt: now,
    updatedAt: now,
  }));

  const attDocs = ATT_ROWS.map(([participantName, rollNumber, email, branch, courseYear, section, attendedAt, minutesPresent]) => ({
    event: event._id,
    participantName,
    rollNumber: rollNumber || null,
    email: email || null,
    verifiedVia: 'ADMIN_MANUAL',
    attendedAt: attendedAt ? new Date(attendedAt) : new Date('2026-11-26T21:15:00+05:30'),
    minutesPresent: minutesPresent ?? null,
    branch: branch || null,
    courseYear: courseYear || null,
    section: section || null,
    createdAt: now,
    updatedAt: now,
  }));

  await regCol.insertMany(regDocs);
  await attCol.insertMany(attDocs);

  await db.collection('events').updateOne(
    { _id: event._id },
    { $set: { registrationCount: regDocs.length, attendanceCount: attDocs.length } }
  );

  console.log('\nMONGODB UPDATED SUCCESSFULLY!');
  console.log(`Registrations: ${regDocs.length} (Real CSE Roll Nos: ${regDocs.filter(x => x.rollNumber).length}, NULL Roll Nos: ${regDocs.filter(x => !x.rollNumber).length})`);
  console.log(`Attendance:    ${attDocs.length} (Real CSE Roll Nos: ${attDocs.filter(x => x.rollNumber).length}, NULL Roll Nos: ${attDocs.filter(x => !x.rollNumber).length})`);
  console.log('\nSample Updated Rows in DB:');
  console.table(regDocs.slice(0, 6).map(x => ({
    name: x.participantName,
    rollNumber: x.rollNumber,
    email: x.email,
    branch: x.branch,
  })));

  await mongoose.disconnect();
}

run().catch((err) => {
  console.error('Sync failed:', err);
  process.exit(1);
});
