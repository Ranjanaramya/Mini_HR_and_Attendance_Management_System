import dns from 'dns';
import mongoose from 'mongoose';
import { env } from './env';

let memoryServer: { stop: () => Promise<boolean> } | null = null;

async function connectWithSrvFallback(uri: string): Promise<void> {
  try {
    await mongoose.connect(uri);
  } catch (err) {
    const dnsErr = err as { syscall?: string; code?: string };
    const isSrvLookupFailure =
      uri.startsWith('mongodb+srv://') &&
      dnsErr?.syscall === 'querySrv' &&
      (dnsErr.code === 'ECONNREFUSED' || dnsErr.code === 'ETIMEOUT' || dnsErr.code === 'ENOTFOUND');

    if (!isSrvLookupFailure) {
      throw err;
    }

    console.warn('[DB] Default DNS refused SRV lookup; retrying with public DNS (8.8.8.8, 1.1.1.1)');
    dns.setServers(['8.8.8.8', '1.1.1.1']);
    await mongoose.connect(uri);
  }
}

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
  await connectWithSrvFallback(uri);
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
