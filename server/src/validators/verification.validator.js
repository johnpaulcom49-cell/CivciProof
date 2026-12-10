import { z } from 'zod'
import { ethereumAddress } from './auth.validator.js'

export const addVerifierSchema = z.object({
  body: z.object({
    walletAddress: ethereumAddress,
  }),
})

export const submitEvidenceSchema = z.object({
  body: z.object({
    description: z.string().min(20).max(10000),
    evidenceHash: z
      .string()
      .regex(/^0x[0-9a-fA-F]{64}$/, 'Must be a bytes32 hash')
      .optional(),
    evidenceURI: z.string().min(1).max(4096).optional(),
    transactionHash: z
      .string()
      .regex(/^0x[0-9a-fA-F]{64}$/)
      .optional(),
  }),
})

export const recordVerificationSchema = z.object({
  body: z.object({
    projectId: z.string().min(1).max(64).optional(),
    decision: z.enum(['APPROVED', 'REJECTED']),
    reason: z.string().max(4096).default(''),
    transactionHash: z
      .string()
      .regex(/^0x[0-9a-fA-F]{64}$/, 'Must be a transaction hash'),
  }),
})

export const createDisputeSchema = z.object({
  body: z.object({
    reason: z.string().min(10).max(4096),
    evidenceUrl: z.string().url().max(2048).optional(),
    transactionHash: z
      .string()
      .regex(/^0x[0-9a-fA-F]{64}$/)
      .optional(),
  }),
})

export const resolveDisputeSchema = z.object({
  body: z.object({
    resolution: z.string().min(1).max(4096),
    releaseFunds: z.boolean().optional(),
    transactionHash: z
      .string()
      .regex(/^0x[0-9a-fA-F]{64}$/)
      .optional(),
  }),
})
