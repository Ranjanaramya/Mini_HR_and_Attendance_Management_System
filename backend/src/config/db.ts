import mongoose from 'mongoose';
import { env } from './env';

let memoryServer: { stop: () => Promise<boolean> } | null = null;

export async function connectDatabase(): Promise<{ uri: string; isInMemory: boolean }> {
  let uri = env.MONGODB_URI;
  let isInMemory = false;

  if (env.USE_IN_MEMORY_DB && env.NODE_ENV !== 'production') {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    const server = await MongoMemoryServer.create();
    memoryServer = server;
    uri = server.getUri('workpulse_hr');
    isInMemory = true;
    console.log('[DB] Started local in-memory MongoDB server for development/demo');
  }

  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  console.log(`[DB] Connected to MongoDB (${isInMemory ? 'in-memory' : 'configured URI'})`);

  return { uri, isInMemory };
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
