import fs from 'node:fs/promises';
import mongoose from 'mongoose';
import { ENV } from './config/env';
import { createApp } from './app';

async function bootstrap() {
  await fs.mkdir(ENV.UPLOADS_DIR, { recursive: true });

  console.log(`Connecting to MongoDB at ${ENV.MONGODB_URI} ...`);
  await mongoose.connect(ENV.MONGODB_URI);
  console.log('MongoDB connected.');

  const app = createApp();
  app.listen(ENV.PORT, () => {
    console.log(
      `Nocturne & Quill API listening on http://localhost:${ENV.PORT} (${ENV.NODE_ENV})`,
    );
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
