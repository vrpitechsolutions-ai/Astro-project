import 'dotenv/config';
import { prisma } from '../src/config/database.config';
import { hashPassword } from '../src/lib/security';
import { envConfig } from '../src/config/env.config';

async function main() {
  const email = envConfig.adminSeedEmail.toLowerCase();

  const admin = await prisma.admin.findUnique({
    where: { email },
  });

  if (!admin) {
    throw new Error(`Admin account not found: ${email}`);
  }

  await prisma.admin.update({
    where: { email },
    data: {
      passwordHash: hashPassword(envConfig.adminSeedPassword),
    },
  });

  console.log(`Admin password updated successfully for ${email}`);
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
  });