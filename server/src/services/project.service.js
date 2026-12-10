import { formatUnits, parseUnits } from 'viem'
import { prisma } from '../config/database.js'
import { config } from '../config/environment.js'
import { ApiError } from '../utils/ApiError.js'
import { notifyUser, findUserByWallet } from './notification.service.js'

const DECIMALS = config.chain.tusd8Decimals

export function toBaseUnits(humanAmount) {
  return parseUnits(String(humanAmount), DECIMALS).toString()
}

export function toHumanUnits(baseUnits) {
  if (baseUnits === null || baseUnits === undefined) return null
  return formatUnits(BigInt(baseUnits.toString()), DECIMALS)
}

export function serializeProject(project) {
  if (!project) return null
  const { fundingTarget, amountRaised, ...rest } = project
  return {
    ...rest,
    fundingDeadline: project.fundingDeadline?.toISOString() ?? null,
    verificationDeadline: project.verificationDeadline?.toISOString() ?? null,
    // Exact integer base units as strings — clients must not float-parse money.
    fundingTargetBaseUnits: fundingTarget?.toString() ?? '0',
    amountRaisedBaseUnits: amountRaised?.toString() ?? '0',
    fundingTarget: toHumanUnits(fundingTarget),
    amountRaised: toHumanUnits(amountRaised),
  }
}

function slugify(title) {
  const base = String(title)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 80)
  return base || 'project'
}

async function uniqueSlug(title) {
  const base = slugify(title)
  let candidate = base
  let suffix = 2
  // Bounded loop; slugs are short and collisions are rare.
  for (let attempt = 0; attempt < 50; attempt += 1) {
    const existing = await prisma.project.findUnique({
      where: { slug: candidate },
      select: { id: true },
    })
    if (!existing) return candidate
    candidate = `${base}-${suffix}`
    suffix += 1
  }
  return `${base}-${Date.now()}`
}

export async function createProject(user, data) {
  const slug = await uniqueSlug(data.title)
  const fundingTarget = toBaseUnits(data.fundingTarget)

  const project = await prisma.$transaction(async (tx) => {
    const created = await tx.project.create({
      data: {
        title: data.title,
        slug,
        description: data.description ?? '',
        category: data.category ?? 'Other',
        communityName: data.communityName ?? '',
        location: data.location ?? '',
        coverImage: data.coverImage ?? null,
        fundingTarget,
        contractorWallet: data.contractorWallet.toLowerCase(),
        contractorDescription: data.contractorDescription ?? '',
        disputeResolverWallet: data.disputeResolverWallet?.toLowerCase() ?? null,
        creatorId: user.id,
        contractProjectId: data.contractProjectId ?? null,
        contractAddress: data.contractAddress ?? null,
        fundingDeadline: data.fundingDeadline ? new Date(data.fundingDeadline) : null,
        verificationDeadline: data.verificationDeadline
          ? new Date(data.verificationDeadline)
          : null,
        challengePeriod: data.challengePeriod ?? null,
        approvalThreshold: data.approvalThreshold ?? 6000,
        status: data.status ?? 'DRAFT',
        transactionHash: data.transactionHash ?? null,
      },
      include: { creator: true, images: true, verifiers: true },
    })

    if (data.images?.length) {
      await tx.projectImage.createMany({
        data: data.images.map((image) => ({
          projectId: created.id,
          imageUrl: image.imageUrl,
          publicId: image.publicId,
          imageType: image.imageType ?? 'PHOTO',
        })),
      })
    }

    if (data.verifierWallets?.length) {
      const wallets = [
        ...new Set(data.verifierWallets.map((w) => w.toLowerCase())),
      ].filter(
        (w) =>
          w !== user.walletAddress.toLowerCase() &&
          w !== data.contractorWallet.toLowerCase() &&
          w !== (data.disputeResolverWallet || '').toLowerCase(),
      )
      for (const walletAddress of wallets) {
        const verifierUser = await tx.user.findUnique({
          where: { walletAddress },
          select: { id: true },
        })
        await tx.verifier.create({
          data: {
            projectId: created.id,
            walletAddress,
            userId: verifierUser?.id ?? null,
            isAuthorized: true,
          },
        })
      }
    }

    await tx.projectActivity.create({
      data: {
        projectId: created.id,
        userId: user.id,
        activityType: 'PROJECT_CREATED',
        description: `Project "${created.title}" was created`,
        metadata: { slug: created.slug },
      },
    })

    return created
  })

  await notifyUser(user.id, {
    title: 'Project created',
    message: `"${project.title}" was saved successfully.`,
    type: 'PROJECT_CREATED',
    relatedProjectId: project.id,
  })

  return prisma.project.findUnique({
    where: { id: project.id },
    include: { creator: true, images: true, verifiers: true },
  })
}

export async function findProjectRecord(idOrSlug) {
  if (!idOrSlug) return null
  const byId = await prisma.project.findUnique({ where: { id: idOrSlug } })
  if (byId) return byId
  const bySlug = await prisma.project.findUnique({ where: { slug: idOrSlug } })
  if (bySlug) return bySlug
  if (/^\d+$/.test(idOrSlug)) {
    return prisma.project.findUnique({
      where: { contractProjectId: Number(idOrSlug) },
    })
  }
  return null
}

export async function getProjectByIdOrSlug(idOrSlug) {
  const project = await findProjectRecord(idOrSlug)
  if (!project) {
    throw new ApiError(404, 'Project not found', 'PROJECT_NOT_FOUND')
  }
  return project
}

export async function listProjects(query) {
  const where = {}
  if (query.status) where.status = query.status
  else where.status = { not: 'ARCHIVED' }
  if (query.category) where.category = query.category
  if (query.location) where.location = { contains: query.location, mode: 'insensitive' }
  if (query.search) {
    where.OR = [
      { title: { contains: query.search, mode: 'insensitive' } },
      { description: { contains: query.search, mode: 'insensitive' } },
      { communityName: { contains: query.search, mode: 'insensitive' } },
      { location: { contains: query.search, mode: 'insensitive' } },
    ]
  }
  if (query.featured === true) {
    where.status = { in: ['FUNDING', 'FUNDED'] }
  }

  const orderBy =
    query.sort === 'oldest'
      ? { createdAt: 'asc' }
      : query.sort === 'target-desc'
        ? { fundingTarget: 'desc' }
        : query.sort === 'raised-desc'
          ? { amountRaised: 'desc' }
          : { createdAt: 'desc' }

  const [total, items] = await prisma.$transaction([
    prisma.project.count({ where }),
    prisma.project.findMany({
      where,
      orderBy,
      skip: (query.page - 1) * query.limit,
      take: query.limit,
      include: { creator: true, images: { take: 1 } },
    }),
  ])
  return { items, total }
}

export function assertCanManageProject(user, project) {
  const isCreator = project.creatorId === user.id
  const isAdmin = user.role === 'COMMUNITY_ADMIN'
  if (!isCreator && !isAdmin) {
    throw new ApiError(403, 'Only the project creator or an admin can do this', 'FORBIDDEN')
  }
}

export async function updateProject(user, idOrSlug, data) {
  const project = await getProjectByIdOrSlug(idOrSlug)
  assertCanManageProject(user, project)

  if (data.status === 'CANCELLED') {
    const contributions = await prisma.contribution.count({
      where: { projectId: project.id, status: 'CONFIRMED' },
    })
    if (contributions > 0) {
      throw new ApiError(
        409,
        'A project with confirmed contributions cannot be cancelled',
        'HAS_CONTRIBUTIONS',
      )
    }
  }
  if (
    data.contractProjectId &&
    project.contractProjectId &&
    data.contractProjectId !== project.contractProjectId
  ) {
    throw new ApiError(409, 'Project is already linked to a different contract project', 'CONTRACT_LINK_CONFLICT')
  }
  if (project.status === 'ARCHIVED' && data.status && data.status !== 'ARCHIVED') {
    throw new ApiError(409, 'Archived projects cannot be restored via update', 'ARCHIVED')
  }

  const updated = await prisma.project.update({
    where: { id: project.id },
    data,
    include: { creator: true, images: true, verifiers: true },
  })
  await prisma.projectActivity.create({
    data: {
      projectId: project.id,
      userId: user.id,
      activityType: 'PROJECT_UPDATED',
      description: 'Project details were updated',
      metadata: { fields: Object.keys(data) },
    },
  })
  return updated
}

/**
 * Deletion is archival whenever financial history exists — confirmed
 * contributions or a creation transaction must never be destroyed.
 */
export async function deleteProject(user, idOrSlug) {
  const project = await getProjectByIdOrSlug(idOrSlug)
  assertCanManageProject(user, project)

  const [contributions, transactions] = await prisma.$transaction([
    prisma.contribution.count({ where: { projectId: project.id } }),
    prisma.transaction.count({ where: { projectId: project.id } }),
  ])

  if (contributions > 0 || transactions > 0 || project.transactionHash) {
    const archived = await prisma.project.update({
      where: { id: project.id },
      data: { status: 'ARCHIVED' },
    })
    await prisma.projectActivity.create({
      data: {
        projectId: project.id,
        userId: user.id,
        activityType: 'PROJECT_ARCHIVED',
        description: 'Project was archived (financial history preserved)',
      },
    })
    return { archived: true, project: archived }
  }

  await prisma.project.delete({ where: { id: project.id } })
  return { archived: false, deleted: true }
}

export async function getProjectActivity(projectId, pagination) {
  const [total, items] = await prisma.$transaction([
    prisma.projectActivity.count({ where: { projectId } }),
    prisma.projectActivity.findMany({
      where: { projectId },
      orderBy: { createdAt: 'desc' },
      skip: pagination.skip,
      take: pagination.limit,
      include: { user: true },
    }),
  ])
  return { items, total }
}

export async function findUserByWalletAddress(walletAddress) {
  return findUserByWallet(walletAddress)
}
