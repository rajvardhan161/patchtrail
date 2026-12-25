import mongoose from 'mongoose';
import { config } from '../config.js';
import { Incident } from '../models/Incident.js';
import { insertSampleData } from './sampleData.js';

await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 5000 });
if (await Incident.exists({})) {
  console.log('The database already has incidents, so nothing was added.');
} else {
  await insertSampleData();
  console.log('Sample incidents added.');
}
await mongoose.disconnect();
