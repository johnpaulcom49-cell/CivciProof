import { asyncHandler } from '../utils/asyncHandler.js'
import { prisma } from '../config/database.js'
import {
  serializeUser,
  getUserByWallet,
  updateProfile,
  getMyActivity,
  dashboardOverview,
} from '../services/user.service.js'
import { paginatedResponse, parsePagination } from '../utils/pagination.js'

export const getMe = asyncHandler(async (req, res) => {
  res.json({ success: true, data: { user: serializeUser(req.user) } })
})

export const updateMe = asyncHandler(async (req, res) => {
  const user = await updateProfile(req.user, req.body)
  res.json({ success: true, data: { user: serializeUser(user) } })
})

export const getByWallet = asyncHandler(async (req, res) => {
  const user = await getUserByWallet(req.params.walletAddress)
  res.json({ success: true, data: { user: serializeUser(user) } })
})

export const myActivity = asyncHandler(async (req, res) => {
  const pagination = parsePagination(req.validatedQuery || req.query)
  const { items, total } = await getMyActivity(req.user.id, pagination)
  res.json({ success: true, data: paginatedResponse(items, total, pagination) })
})

export const overview = asyncHandler(async (req, res) => {
  const data = await dashboardOverview(req.user)
  res.json({ success: true, data })
})

export const listNotifications = asyncHandler(async (req, res) => {
  const pagination = parsePagination(req.validatedQuery || req.query)
  const where = { userId: req.user.id }
  if (req.query.unread === 'true') where.isRead = false
  const [total, items] = await prisma.$transaction([
    prisma.notification.count({ where }),
    prisma.notification.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: pagination.skip,
      take: pagination.limit,
    }),
  ])
  res.json({ success: true, data: paginatedResponse(items, total, pagination) })
})

export const markNotificationRead = asyncHandler(async (req, res) => {
  const notification = await prisma.notification.updateMany({
    where: { id: req.params.id, userId: req.user.id },
    data: { isRead: true },
  })
  if (!notification.count) {
    return res.status(404).json({
      success: false,
      message: 'Notification not found',
      code: 'NOT_FOUND',
    })
  }
  const updated = await prisma.notification.findUnique({
    where: { id: req.params.id },
  })
  res.json({ success: true, data: { notification: updated } })
})

export const markAllNotificationsRead = asyncHandler(async (req, res) => {
  const result = await prisma.notification.updateMany({
    where: { userId: req.user.id, isRead: false },
    data: { isRead: true },
  })
  res.json({ success: true, data: { updated: result.count } })
})
