import mongoose from 'mongoose';
import { app } from './app.js';
import { config } from './config.js';

try {
  await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 5000 });
} catch (err) {
  console.error(`Could not connect to MongoDB: ${err.message}`);
  console.error('Is MongoDB running, and is MONGODB_URI in server/.env correct?');
  process.exit(1);
}

app.listen(config.port, (err) => {
  if (err) {
    console.error(`Could not start the API: ${err.message}`);
    process.exit(1);
  }
  console.log(`API listening on http://localhost:${config.port}`);
});
