import { PrismaClient } from '@prisma/client'

export const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'production' ? ['warn', 'error'] : ['warn'],
})

export async function checkDatabase() {
  await prisma.$queryRaw`SELECT 1`
  return true
}

export async function disconnectDatabase() {
  await prisma.$disconnect()
}
