import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import argon2 from 'argon2';

const defaultEmail = 'admin@navipay.local';
const defaultPassword = 'NaviAdmin@2026!';
const email = process.argv[2]?.toLowerCase().trim() || defaultEmail;
const password = process.argv[3] || defaultPassword;

const passwordHash = await argon2.hash(password, {
  type: argon2.argon2id,
  memoryCost: 65536,
  timeCost: 3,
  parallelism: 4,
  hashLength: 32,
});

const prisma = new PrismaClient();

try {
  const user = await prisma.user.upsert({
    where: { email },
    create: {
      email,
      passwordHash,
      role: 'ADMIN',
      isVerified: true,
    },
    update: {
      passwordHash,
      role: 'ADMIN',
      isVerified: true,
    },
    select: { id: true, email: true, role: true, isVerified: true },
  });

  console.log(`Promoted ${user.email} to ${user.role}. Verified: ${user.isVerified}`);
  console.log(`Admin password: ${password}`);
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Unable to promote user.');
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
