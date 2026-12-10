import { asyncHandler } from '../utils/asyncHandler.js'
import {
  addVerifier,
  listVerifiers,
  submitEvidence,
  recordVerification,
  listProjectVerifications,
  pendingVerificationsForUser,
  myVerifications,
  verificationStatus,
} from '../services/verification.service.js'
import { serializeProject } from '../services/project.service.js'

export const addVerifierHandler = asyncHandler(async (req, res) => {
  const verifier = await addVerifier(req.user, req.params.id, req.body.walletAddress)
  res.status(201).json({ success: true, data: { verifier } })
})

export const getVerifiers = asyncHandler(async (req, res) => {
  const verifiers = await listVerifiers(req.params.id)
  res.json({ success: true, data: { verifiers } })
})

export const postEvidence = asyncHandler(async (req, res) => {
  const project = await submitEvidence(req.user, req.params.id, req.body)
  res.status(201).json({ success: true, data: { project: serializeProject(project) } })
})

export const postVerification = asyncHandler(async (req, res) => {
  const verification = await recordVerification(req.user, req.params.id, req.body)
  res.status(201).json({ success: true, data: { verification } })
})

export const recordFlat = asyncHandler(async (req, res) => {
  if (!req.body.projectId) {
    return res.status(400).json({
      success: false,
      message: 'projectId is required in the request body',
      code: 'PROJECT_ID_REQUIRED',
    })
  }
  const verification = await recordVerification(req.user, req.body.projectId, req.body)
  res.status(201).json({ success: true, data: { verification } })
})

export const getProjectVerifications = asyncHandler(async (req, res) => {
  const verifications = await listProjectVerifications(req.params.id)
  res.json({ success: true, data: { verifications } })
})

export const getPending = asyncHandler(async (req, res) => {
  const projects = await pendingVerificationsForUser(req.user)
  res.json({
    success: true,
    data: { projects: projects.map(serializeProject) },
  })
})

export const getMine = asyncHandler(async (req, res) => {
  const verifications = await myVerifications(req.user)
  res.json({ success: true, data: { verifications } })
})

export const getStatus = asyncHandler(async (req, res) => {
  const status = await verificationStatus(req.params.id)
  res.json({ success: true, data: status })
})
