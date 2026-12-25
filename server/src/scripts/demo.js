// Runs the API against a temporary in-memory MongoDB with sample data.
// Nothing is kept after the process stops.
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { app } from '../app.js';
import { config } from '../config.js';
import { insertSampleData } from './sampleData.js';

const mongo = await MongoMemoryServer.create();
await mongoose.connect(mongo.getUri());
await insertSampleData();
app.listen(config.port, (err) => {
  if (err) {
    console.error(`Could not start the demo API: ${err.message}`);
    process.exit(1);
  }
  console.log(`Demo API (in-memory database) on http://localhost:${config.port}`);
});
