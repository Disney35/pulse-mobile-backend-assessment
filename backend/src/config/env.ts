import dotenv from 'dotenv';
dotenv.config();
export const env = {
  port: Number(process.env.PORT ?? 4000),
  jwtSecret: process.env.JWT_SECRET ?? 'local-only-change-me',
  databaseFile: process.env.DATABASE_FILE ?? './pulse.sqlite',
  otpTtlSeconds: Number(process.env.OTP_TTL_SECONDS ?? 300),
  isProduction: process.env.NODE_ENV === 'production',
};
if (env.isProduction && env.jwtSecret === 'local-only-change-me') throw new Error('JWT_SECRET must be configured in production');
