import { connectDatabase, disconnectDatabase } from '../config/db';
import { seedDatabase } from '../utils/seedData';

async function runSeed() {
  try {
    await connectDatabase();
    await seedDatabase();
    console.log('[Seed] Database seeding complete.');
    await disconnectDatabase();
    process.exit(0);
  } catch (error) {
    console.error('[Seed] Error seeding database:', error);
    process.exit(1);
  }
}

void runSeed();
