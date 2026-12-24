import { prisma } from './config/database.config';
import { hashPassword, newTotpSecret } from "./security";

async function main() {
  const { ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME = "Admin" } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD");

  const email = ADMIN_EMAIL.trim().toLowerCase();
  const data = { passwordHash: await hashPassword(ADMIN_PASSWORD), totpSecret: newTotpSecret() };
  await prisma.admin.upsert({ where: { email }, update: data, create: { email, name: ADMIN_NAME, ...data } });
  console.log(`Authenticator setup key: ${data.totpSecret}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());