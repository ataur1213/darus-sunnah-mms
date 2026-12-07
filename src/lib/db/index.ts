import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { authSchema } from './schema';

const isNextBuild = process.env.NEXT_PHASE === 'phase-production-build';
const connectionString = process.env.DATABASE_URL ?? (isNextBuild
  ? 'postgresql://build:build@localhost:5432/build'
  : undefined);

if (!connectionString) {
  throw new Error('DATABASE_URL is required to use authentication.');
}

export const db = drizzle(neon(connectionString), { schema: authSchema });
