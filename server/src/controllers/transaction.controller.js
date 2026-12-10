import { asyncHandler } from '../utils/asyncHandler.js'
import {
  listMyTransactions,
  getTransactionByHash,
} from '../services/transaction.service.js'
import { paginatedResponse, parsePagination } from '../utils/pagination.js'

export const list = asyncHandler(async (req, res) => {
  const pagination = parsePagination(req.validatedQuery || req.query)
  const { items, total } = await listMyTransactions(req.user, req.query, pagination)
  res.json({ success: true, data: paginatedResponse(items, total, pagination) })
})

export const getByHash = asyncHandler(async (req, res) => {
  const transaction = await getTransactionByHash(req.user, req.params.hash)
  res.json({ success: true, data: { transaction } })
})
