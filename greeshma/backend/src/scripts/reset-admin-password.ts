
import { prisma } from '../config/database.config';
import { hashPassword } from '../lib/security';

async function main() {
  const email = process.env.ADMIN_RESET_EMAIL?.trim().toLowerCase();

  // Enter a new temporary development password locally.
  const newPassword = process.env.ADMIN_RESET_PASSWORD;

  if (!email) {
    throw new Error('Set ADMIN_RESET_EMAIL to the admin account email.');
  }

  if (!newPassword || newPassword.length < 12) {
    throw new Error('Set ADMIN_RESET_PASSWORD to a password of at least 12 characters.');
  }

  const admin = await prisma.admin.findUnique({
    where: { email: email.toLowerCase() },
  });

  if (!admin) {
    throw new Error('Admin account not found.');
  }

  await prisma.admin.update({
    where: { id: admin.id },
    data: {
      passwordHash: hashPassword(newPassword),
    },
  });

  console.log('Admin password hash updated successfully.');
}

main()
  .catch((error) => {
    console.error('Password reset failed:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
