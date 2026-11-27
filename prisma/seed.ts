import { prisma, ensureDatabaseSchema } from '../server/lib/prisma.ts';
import { seedDatabase } from '../server/lib/seedData.ts';

async function main() {
  console.log('Seeding Campus Lost & Found local dummy database...');
  await ensureDatabaseSchema(prisma);
  const summary = await seedDatabase(prisma, true);
  console.log(
    `Seeded ${summary.users} users, ${summary.items} items, ${summary.claims} claims, ${summary.notifications} notifications, ${summary.messages} messages, and ${summary.logs} activity logs.`
  );
}

main()
  .catch((err) => {
    console.error('Error seeding database:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
