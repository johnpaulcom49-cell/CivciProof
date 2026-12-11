import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  ArrowRight,
  CalendarDays,
  FilePenLine,
  FolderOpen,
  Info,
  MapPin,
  Plus,
  ShieldCheck,
  Trash2,
  Wallet,
} from 'lucide-react'
import appConfig from '@/config/env'
import { Badge, StatusBadge } from '@/components/common/Badge'
import { Button, buttonStyles } from '@/components/common/Button'
import { Card } from '@/components/common/Card'
import { Modal } from '@/components/common/Modal'
import { PageContainer } from '@/components/layout/PageContainer'
import { PageHeader } from '@/components/layout/PageHeader'
import { Reveal } from '@/components/motion/MotionPrimitives'
import { ProjectWizard } from '@/components/projects/create/ProjectWizard'
import { useNotifications } from '@/context/NotificationContext'
import { useWallet } from '@/context/WalletContext'
import {
  deleteLocalProject,
  getLocalProject,
  listLocalProjects,
  subscribeToProjects,
} from '@/services/projects'
import { isApiConfigured, projectsApi } from '@/services/api'
import { mapApiProject } from '@/services/backendProjects'
import {
  formatInteger,
  formatRelativeTime,
  shortenAddress,
} from '@/utils/format'

function DraftRow({ project, active, onDelete }) {
  return (
    <div
      className={
        active
          ? 'rounded-2xl border border-brand-300 bg-mint/30 p-4 shadow-soft'
          : 'rounded-2xl border border-line bg-surface p-4 shadow-soft transition hover:border-brand-200 hover:shadow-lift'
      }
    >
      <div className="flex items-start gap-3">
        <div className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-pine-900">
          {project.image ? (
            <img
              src={project.image}
              alt=""
              className="size-full object-cover"
            />
          ) : (
            <span className="grid size-full place-items-center text-white/45">
              <FolderOpen className="size-5" aria-hidden="true" />
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <StatusBadge status="draft" size="xs" />
            {active ? (
              <Badge variant="brand" size="xs">
                Editing
              </Badge>
            ) : null}
          </div>
          <h3 className="mt-1.5 truncate text-sm font-semibold text-ink">
            {project.name}
          </h3>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[0.62rem] text-muted">
            {project.community ? <span>{project.community}</span> : null}
            {project.location ? (
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-2.5 text-faint" aria-hidden="true" />
                {project.location}
              </span>
            ) : null}
          </p>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 border-t border-line pt-3 text-[0.62rem]">
        <div>
          <p className="text-faint">Target</p>
          <p className="mt-0.5 font-semibold text-ink-soft">
            {formatInteger(project.target)} tUSD8
          </p>
        </div>
        <div>
          <p className="text-faint">Updated</p>
          <p className="mt-0.5 font-semibold text-ink-soft">
            {formatRelativeTime(project.updatedAt)}
          </p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <Link
          to={`/create-project?draft=${project.id}`}
          className={buttonStyles({ variant: 'primary', size: 'xs' })}
        >
          <FilePenLine className="size-3" aria-hidden="true" />
          Continue
        </Link>
        <Link
          to={`/projects/${project.id}`}
          className={buttonStyles({ variant: 'outline', size: 'xs' })}
        >
          View
        </Link>
        <button
          type="button"
          onClick={() => onDelete(project)}
          className={buttonStyles({
            variant: 'ghost',
            size: 'xs',
            className:
              'ml-auto text-danger-600 hover:bg-danger-50 hover:text-danger-600',
          })}
        >
          <Trash2 className="size-3" aria-hidden="true" />
          Delete
        </button>
      </div>
    </div>
  )
}

export function CreateProject() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const wallet = useWallet()
  const { notify } = useNotifications()
  const draftId = searchParams.get('draft')
  const editId = searchParams.get('edit')
  const [drafts, setDrafts] = useState(() => listLocalProjects())
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [backendExisting, setBackendExisting] = useState(null)

  // Load a PostgreSQL-backed project for editing (?edit=<slug-or-id>).
  useEffect(() => {
    if (!editId || !isApiConfigured) return undefined
    let active = true
    projectsApi
      .get(editId)
      .then((data) => {
        if (active && data?.project) {
          setBackendExisting({ id: editId, project: mapApiProject(data.project) })
        }
      })
      .catch(() => {
        if (active) setBackendExisting({ id: editId, project: null, error: true })
      })
    return () => {
      active = false
    }
  }, [editId])

  useEffect(() => {
    const sync = () => setDrafts(listLocalProjects())
    sync()
    return subscribeToProjects(sync)
  }, [])

  // Resolve on each render so a save or delete reflected in `drafts` cannot
  // leave the edit route pointing at a stale record. The wizard is keyed by
  // draft id, so unrelated list updates do not reset an in-progress edit.
  const existingProject =
    (draftId ? getLocalProject(draftId) : null) ||
    (backendExisting?.id === editId ? backendExisting.project : null)
  const showNotFound = draftId
    ? !existingProject
    : editId
      ? Boolean(backendExisting?.error)
      : false

  const handleDelete = () => {
    if (!deleteTarget) return
    try {
      deleteLocalProject(deleteTarget.id)
      setDrafts(listLocalProjects())
      notify({
        variant: 'info',
        title: 'Local draft deleted',
        description: `“${deleteTarget.name}” was removed from this browser. No on-chain record was affected.`,
      })
      if (draftId === deleteTarget.id) {
        navigate('/create-project', { replace: true })
      }
      setDeleteTarget(null)
    } catch (error) {
      notify({
        variant: 'error',
        title: 'Could not delete the draft',
        description: error?.message || 'Browser storage may be unavailable.',
      })
    }
  }

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Project workspace"
        title="Create a project"
        description="Build a community infrastructure campaign from the first brief through funding, verification and evidence. The five-step wizard prepares every field the future registry and escrow contracts will need."
        meta={
          <span className="inline-flex flex-wrap items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-[0.68rem] text-muted">
            <Wallet className="size-3.5 text-brand-600" aria-hidden="true" />
            <span className="font-mono text-ink-soft">
              {shortenAddress(wallet.address, 6, 4)}
            </span>
            <span className="text-line-strong">·</span>
            {appConfig.chain.name}
            <Badge variant="success" size="sm" dot>
              Connected
            </Badge>
          </span>
        }
        actions={
          <>
            <Badge variant="lime" dot>
              Local drafts only
            </Badge>
            {draftId || editId ? (
              <Link
                to="/create-project"
                className={buttonStyles({ variant: 'outline', size: 'sm' })}
              >
                <Plus className="size-3.5" aria-hidden="true" />
                New project
              </Link>
            ) : null}
          </>
        }
      />

      <Reveal className="mb-5 flex flex-col gap-3 rounded-2xl border border-lime-300/70 bg-lime-100/50 px-4 py-3.5 sm:flex-row sm:items-start">
        <Info
          className="mt-0.5 size-4 shrink-0 text-lime-600"
          aria-hidden="true"
        />
        <div className="text-[0.72rem] leading-relaxed text-lime-600">
          <p>
            <span className="font-semibold">
              This builder saves a browser-local draft.
            </span>{' '}
            No wallet prompt, transaction or on-chain deployment happens here.
            Project details and evidence remain visible as a draft until the
            registry contract is deployed and a real transaction succeeds.
          </p>
        </div>
      </Reveal>

      {showNotFound ? (
        <div className="mb-5 flex items-start gap-3 rounded-2xl border border-warning-100 bg-warning-50 px-4 py-3.5">
          <Info
            className="mt-0.5 size-4 shrink-0 text-warning-500"
            aria-hidden="true"
          />
          <p className="text-[0.72rem] leading-relaxed text-warning-600">
            <span className="font-semibold">
              {editId ? 'Saved project not found.' : 'Draft not found.'}
            </span>{' '}
            {editId
              ? 'No project with that identifier exists in the backend database (or the API is unreachable). You can start a new project below.'
              : 'There is no local draft with that identifier in this browser. You can start a new project below or choose one from the drafts list.'}
          </p>
        </div>
      ) : null}

      <ProjectWizard
        key={
          draftId ||
          (backendExisting?.project ? `backend-${editId}` : 'new-project')
        }
        existingProject={existingProject}
      />

      <section className="mt-9" aria-labelledby="local-drafts-heading">
        <div className="mb-4 flex flex-col gap-3 border-b border-line pb-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="type-eyebrow text-brand-700">Project management</p>
            <h2
              id="local-drafts-heading"
              className="mt-1.5 font-display text-2xl font-bold tracking-[-0.03em] text-ink"
            >
              Your local drafts
            </h2>
            <p className="mt-1.5 max-w-2xl text-[0.78rem] leading-relaxed text-muted">
              Drafts are stored in this browser only. Editing one resumes the
              wizard, viewing it opens the project details page and deleting it
              cannot affect any on-chain record because none exists yet.
            </p>
          </div>
          <Badge variant={drafts.length ? 'brand' : 'neutral'} size="sm" dot>
            {drafts.length} draft{drafts.length === 1 ? '' : 's'}
          </Badge>
        </div>

        {drafts.length ? (
          <div className="grid gap-3.5 md:grid-cols-2 xl:grid-cols-3">
            {drafts.map((project) => (
              <DraftRow
                key={project.id}
                project={project}
                active={project.id === draftId}
                onDelete={setDeleteTarget}
              />
            ))}
          </div>
        ) : (
          <Card className="flex flex-col items-start gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-mint text-brand-700">
                <FolderOpen className="size-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-ink">
                  No local drafts yet
                </p>
                <p className="mt-1 text-[0.7rem] leading-relaxed text-muted">
                  Complete the wizard and choose “Save local draft” to create
                  the first browser-local project record.
                </p>
              </div>
            </div>
            <a
              href="#project-wizard"
              className={buttonStyles({ variant: 'outline', size: 'sm' })}
            >
              Go to the wizard
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </a>
          </Card>
        )}

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {[
            {
              icon: ShieldCheck,
              title: 'Prepared for escrow',
              text: 'The wizard produces the exact target, contractor, verifier, threshold and deadline arguments a future contract call will need.',
            },
            {
              icon: CalendarDays,
              title: 'Deadlines stay explicit',
              text: 'Funding, verification and challenge windows are separate fields so they can be enforced independently on-chain.',
            },
            {
              icon: FilePenLine,
              title: 'Editable until published',
              text: 'Every local draft can be reopened, revised or deleted without pretending a contract already exists.',
            },
          ].map((item) => {
            const Icon = item.icon
            return (
              <div
                key={item.title}
                className="flex h-full gap-3 rounded-2xl border border-line bg-surface p-4 shadow-soft"
              >
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-mint text-brand-700">
                  <Icon className="size-3.5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-semibold text-ink">{item.title}</p>
                  <p className="mt-1 text-[0.66rem] leading-relaxed text-muted">
                    {item.text}
                  </p>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete this local draft?"
        description="This removes the draft and its local evidence references from this browser. It does not reverse any transaction, because no transaction was ever sent."
        size="sm"
        footer={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDeleteTarget(null)}
            >
              Keep draft
            </Button>
            <Button variant="danger" size="sm" onClick={handleDelete}>
              <Trash2 className="size-3.5" aria-hidden="true" />
              Delete draft
            </Button>
          </>
        }
      >
        <div className="rounded-2xl border border-line bg-surface-raised p-4">
          <p className="text-sm font-semibold text-ink">
            {deleteTarget?.name || 'Untitled project'}
          </p>
          <p className="mt-1 text-[0.7rem] leading-relaxed text-muted">
            {deleteTarget?.community
              ? `${deleteTarget.community} · ${deleteTarget.location || 'Location not set'}`
              : 'No community or location set.'}
          </p>
        </div>
      </Modal>
    </PageContainer>
  )
}

export default CreateProject
