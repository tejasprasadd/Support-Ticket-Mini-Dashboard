import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();
const passwordHash = await bcrypt.hash('support123', 10);
await prisma.user.upsert({ where: { username: 'support' }, update: { passwordHash }, create: { username: 'support', passwordHash } });
await prisma.$disconnect();
