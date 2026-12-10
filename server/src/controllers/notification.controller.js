import { asyncHandler } from '../utils/asyncHandler.js'
import {
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} from './user.controller.js'

export const list = listNotifications
export const markRead = markNotificationRead
export const markAllRead = markAllNotificationsRead
export default asyncHandler
