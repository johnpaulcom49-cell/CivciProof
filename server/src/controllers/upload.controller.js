import { asyncHandler } from '../utils/asyncHandler.js'
import { prisma } from '../config/database.js'
import { uploadBufferToCloudinary, destroyCloudinaryAsset } from '../services/upload.service.js'
import { getProjectByIdOrSlug } from '../services/project.service.js'
import { ApiError } from '../utils/ApiError.js'

const IMAGE_TYPES = new Set(['COVER', 'PHOTO', 'EVIDENCE', 'DOCUMENT'])

function assertProjectImageAccess(user, project) {
  const isCreator = project.creatorId === user.id
  const isContractor =
    project.contractorWallet.toLowerCase() === user.walletAddress.toLowerCase()
  const isAdmin = user.role === 'COMMUNITY_ADMIN'
  if (!isCreator && !isContractor && !isAdmin) {
    throw new ApiError(403, 'You cannot modify images for this project', 'FORBIDDEN')
  }
}

/** POST /api/uploads — generic authenticated upload (returns URL + publicId). */
export const uploadGeneric = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'No file was provided', 'NO_FILE')
  }
  const imageType = IMAGE_TYPES.has(req.body.imageType) ? req.body.imageType : 'PHOTO'
  const folder = `civicproof/users/${req.user.walletAddress}/${imageType.toLowerCase()}`
  const result = await uploadBufferToCloudinary(req.file.buffer, {
    folder,
    resourceType: req.file.mimetype.startsWith('image/') ? 'image' : 'raw',
  })
  res.status(201).json({
    success: true,
    data: {
      imageUrl: result.secure_url,
      publicId: result.public_id,
      imageType,
      resourceType: result.resource_type,
      bytes: result.bytes,
    },
  })
})

/** POST /api/projects/:id/images — upload and attach to a project. */
export const uploadProjectImage = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'No file was provided', 'NO_FILE')
  }
  const project = await getProjectByIdOrSlug(req.params.id)
  assertProjectImageAccess(req.user, project)
  const imageType = IMAGE_TYPES.has(req.body.imageType) ? req.body.imageType : 'PHOTO'
  const folder = `civicproof/projects/${project.id}/${imageType.toLowerCase()}`
  const result = await uploadBufferToCloudinary(req.file.buffer, {
    folder,
    resourceType: req.file.mimetype.startsWith('image/') ? 'image' : 'raw',
  })
  const image = await prisma.projectImage.create({
    data: {
      projectId: project.id,
      imageUrl: result.secure_url,
      publicId: result.public_id,
      imageType,
    },
  })
  if (imageType === 'COVER') {
    await prisma.project.update({
      where: { id: project.id },
      data: { coverImage: result.secure_url },
    })
  }
  res.status(201).json({ success: true, data: { image } })
});

/** DELETE /api/projects/:id/images/:imageId */
export const deleteProjectImage = asyncHandler(async (req, res) => {
  const project = await getProjectByIdOrSlug(req.params.id)
  assertProjectImageAccess(req.user, project)
  const image = await prisma.projectImage.findFirst({
    where: { id: req.params.imageId, projectId: project.id },
  })
  if (!image) {
    throw new ApiError(404, 'Project image not found', 'IMAGE_NOT_FOUND')
  }
  await destroyCloudinaryAsset(image.publicId)
  await prisma.projectImage.delete({ where: { id: image.id } })
  res.json({ success: true, data: { deleted: true } })
})
