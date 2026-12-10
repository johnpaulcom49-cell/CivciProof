import { asyncHandler } from '../utils/asyncHandler.js'
import {
  verifyAndRecordContribution,
  listMyContributions,
  listProjectContributions,
} from '../services/contribution.service.js'
import { getProjectByIdOrSlug } from '../services/project.service.js'
import { paginatedResponse, parsePagination } from '../utils/pagination.js'

export const verify = asyncHandler(async (req, res) => {
  const contribution = await verifyAndRecordContribution(
    req.user,
    req.body.transactionHash,
  )
  res.status(201).json({ success: true, data: { contribution } })
})

export const myContributions = asyncHandler(async (req, res) => {
  const pagination = parsePagination(req.validatedQuery || req.query)
  const { items, total } = await listMyContributions(req.user.id, pagination)
  res.json({ success: true, data: paginatedResponse(items, total, pagination) })
})

export const forProject = asyncHandler(async (req, res) => {
  const project = await getProjectByIdOrSlug(req.params.projectId)
  const pagination = parsePagination(req.validatedQuery || req.query)
  const { items, total } = await listProjectContributions(project.id, pagination)
  res.json({ success: true, data: paginatedResponse(items, total, pagination) })
})
