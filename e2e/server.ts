// The real API on an in-memory MongoDB, for end-to-end tests only. Every test shares one IP address,
// so the rate limits are raised here. The real server has no setting for that.
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { createApp } from '../server/src/app.js';
import { User } from '../server/src/modules/auth/user.model.js';

const mongo = await MongoMemoryServer.create({ instance: { launchTimeout: 60_000 } });
await mongoose.connect(mongo.getUri());
await User.init();

createApp({
  jwtSecret: 'your-test-secret-of-at-least-32-characters',
  rateLimits: { login: 1000, register: 1000 },
}).listen(3000, (error) => {
  if (error) throw error;
});
