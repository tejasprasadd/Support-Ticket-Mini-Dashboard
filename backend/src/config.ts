import 'dotenv/config';

export const config = {
  port: Number(process.env.PORT ?? 4000),
  databaseUrl: process.env.DATABASE_URL ?? 'postgresql://support:support@localhost:5432/support_dashboard?schema=public',
  jwtSecret: process.env.JWT_SECRET ?? 'development-only-secret-change-me',
};
