import { z } from 'zod'

export const verifyContributionSchema = z.object({
  body: z.object({
    transactionHash: z
      .string()
      .regex(/^0x[0-9a-fA-F]{64}$/, 'Must be a transaction hash'),
    // Optional hints only: the backend re-derives contributor, project,
    // amount and token from the chain receipt + contract events and never
    // trusts values supplied here.
    projectId: z.string().min(1).max(64).optional(),
  }),
})
