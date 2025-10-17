import { PrismaClient } from '@prisma/client';

// This is a best practice to prevent multiple instances of Prisma Client
// in a development environment.

declare global {
  // allow global `var` declarations
   
  var prisma: PrismaClient | undefined;
}

const prisma =
  global.prisma ||
  new PrismaClient({
    log: ['query'],
  });

if (process.env.NODE_ENV !== 'production') global.prisma = prisma;

export default prisma;
