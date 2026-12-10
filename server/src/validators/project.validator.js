import { z } from 'zod'
import { ethereumAddress } from './auth.validator.js'

const decimalAmount = z
  .string()
  .regex(/^\d+(\.\d+)?$/, 'Amount must be a non-negative decimal string')

export const createProjectSchema = z.object({
  body: z.object({
    title: z.string().min(3).max(160),
    description: z.string().max(20000).default(''),
    category: z.string().min(1).max(80).default('Other'),
    communityName: z.string().max(160).default(''),
    location: z.string().max(200).default(''),
    coverImage: z.string().url().max(2048).optional(),
    // Token amount in human units (e.g. "1500.5" tUSD8); converted to base
    // units server-side. Floats from JSON clients are rejected by regex.
    fundingTarget: decimalAmount,
    contractorWallet: ethereumAddress,
    contractorDescription: z.string().max(5000).default(''),
    disputeResolverWallet: ethereumAddress.optional(),
    contractProjectId: z.number().int().positive().optional(),
    contractAddress: ethereumAddress.optional(),
    fundingDeadline: z.string().datetime().optional(),
    verificationDeadline: z.string().datetime().optional(),
    challengePeriod: z.number().int().min(0).max(365 * 24 * 3600).optional(),
    approvalThreshold: z.number().int().min(1).max(10000).default(6000),
    status: z.enum(['DRAFT', 'FUNDING']).default('DRAFT'),
    transactionHash: z
      .string()
      .regex(/^0x[0-9a-fA-F]{64}$/)
      .optional(),
    verifierWallets: z.array(ethereumAddress).max(25).default([]),
    images: z
      .array(
        z.object({
          imageUrl: z.string().url(),
          publicId: z.string().max(512),
          imageType: z.enum(['COVER', 'PHOTO', 'EVIDENCE', 'DOCUMENT']).default('PHOTO'),
        }),
      )
      .max(20)
      .default([]),
  }),
})

export const updateProjectSchema = z.object({
  body: z
    .object({
      title: z.string().min(3).max(160).optional(),
      description: z.string().max(20000).optional(),
      category: z.string().min(1).max(80).optional(),
      communityName: z.string().max(160).optional(),
      location: z.string().max(200).optional(),
      coverImage: z.string().url().max(2048).optional(),
      contractorDescription: z.string().max(5000).optional(),
      status: z
        .enum(['DRAFT', 'FUNDING', 'CANCELLED', 'ARCHIVED'])
        .optional(),
      contractProjectId: z.number().int().positive().optional(),
      contractAddress: ethereumAddress.optional(),
      transactionHash: z
        .string()
        .regex(/^0x[0-9a-fA-F]{64}$/)
        .optional(),
    })
    .refine((value) => Object.keys(value).length > 0, {
      message: 'At least one field must be provided',
    }),
})

export const listProjectsQuerySchema = z.object({
  query: z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    search: z.string().max(200).optional(),
    category: z.string().max(80).optional(),
    status: z.string().max(40).optional(),
    location: z.string().max(200).optional(),
    sort: z.enum(['newest', 'oldest', 'target-desc', 'raised-desc']).default('newest'),
    featured: z.coerce.boolean().optional(),
  }),
})
