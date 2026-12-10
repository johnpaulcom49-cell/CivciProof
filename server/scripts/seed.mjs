/**
 * Seed clearly-labelled DEMONSTRATION data.
 * No fake contributions/transactions are created: seeded projects have
 * amountRaised = 0 and no financial records. Real financial history only
 * ever comes from verified blockchain transactions / event sync.
 */
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

const DEMO_USERS = [
  { walletAddress: '0x10000000000000000000000000000000000000d1', username: 'demo_steward', fullName: 'Demo Community Steward', location: 'Kisumu County, Kenya', role: 'USER' },
  { walletAddress: '0x20000000000000000000000000000000000000d2', username: 'demo_contractor', fullName: 'Demo Contractor', location: 'Ibadan, Nigeria', role: 'USER' },
  { walletAddress: '0x30000000000000000000000000000000000000d3', username: 'demo_verifier', fullName: 'Demo Verifier', location: 'Kisumu County, Kenya', role: 'USER' },
]

const projects = [
  {
    title: '[DEMO] Community Borehole Restoration',
    description:
      'Demonstration project used to explain the CivicProof workflow. Not a real funding campaign.',
    category: 'Water & boreholes',
    communityName: 'Kisumu Water Trust (demo)',
    location: 'Kisumu County, Kenya',
    fundingTarget: '18000000000', // 18,000 tUSD8 in base units (illustrative)
    contractorWallet: DEMO_USERS[1].walletAddress,
    contractorDescription: 'Demo contractor profile for seeded data.',
    approvalThreshold: 6000,
    status: 'FUNDING',
  },
  {
    title: '[DEMO] Solar Streetlight Installation',
    description:
      'Demonstration project used to explain verification. Not a real funding campaign.',
    category: 'Energy & electrical',
    communityName: 'Ibadan Neighbourhood Assembly (demo)',
    location: 'Ibadan, Nigeria',
    fundingTarget: '18000000000',
    contractorWallet: DEMO_USERS[1].walletAddress,
    contractorDescription: 'Demo contractor profile for seeded data.',
    approvalThreshold: 6000,
    status: 'FUNDING',
  },
]

function slugify(title) {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

async function main() {
  const users = {}
  for (const demo of DEMO_USERS) {
    users[demo.walletAddress] = await prisma.user.upsert({
      where: { walletAddress: demo.walletAddress },
      create: demo,
      update: {},
    })
    console.log('seeded demo user', demo.username)
  }

  for (const data of projects) {
    const slug = slugify(data.title)
    const project = await prisma.project.upsert({
      where: { slug },
      create: {
        ...data,
        slug,
        creatorId: users[DEMO_USERS[0].walletAddress].id,
      },
      update: {},
    })
    await prisma.verifier.upsert({
      where: {
        projectId_walletAddress: {
          projectId: project.id,
          walletAddress: DEMO_USERS[2].walletAddress,
        },
      },
      create: {
        projectId: project.id,
        walletAddress: DEMO_USERS[2].walletAddress,
        userId: users[DEMO_USERS[2].walletAddress].id,
      },
      update: {},
    })
    await prisma.projectActivity.upsert({
      where: { id: `${project.id}-seed-activity` },
      create: {
        id: `${project.id}-seed-activity`,
        projectId: project.id,
        userId: users[DEMO_USERS[0].walletAddress].id,
        activityType: 'PROJECT_CREATED',
        description: 'Seeded demonstration project (no on-chain activity)',
      },
      update: {},
    })
    console.log('seeded demo project', slug)
  }
  console.log('Seed complete. All seeded records are labelled DEMO and carry no financial history.')
}

main()
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
