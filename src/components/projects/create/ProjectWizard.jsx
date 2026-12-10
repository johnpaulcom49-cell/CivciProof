import { useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  BookOpen,
  CircleAlert,
  Clock3,
  Coins,
  FileText,
  ImagePlus,
  Info,
  MapPin,
  Save,
  ShieldCheck,
  Users,
  Wallet,
} from 'lucide-react'
import { Badge } from '@/components/common/Badge'
import { Button } from '@/components/common/Button'
import { TransactionProgress } from '@/components/web3/TransactionProgress'
import { useNotifications } from '@/context/NotificationContext'
import { useWallet } from '@/context/WalletContext'
import {
  createProjectOnChain,
  describeEscrowError,
  isEscrowConfigured,
} from '@/services/escrow'
import { isApiConfigured, projectsApi } from '@/services/api'
import {
  createImagePreview,
  hashFile,
  saveLocalProjectDraft,
} from '@/services/projects'
import { cn } from '@/utils/cn'
import {
  COVER_MAX_MB,
  DOCUMENT_MAX_MB,
  DOCUMENT_MIME_TYPES,
  IMAGE_MIME_TYPES,
  MAX_DOCUMENTS,
  MAX_PHOTOS,
  PHOTO_MAX_MB,
  WIZARD_STEPS,
  emptyEvidence,
  estimatePublishReadiness,
  evidenceFromProject,
  firstStepWithErrors,
  formFromProject,
  formatDisplayDate,
  getVerifierAddresses,
  validateAll,
  validateStep,
} from './wizardHelpers'
import {
  EvidenceStep,
  FundingStep,
  ProjectInfoStep,
  VerificationStep,
} from './ProjectFormSteps'
import { ProjectReview } from './ProjectReview'

const stepComponents = {
  information: ProjectInfoStep,
  funding: FundingStep,
  verification: VerificationStep,
  evidence: EvidenceStep,
  review: ProjectReview,
}

const stepIcons = {
  information: MapPin,
  funding: Coins,
  verification: ShieldCheck,
  evidence: ImagePlus,
  review: BadgeCheck,
}

function fileId(name) {
  return `${name}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 7)}`
}

const DOCUMENT_EXTENSIONS = [
  'pdf',
  'doc',
  'docx',
  'xls',
  'xlsx',
  'csv',
  'txt',
  'jpg',
  'jpeg',
  'png',
  'webp',
]

function isAllowedDocument(file) {
  if (DOCUMENT_MIME_TYPES.includes(file.type)) return true
  const extension = String(file.name || '').split('.').pop()?.toLowerCase()
  return DOCUMENT_EXTENSIONS.includes(extension)
}

function formatClock(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)
}

function StepProgress({ step, onSelect }) {
  return (
    <>
      <div className="flex items-center justify-between gap-3 lg:hidden">
        <p className="type-eyebrow text-brand-700">
          Step {step + 1} of {WIZARD_STEPS.length}
        </p>
        <span className="font-display text-lg font-bold text-brand-700">
          {Math.round(((step + 1) / WIZARD_STEPS.length) * 100)}%
        </span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-muted lg:hidden">
        <div
          className="h-full rounded-full bg-gradient-to-r from-brand-700 via-brand-500 to-lime-400 transition-[width] duration-500"
          style={{ width: `${((step + 1) / WIZARD_STEPS.length) * 100}%` }}
        />
      </div>

      <ol className="hidden items-start gap-1 lg:flex">
        {WIZARD_STEPS.map((item, index) => {
          const Icon = stepIcons[item.id]
          const isComplete = index < step
          const isCurrent = index === step
          const isClickable = index <= step
          return (
            <li key={item.id} className="flex min-w-0 flex-1 items-start">
              <button
                type="button"
                onClick={() => isClickable && onSelect(index)}
                disabled={!isClickable}
                aria-current={isCurrent ? 'step' : undefined}
                className={cn(
                  'group flex min-w-0 flex-1 flex-col items-center gap-2 rounded-xl px-1 py-1 text-center transition',
                  isClickable ? 'cursor-pointer' : 'cursor-default',
                )}
              >
                <span
                  className={cn(
                    'grid size-9 shrink-0 place-items-center rounded-full border text-[0.7rem] font-bold transition',
                    isCurrent
                      ? 'border-brand-800 bg-brand-800 text-white shadow-button'
                      : isComplete
                        ? 'border-brand-200 bg-mint text-brand-700'
                        : 'border-line bg-surface text-faint',
                  )}
                >
                  {isComplete ? (
                    <BadgeCheck className="size-4" aria-hidden="true" />
                  ) : (
                    <Icon className="size-4" aria-hidden="true" />
                  )}
                </span>
                <span
                  className={cn(
                    'line-clamp-2 text-[0.62rem] font-semibold leading-tight transition',
                    isCurrent
                      ? 'text-ink'
                      : isComplete
                        ? 'text-ink-soft'
                        : 'text-faint',
                  )}
                >
                  {item.short}
                </span>
              </button>
              {index < WIZARD_STEPS.length - 1 ? (
                <span
                  className={cn(
                    'mt-[1.15rem] h-px min-w-3 flex-1',
                    index < step ? 'bg-brand-300' : 'bg-line',
                  )}
                  aria-hidden="true"
                />
              ) : null}
            </li>
          )
        })}
      </ol>
    </>
  )
}

function ChecklistItem({ done, children }) {
  return (
    <li className="flex items-start gap-2">
      <span
        className={cn(
          'mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border',
          done
            ? 'border-brand-200 bg-mint text-brand-700'
            : 'border-line bg-surface text-faint',
        )}
      >
        {done ? (
          <BadgeCheck className="size-2.5" aria-hidden="true" />
        ) : (
          <CircleAlert className="size-2.5" aria-hidden="true" />
        )}
      </span>
      <span className={cn('text-[0.65rem] leading-relaxed', done ? 'text-ink-soft' : 'text-muted')}>
        {children}
      </span>
    </li>
  )
}

function DraftSummary({ form, evidence, savedAt, onSave, saving }) {
  const verifiers = getVerifierAddresses(form.verifierAddresses)
  const readiness = estimatePublishReadiness(form, evidence)
  const target = Number(form.target)

  return (
    <div className="rounded-3xl border border-line bg-surface shadow-soft">
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
        <div>
          <p className="type-eyebrow text-faint">Draft summary</p>
          <h2 className="mt-1 font-display text-base font-bold tracking-[-0.03em] text-ink">
            Publication readiness
          </h2>
        </div>
        <span className="grid size-9 place-items-center rounded-xl bg-mint text-brand-700">
          <BookOpen className="size-4" aria-hidden="true" />
        </span>
      </div>

      <div className="px-5 py-4">
        <div className="flex items-end justify-between gap-3">
          <p className="font-display text-2xl font-bold tracking-[-0.04em] text-ink">
            {readiness}%
          </p>
          <Badge
            variant={readiness === 100 ? 'success' : 'brand'}
            size="xs"
            dot
          >
            {readiness === 100 ? 'Ready to save' : 'In progress'}
          </Badge>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-muted">
          <div
            className="h-full rounded-full bg-gradient-to-r from-brand-700 via-brand-500 to-lime-400 transition-[width] duration-500"
            style={{ width: `${readiness}%` }}
          />
        </div>
        <p className="mt-2 text-[0.62rem] leading-relaxed text-muted">
          Readiness only checks that the required fields are filled. It is not a
          contract or eligibility guarantee.
        </p>

        <dl className="mt-4 space-y-2.5">
          {[
            [
              'Target',
              Number.isFinite(target) && target > 0
                ? `${target.toLocaleString('en-US')} tUSD8`
                : 'Not set',
            ],
            ['Funding closes', formatDisplayDate(form.fundingDeadline)],
            ['Verifiers', `${verifiers.length} proposed`],
            ['Approval', `${form.minimumApproval || 0}%`],
            ['Evidence', `${evidence.photos.length + evidence.documents.length + (evidence.cover ? 1 : 0)} files`],
          ].map(([label, value]) => (
            <div
              key={label}
              className="flex items-center justify-between gap-3 border-b border-line pb-2 last:border-b-0 last:pb-0"
            >
              <dt className="text-[0.62rem] text-faint">{label}</dt>
              <dd className="text-right text-[0.68rem] font-semibold text-ink-soft">
                {value}
              </dd>
            </div>
          ))}
        </dl>

        <ul className="mt-4 space-y-2 border-t border-line pt-3.5">
          <ChecklistItem done={Boolean(form.title)}>Project identity</ChecklistItem>
          <ChecklistItem done={Boolean(form.target && form.contractorAddress)}>
            Funding terms
          </ChecklistItem>
          <ChecklistItem done={verifiers.length > 0 && Boolean(form.disputeResolver)}>
            Verification plan
          </ChecklistItem>
          <ChecklistItem done={Boolean(evidence.cover)}>Evidence files</ChecklistItem>
        </ul>

        <div className="mt-4 rounded-xl border border-lime-300/70 bg-lime-100/50 p-3">
          <p className="flex items-start gap-2 text-[0.62rem] leading-relaxed text-lime-600">
            <ShieldCheck className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
            This wizard never sends a transaction. A local draft is not an
            on-chain project.
          </p>
        </div>
      </div>

      <div className="border-t border-line px-5 py-4">
        <Button
          variant="outline"
          size="sm"
          fullWidth
          onClick={onSave}
          loading={saving}
        >
          <Save className="size-3.5" aria-hidden="true" />
          Save draft
        </Button>
        <p className="mt-2 flex items-center justify-center gap-1.5 text-[0.58rem] text-faint">
          <Clock3 className="size-2.5" aria-hidden="true" />
          {savedAt
            ? `Last saved ${formatClock(savedAt)}`
            : 'Not saved in this browser yet'}
        </p>
      </div>
    </div>
  )
}

export function ProjectWizard({ existingProject = null }) {
  const navigate = useNavigate()
  const reduceMotion = useReducedMotion()
  const { notify } = useNotifications()
  const wallet = useWallet()
  const wizardRef = useRef(null)

  const [step, setStep] = useState(0)
  const [form, setForm] = useState(() => formFromProject(existingProject))
  const [evidence, setEvidence] = useState(() =>
    existingProject ? evidenceFromProject(existingProject) : emptyEvidence(),
  )
  const [errors, setErrors] = useState({})
  const [fileErrors, setFileErrors] = useState({})
  const [busyFiles, setBusyFiles] = useState(false)
  const [savingDraft, setSavingDraft] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [draftId, setDraftId] = useState(existingProject?.id || null)
  const [backendProjectId, setBackendProjectId] = useState(
    existingProject?.backendProjectId || null,
  )
  const [savedAt, setSavedAt] = useState(existingProject?.updatedAt || null)
  const [publishing, setPublishing] = useState(false)
  const [txStatus, setTxStatus] = useState('idle')
  const [txHash, setTxHash] = useState(null)
  const [txError, setTxError] = useState('')
  const [confirmations, setConfirmations] = useState({
    accuracy: false,
    localDraft: false,
    eligibility: false,
  })

  const currentStep = WIZARD_STEPS[step]
  const StepComponent = stepComponents[currentStep.id]

  const scrollToWizard = () => {
    window.requestAnimationFrame(() => {
      wizardRef.current?.scrollIntoView({
        behavior: reduceMotion ? 'auto' : 'smooth',
        block: 'start',
      })
      const invalid = wizardRef.current?.querySelector('[aria-invalid="true"]')
      if (invalid instanceof HTMLElement) invalid.focus({ preventScroll: true })
    })
  }

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  const addEvidence = (type, file) => {
    setEvidence((current) => ({
      ...current,
      [type]:
        type === 'cover' ? file : [...current[type], file],
    }))
    setErrors((current) => {
      if (!current[type]) return current
      const next = { ...current }
      delete next[type]
      return next
    })
    setFileErrors((current) => {
      if (!current[type]) return current
      const next = { ...current }
      delete next[type]
      return next
    })
  }

  const handleCover = async (files) => {
    const file = files[0]
    if (!file) return
    if (!IMAGE_MIME_TYPES.includes(file.type)) {
      setFileErrors((current) => ({
        ...current,
        cover: 'Choose a JPEG, PNG or WebP image.',
      }))
      return
    }
    if (file.size > COVER_MAX_MB * 1024 * 1024) {
      setFileErrors((current) => ({
        ...current,
        cover: `The cover image must be ${COVER_MAX_MB} MB or smaller.`,
      }))
      return
    }

    setBusyFiles(true)
    try {
      const [hash, preview] = await Promise.all([
        hashFile(file),
        createImagePreview(file, { maxWidth: 1440, quality: 0.82 }),
      ])
      if (!preview) {
        setFileErrors((current) => ({
          ...current,
          cover: 'This image could not be read. Try another file.',
        }))
        return
      }
      addEvidence('cover', {
        id: fileId(file.name),
        name: file.name,
        size: file.size,
        type: file.type,
        hash,
        preview,
      })
    } finally {
      setBusyFiles(false)
    }
  }

  const handlePhotos = async (files) => {
    const slots = MAX_PHOTOS - evidence.photos.length
    if (slots <= 0) {
      setFileErrors((current) => ({
        ...current,
        photos: `Remove a photograph before adding more than ${MAX_PHOTOS}.`,
      }))
      return
    }

    const selected = files.slice(0, slots)
    const problems = []
    if (files.length > slots) {
      problems.push(`Only ${slots} more photograph(s) could be added.`)
    }

    setBusyFiles(true)
    try {
      const processed = []
      for (const file of selected) {
        if (!IMAGE_MIME_TYPES.includes(file.type)) {
          problems.push(`${file.name} is not a JPEG, PNG or WebP image.`)
          continue
        }
        if (file.size > PHOTO_MAX_MB * 1024 * 1024) {
          problems.push(`${file.name} is larger than ${PHOTO_MAX_MB} MB.`)
          continue
        }
        const [hash, preview] = await Promise.all([
          hashFile(file),
          createImagePreview(file, { maxWidth: 960, quality: 0.75 }),
        ])
        if (!preview) {
          problems.push(`${file.name} could not be read.`)
          continue
        }
        processed.push({
          id: fileId(file.name),
          name: file.name,
          size: file.size,
          type: file.type,
          hash,
          preview,
        })
      }
      if (processed.length) {
        setEvidence((current) => ({
          ...current,
          photos: [...current.photos, ...processed].slice(0, MAX_PHOTOS),
        }))
        setErrors((current) => {
          const next = { ...current }
          delete next.photos
          return next
        })
      }
      setFileErrors((current) => ({
        ...current,
        photos: problems.length ? problems.join(' ') : undefined,
      }))
    } finally {
      setBusyFiles(false)
    }
  }

  const handleDocuments = async (files) => {
    const slots = MAX_DOCUMENTS - evidence.documents.length
    if (slots <= 0) {
      setFileErrors((current) => ({
        ...current,
        documents: `Remove a document before adding more than ${MAX_DOCUMENTS}.`,
      }))
      return
    }

    const selected = files.slice(0, slots)
    const problems = []
    if (files.length > slots) {
      problems.push(`Only ${slots} more document(s) could be added.`)
    }

    setBusyFiles(true)
    try {
      const processed = []
      for (const file of selected) {
        if (!isAllowedDocument(file)) {
          problems.push(`${file.name} is not an accepted document type.`)
          continue
        }
        if (file.size > DOCUMENT_MAX_MB * 1024 * 1024) {
          problems.push(`${file.name} is larger than ${DOCUMENT_MAX_MB} MB.`)
          continue
        }
        const hash = await hashFile(file)
        processed.push({
          id: fileId(file.name),
          name: file.name,
          size: file.size,
          type: file.type,
          hash,
        })
      }
      if (processed.length) {
        setEvidence((current) => ({
          ...current,
          documents: [...current.documents, ...processed].slice(0, MAX_DOCUMENTS),
        }))
        setErrors((current) => {
          const next = { ...current }
          delete next.documents
          return next
        })
      }
      setFileErrors((current) => ({
        ...current,
        documents: problems.length ? problems.join(' ') : undefined,
      }))
    } finally {
      setBusyFiles(false)
    }
  }

  const removeEvidence = (type, item) => {
    setEvidence((current) => {
      if (type === 'cover') return { ...current, cover: null }
      return {
        ...current,
        [type]: current[type].filter((entry) => entry.id !== item.id),
      }
    })
    setFileErrors((current) => {
      if (!current[type]) return current
      const next = { ...current }
      delete next[type]
      return next
    })
  }

  // Persist to the backend when configured + signed in. Never blocks the
  // local/on-chain flow: failures surface as a warning and the local draft
  // (or chain event sync) remains the fallback record.
  const registerWithBackend = async ({ status, contractProjectId, transactionHash } = {}) => {
    if (!isApiConfigured || !wallet.backendUser) return null
    const toIso = (value) => {
      if (!value) return undefined
      const date = new Date(`${value}T23:59:59`)
      return Number.isNaN(date.getTime()) ? undefined : date.toISOString()
    }
    const payload = {
      title: form.title.trim(),
      description: [form.description, form.problem]
        .map((part) => String(part || '').trim())
        .filter(Boolean)
        .join('\n\n'),
      category: form.category || 'Other',
      communityName: form.community || '',
      location: form.location || '',
      fundingTarget: String(form.target || ''),
      contractorWallet: String(form.contractorAddress || '').trim() || wallet.address,
      contractorDescription: form.contractorDescription || '',
      disputeResolverWallet: String(form.disputeResolver || '').trim() || undefined,
      approvalThreshold: Math.round(
        (Number(form.minimumApproval) || 70) * 100,
      ),
      fundingDeadline: toIso(form.fundingDeadline),
      verificationDeadline: toIso(form.verificationDeadline),
      challengePeriod:
        (Number(form.challengePeriod) || 7) * 24 * 3600,
      verifierWallets: getVerifierAddresses(form.verifierAddresses),
      status: status || 'DRAFT',
      contractProjectId,
      transactionHash,
    }
    try {
      const saved = backendProjectId
        ? await projectsApi.update(backendProjectId, {
            title: payload.title,
            description: payload.description,
            category: payload.category,
            communityName: payload.communityName,
            location: payload.location,
            contractorDescription: payload.contractorDescription,
            status: payload.status === 'FUNDING' ? 'FUNDING' : undefined,
          })
        : await projectsApi.create(payload)
      const savedProject = saved?.project || saved
      if (savedProject?.id) setBackendProjectId(savedProject.id)
      return savedProject
    } catch (backendError) {
      notify({
        variant: 'warning',
        title: 'Saved locally; backend save pending',
        description: backendError?.message || 'The backend could not be reached.',
      })
      return null
    }
  }

  const persistDraft = ({ exit = false, silent = false } = {}) => {
    if (!form.title.trim()) {
      setStep(0)
      setErrors((current) => ({
        ...current,
        title: 'Add a title before saving a draft.',
      }))
      scrollToWizard()
      notify({
        variant: 'warning',
        title: 'A title is needed',
        description: 'Add a project title before saving this draft.',
      })
      return null
    }

    setSavingDraft(true)
    try {
      const project = saveLocalProjectDraft({
        form,
        evidence,
        existingId: draftId,
      })
      setDraftId(project.id)
      setSavedAt(project.updatedAt)
      void registerWithBackend({ status: 'DRAFT' })
      if (!silent) {
        notify({
          variant: 'success',
          title: 'Draft saved in this browser',
          description:
            'No transaction was sent. This project is not on-chain and can be edited or deleted from the drafts list.',
        })
      }
      if (exit) navigate(`/projects/${project.id}`)
      return project
    } catch (error) {
      notify({
        variant: 'error',
        title: 'Could not save the draft',
        description: error?.message || 'Browser storage may be unavailable.',
      })
      return null
    } finally {
      setSavingDraft(false)
    }
  }

  const goNext = () => {
    const stepErrors = validateStep(currentStep.id, form, evidence)
    if (Object.keys(stepErrors).length) {
      setErrors((current) => ({ ...current, ...stepErrors }))
      notify({
        variant: 'warning',
        title: 'Complete this step first',
        description: 'A few required fields still need attention.',
      })
      scrollToWizard()
      return
    }
    setStep((current) => Math.min(current + 1, WIZARD_STEPS.length - 1))
    scrollToWizard()
  }

  const goPrevious = () => {
    setStep((current) => Math.max(current - 1, 0))
    scrollToWizard()
  }

  const handleSubmit = () => {
    const allErrors = validateAll(form, evidence)
    if (Object.keys(allErrors).length) {
      setErrors(allErrors)
      setStep(firstStepWithErrors(form, evidence))
      notify({
        variant: 'warning',
        title: 'Some fields are incomplete',
        description: 'Review the highlighted fields before saving the draft.',
      })
      scrollToWizard()
      return
    }

    if (!confirmations.accuracy || !confirmations.localDraft || !confirmations.eligibility) {
      notify({
        variant: 'warning',
        title: 'Confirm the three statements',
        description:
          'All confirmations must be checked before saving the draft.',
      })
      return
    }

    setSubmitting(true)
    try {
      const project = persistDraft({ exit: false, silent: true })
      if (project) {
        notify({
          variant: 'success',
          title: 'Project draft created',
          description:
            'Saved locally. The project details page marks this record as a draft, not an on-chain deployment.',
        })
        navigate(`/projects/${project.id}`)
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handlePublish = async () => {
    const allErrors = validateAll(form, evidence)
    if (Object.keys(allErrors).length) {
      setErrors(allErrors)
      setStep(firstStepWithErrors(form, evidence))
      notify({
        variant: 'warning',
        title: 'Some fields are incomplete',
        description: 'Review the highlighted fields before publishing.',
      })
      scrollToWizard()
      return
    }

    if (
      !confirmations.accuracy ||
      !confirmations.localDraft ||
      !confirmations.eligibility
    ) {
      notify({
        variant: 'warning',
        title: 'Confirm the three statements',
        description:
          'All confirmations must be checked before publishing on-chain.',
      })
      return
    }

    if (!isEscrowConfigured) {
      notify({
        variant: 'error',
        title: 'Escrow contract not configured',
        description:
          'Add VITE_CIVICPROOF_CONTRACT_ADDRESS to this build before publishing.',
      })
      return
    }

    let account = wallet.address
    if (!account) {
      account = await wallet.connect()
      if (!account) return
    }
    if (!wallet.isCorrectNetwork) {
      const switched = await wallet.switchNetwork()
      if (!switched) return
    }

    setTxError('')
    setTxHash(null)
    setTxStatus('wallet')
    setPublishing(true)

    try {
      const result = await createProjectOnChain({
        provider: wallet.provider,
        form,
        evidence,
        onStatus: (status, payload) => {
          setTxStatus(status)
          if (payload?.hash) setTxHash(payload.hash)
        },
      })

      // Keep a local pointer so the draft list can show that this record has
      // moved on-chain, without duplicating the authoritative contract data.
      try {
        const draft = saveLocalProjectDraft({
          form,
          evidence,
          existingId: draftId,
        })
        setDraftId(draft.id)
        setSavedAt(draft.updatedAt)
      } catch {
        // The on-chain project exists even if browser storage is unavailable.
      }

      await registerWithBackend({
        status: 'FUNDING',
        contractProjectId: result.projectId,
        transactionHash: result.hash,
      })

      setTxStatus('confirmed')
      setTxHash(result.hash)
      notify({
        variant: 'success',
        title: 'Project published on QDay Aevum',
        description: `Contract project #${result.projectId} is now accepting tUSD8 contributions in escrow.`,
      })
      navigate(`/projects/${result.project.id}`)
    } catch (error) {
      const message = describeEscrowError(error)
      setTxError(message)
      setTxStatus('failed')
      notify({
        variant: 'error',
        title: 'Project not published',
        description: message,
      })
    } finally {
      setPublishing(false)
    }
  }

  const verifierCount = useMemo(
    () => getVerifierAddresses(form.verifierAddresses).length,
    [form.verifierAddresses],
  )

  return (
    <div
      ref={wizardRef}
      className="scroll-mt-24"
      id="project-wizard"
    >
      <div className="overflow-hidden rounded-3xl border border-line bg-surface shadow-soft">
        <div className="border-b border-line bg-surface-raised px-4 py-4 sm:px-6 sm:py-5">
          <StepProgress step={step} onSelect={setStep} />
        </div>

        <div className="grid lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="min-w-0 border-b border-line p-4 sm:p-6 lg:border-b-0 lg:border-r lg:p-7">
            <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="type-eyebrow text-brand-700">
                  Step {step + 1} · {currentStep.short}
                </p>
                <h2 className="mt-1.5 font-display text-xl font-bold tracking-[-0.03em] text-ink sm:text-2xl">
                  {currentStep.title}
                </h2>
                <p className="mt-1 max-w-xl text-[0.78rem] leading-relaxed text-muted">
                  {currentStep.description}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {draftId ? (
                  <Badge variant="brand" size="xs" dot>
                    Editing draft
                  </Badge>
                ) : (
                  <Badge variant="neutral" size="xs">
                    New project
                  </Badge>
                )}
                <Badge variant="lime" size="xs">
                  Not on-chain
                </Badge>
              </div>
            </div>

            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={currentStep.id}
                initial={reduceMotion ? false : { opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduceMotion ? undefined : { opacity: 0, x: -12 }}
                transition={{
                  duration: reduceMotion ? 0 : 0.22,
                  ease: [0.22, 1, 0.36, 1],
                }}
              >
                <StepComponent
                  form={form}
                  errors={errors}
                  update={updateField}
                  evidence={evidence}
                  fileErrors={fileErrors}
                  busy={busyFiles}
                  onCover={handleCover}
                  onPhotos={handlePhotos}
                  onDocuments={handleDocuments}
                  onRemoveCover={() => removeEvidence('cover')}
                  onRemovePhoto={(item) => removeEvidence('photos', item)}
                  onRemoveDocument={(item) => removeEvidence('documents', item)}
                  walletAddress={wallet.address}
                  confirmations={confirmations}
                  onToggle={(key, checked) =>
                    setConfirmations((current) => ({
                      ...current,
                      [key]: checked,
                    }))
                  }
                />
              </motion.div>
            </AnimatePresence>

            <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-line pt-5">
              <Button
                variant="ghost"
                size="md"
                onClick={goPrevious}
                disabled={step === 0}
                className={step === 0 ? 'invisible' : ''}
              >
                <ArrowLeft className="size-4" aria-hidden="true" />
                Back
              </Button>

              <div className="ml-auto flex flex-wrap items-center gap-2">
                {step < WIZARD_STEPS.length - 1 ? (
                  <>
                    <Button
                      variant="outline"
                      size="md"
                      onClick={() => persistDraft()}
                      loading={savingDraft}
                    >
                      <Save className="size-4" aria-hidden="true" />
                      Save draft
                    </Button>
                    <Button
                      size="md"
                      onClick={goNext}
                      disabled={busyFiles}
                    >
                      Continue
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Button>
                  </>
                ) : (
                  <>
                    <Button
                      variant="outline"
                      size="md"
                      onClick={handleSubmit}
                      loading={submitting}
                      disabled={busyFiles || publishing}
                    >
                      <Save className="size-4" aria-hidden="true" />
                      Save local draft
                    </Button>
                    <Button
                      size="md"
                      onClick={handlePublish}
                      loading={publishing}
                      disabled={busyFiles}
                    >
                      <Wallet className="size-4" aria-hidden="true" />
                      Publish on-chain
                    </Button>
                  </>
                )}
              </div>
            </div>

            {step === WIZARD_STEPS.length - 1 ? (
              <div className="mt-4">
                <p className="flex items-start gap-1.5 text-[0.62rem] leading-relaxed text-muted">
                  <ShieldCheck
                    className="mt-0.5 size-3 shrink-0 text-brand-600"
                    aria-hidden="true"
                  />
                  Publishing opens your wallet to create the project in the
                  CivicProof escrow contract. No transaction is sent until you
                  approve it in {wallet.walletLabel || 'your wallet'}.
                </p>
                <TransactionProgress
                  status={txStatus}
                  hash={txHash}
                  error={txError}
                />
              </div>
            ) : null}
          </div>

          <aside className="bg-surface-raised/60 p-4 sm:p-5">
            <div className="space-y-3.5 lg:sticky lg:top-24">
              <DraftSummary
                form={form}
                evidence={evidence}
                savedAt={savedAt}
                onSave={() => persistDraft()}
                saving={savingDraft}
              />

              <div className="rounded-2xl border border-line bg-surface p-4">
                <p className="type-eyebrow text-faint">Quick facts</p>
                <ul className="mt-2.5 space-y-2 text-[0.65rem] leading-relaxed text-muted">
                  <li className="flex items-start gap-2">
                    <Users className="mt-0.5 size-3 shrink-0 text-brand-600" aria-hidden="true" />
                    {verifierCount} proposed verifier
                    {verifierCount === 1 ? '' : 's'} ·{' '}
                    {form.minimumApproval || 0}% approval
                  </li>
                  <li className="flex items-start gap-2">
                    <Wallet className="mt-0.5 size-3 shrink-0 text-brand-600" aria-hidden="true" />
                    Contractor payout address is defined before funding.
                  </li>
                  <li className="flex items-start gap-2">
                    <ImagePlus className="mt-0.5 size-3 shrink-0 text-brand-600" aria-hidden="true" />
                    Evidence references stay local to this browser.
                  </li>
                  <li className="flex items-start gap-2">
                    <FileText className="mt-0.5 size-3 shrink-0 text-brand-600" aria-hidden="true" />
                    Hashing is performed locally with SHA-256.
                  </li>
                </ul>
              </div>

              <div className="flex items-start gap-2.5 rounded-2xl border border-warning-100 bg-warning-50 p-3.5">
                <Info
                  className="mt-0.5 size-3.5 shrink-0 text-warning-500"
                  aria-hidden="true"
                />
                <p className="text-[0.63rem] leading-relaxed text-warning-600">
                  Contract integration is prepared, not active. Publishing will
                  require a successful transaction receipt in a later stage.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}

export default ProjectWizard
