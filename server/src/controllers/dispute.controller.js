import { asyncHandler } from '../utils/asyncHandler.js'
import {
  createDispute,
  listDisputes,
  getDispute,
  listMyDisputes,
  resolveDispute,
} from '../services/dispute.service.js'
import { paginatedResponse, parsePagination } from '../utils/pagination.js'

export const create = asyncHandler(async (req, res) => {
  const dispute = await createDispute(req.user, req.params.id, req.body)
  res.status(201).json({ success: true, data: { dispute } })
})

export const list = asyncHandler(async (req, res) => {
  const pagination = parsePagination(req.validatedQuery || req.query)
  const { items, total } = await listDisputes(req.user, pagination)
  res.json({ success: true, data: paginatedResponse(items, total, pagination) })
})

export const getOne = asyncHandler(async (req, res) => {
  const dispute = await getDispute(req.user, req.params.id)
  res.json({ success: true, data: { dispute } })
})

export const mine = asyncHandler(async (req, res) => {
  const pagination = parsePagination(req.validatedQuery || req.query)
  const { items, total } = await listMyDisputes(req.user, pagination)
  res.json({ success: true, data: paginatedResponse(items, total, pagination) })
})

export const resolve = asyncHandler(async (req, res) => {
  const dispute = await resolveDispute(req.user, req.params.id, req.body)
  res.json({ success: true, data: { dispute } })
})
