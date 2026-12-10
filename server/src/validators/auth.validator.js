import { z } from 'zod'

export const ethereumAddress = z
  .string()
  .regex(/^0x[0-9a-fA-F]{40}$/, 'Must be a valid EVM address')

export const nonceQuerySchema = z.object({
  query: z.object({
    wallet: ethereumAddress,
  }),
})

export const authVerifySchema = z.object({
  body: z.object({
    walletAddress: ethereumAddress,
    message: z.string().min(10).max(2000),
    signature: z.string().regex(/^0x[0-9a-fA-F]+$/, 'Invalid signature format'),
  }),
})

export const updateProfileSchema = z.object({
  body: z
    .object({
      username: z
        .string()
        .min(3)
        .max(32)
        .regex(/^[a-zA-Z0-9_.-]+$/, 'Username may contain letters, numbers, _ . -')
        .optional(),
      fullName: z.string().min(1).max(120).optional(),
      email: z.string().email().max(254).or(z.literal('')).optional(),
      avatar: z.string().url().max(2048).or(z.literal('')).optional(),
      bio: z.string().max(500).optional(),
      location: z.string().max(160).optional(),
    })
    .refine((value) => Object.keys(value).length > 0, {
      message: 'At least one field must be provided',
    }),
})
