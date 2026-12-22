import 'dotenv/config';
import { upsertSeedData } from './queries.ts';

async function main() {
  const result = await upsertSeedData();
  console.log('Seed completed:', result);
  process.exit(0);
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
