import { asyncHandler } from '../utils/asyncHandler.js'
import { prisma } from '../config/database.js'
import {
  createProject,
  listProjects,
  getProjectByIdOrSlug,
  updateProject,
  deleteProject,
  getProjectActivity,
  serializeProject,
} from '../services/project.service.js'
import { paginatedResponse, parsePagination } from '../utils/pagination.js'

export const create = asyncHandler(async (req, res) => {
  const project = await createProject(req.user, req.body)
  res.status(201).json({ success: true, data: { project: serializeProject(project) } })
})

export const list = asyncHandler(async (req, res) => {
  const query = {
    page: 1,
    limit: 20,
    sort: 'newest',
    ...(req.validatedQuery || {}),
  }
  const { items, total } = await listProjects(query)
  res.json({
    success: true,
    data: paginatedResponse(
      items.map(serializeProject),
      total,
      { page: query.page, limit: query.limit },
    ),
  })
})

export const featured = asyncHandler(async (req, res) => {
  const { items } = await listProjects({
    page: 1,
    limit: 6,
    featured: true,
    sort: 'raised-desc',
  })
  res.json({ success: true, data: { projects: items.map(serializeProject) } })
})

export const getOne = asyncHandler(async (req, res) => {
  const project = await getProjectByIdOrSlug(req.params.id)
  const full = await prisma.project.findUnique({
    where: { id: project.id },
    include: {
      creator: true,
      images: true,
      verifiers: { include: { user: true } },
      contributions: {
        orderBy: { createdAt: 'desc' },
        take: 50,
        include: { contributor: true },
      },
      _count: { select: { contributions: true } },
    },
  })
  res.json({
    success: true,
    data: { project: { ...serializeProject(full), contributorCount: full._count.contributions } },
  })
})

export const update = asyncHandler(async (req, res) => {
  const project = await updateProject(req.user, req.params.id, req.body)
  res.json({ success: true, data: { project: serializeProject(project) } })
})

export const remove = asyncHandler(async (req, res) => {
  const result = await deleteProject(req.user, req.params.id)
  res.json({ success: true, data: result })
})

export const myProjects = asyncHandler(async (req, res) => {
  const pagination = parsePagination(req.validatedQuery || req.query)
  const where = { creatorId: req.user.id }
  const [total, items] = await prisma.$transaction([
    prisma.project.count({ where }),
    prisma.project.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: pagination.skip,
      take: pagination.limit,
      include: { creator: true, images: true },
    }),
  ])
  res.json({
    success: true,
    data: paginatedResponse(items.map(serializeProject), total, pagination),
  })
})

export const activity = asyncHandler(async (req, res) => {
  const project = await getProjectByIdOrSlug(req.params.id)
  const pagination = parsePagination(req.validatedQuery || req.query)
  const { items, total } = await getProjectActivity(project.id, pagination)
  res.json({ success: true, data: paginatedResponse(items, total, pagination) })
})

export const projectContributions = asyncHandler(async (req, res) => {
  const { listProjectContributions } = await import('../services/contribution.service.js')
  const project = await getProjectByIdOrSlug(req.params.id)
  const pagination = parsePagination(req.validatedQuery || req.query)
  const { items, total } = await listProjectContributions(project.id, pagination)
  res.json({ success: true, data: paginatedResponse(items, total, pagination) })
})
