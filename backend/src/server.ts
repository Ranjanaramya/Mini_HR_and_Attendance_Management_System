import { createApp } from './app';
import { connectDatabase, disconnectDatabase } from './config/db';
import { env } from './config/env';
import { seedDatabase } from './utils/seedData';

async function bootstrap() {
  try {
    const { isInMemory } = await connectDatabase();

    if (isInMemory) {
      await seedDatabase();
    }

    const app = createApp();
    const server = app.listen(env.PORT, () => {
      console.log(`[Server] WorkPulse HR API running on http://localhost:${env.PORT}`);
      console.log(`[Server] Environment: ${env.NODE_ENV} | Timezone: ${env.APP_TIMEZONE}`);
    });

    const shutdown = async (signal: string) => {
      console.log(`\n[Server] Received ${signal}. Shutting down gracefully...`);
      server.close(async () => {
        await disconnectDatabase();
        process.exit(0);
      });
    };

    process.on('SIGINT', () => void shutdown('SIGINT'));
    process.on('SIGTERM', () => void shutdown('SIGTERM'));
  } catch (error) {
    console.error('[Server] Failed to start:', error);
    process.exit(1);
  }
}

void bootstrap();
