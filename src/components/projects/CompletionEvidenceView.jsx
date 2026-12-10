
import {
  FileText,
  Image as ImageIcon,
  Info,
  ShieldCheck,
} from 'lucide-react'
import { Badge } from '@/components/common/Badge'
import { CopyButton } from '@/components/common/CopyButton'
import { getCompletionPreviews } from '@/services/evidenceStore'
import { formatBytes } from '@/services/projects'
import { formatDateTime, shortenAddress } from '@/utils/format'

function EvidenceImage({ item, fallbackLabel }) {
  if (item?.preview) {
    return (
      <figure className="overflow-hidden rounded-xl border border-line bg-surface">
        <img
          src={item.preview}
          alt={`${fallbackLabel}: ${item.name}`}
          className="aspect-[4/3] w-full object-cover"
        />
        <figcaption className="flex items-center justify-between gap-2 px-2.5 py-2">
          <span className="truncate text-[0.6rem] font-medium text-ink-soft">
            {item.name}
          </span>
          <Badge variant="lime" size="xs">
            Local preview
          </Badge>
        </figcaption>
      </figure>
    )
  }

  return (
    <div className="flex aspect-[4/3] flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-line-strong bg-surface-raised p-3 text-center">
      <ImageIcon className="size-5 text-faint" aria-hidden="true" />
      <p className="truncate text-[0.6rem] font-semibold text-ink-soft">
        {item?.name || 'Evidence file'}
      </p>
      <p className="font-mono text-[0.52rem] text-faint">
        {item?.hash ? `${item.hash.slice(0, 16)}…` : 'hash unavailable'}
      </p>
    </div>
  )
}

function EvidenceList({ label, items, fallback }) {
  return (
    <div>
      <p className="text-[0.6rem] font-bold uppercase tracking-[0.12em] text-faint">
        {label}
      </p>
      {items?.length ? (
        <div className="mt-1.5 grid grid-cols-2 gap-2">
          {items.map((item, index) => (
            <EvidenceImage
              key={`${item.hash || item.name}-${index}`}
              item={item}
              fallbackLabel={fallback}
            />
          ))}
        </div>
      ) : (
        <p className="mt-1 rounded-lg border border-dashed border-line px-2.5 py-2 text-[0.62rem] text-faint">
          No {label.toLowerCase()} recorded.
        </p>
      )}
    </div>
  )
}

export function CompletionEvidenceView({ project, className }) {
  const evidence = project?.completionEvidence
  const projectId = project?.contractProjectId
  // Local previews are a browser-local cache keyed by project; read them
  // directly during render rather than syncing into state via an effect.
  // The cached payload is small and this component re-renders infrequently.
  const localPreviews = projectId ? getCompletionPreviews(projectId) : null

  const before =
    localPreviews?.before?.length > 0
      ? localPreviews.before
      : evidence?.before || []
  const after =
    localPreviews?.after?.length > 0
      ? localPreviews.after
      : evidence?.after || []
  const documents =
    localPreviews?.documents?.length > 0
      ? localPreviews.documents
      : evidence?.documents || []
  const description = evidence?.description || localPreviews?.description

  if (!description && !before.length && !after.length) {
    return (
      <div
        className={`rounded-2xl border border-dashed border-line-strong bg-surface-raised p-4 text-center ${className || ''}`}
      >
        <ImageIcon className="mx-auto size-5 text-faint" aria-hidden="true" />
        <p className="mt-2 text-xs font-semibold text-ink">
          No completion evidence submitted yet
        </p>
        <p className="mx-auto mt-1 max-w-sm text-[0.64rem] leading-relaxed text-muted">
          The contractor submits a description, before-and-after photographs and
          supporting documents after funding closes.
        </p>
      </div>
    )
  }

  return (
    <div
      className={`rounded-2xl border border-line bg-surface p-4 sm:p-5 ${className || ''}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="type-eyebrow text-brand-700">Completion evidence</p>
          <h3 className="mt-1 text-sm font-semibold text-ink">
            Contractor submission
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant="success" size="xs">
            Evidence hash on-chain
          </Badge>
          {project?.evidenceHash ? (
            <span className="inline-flex items-center gap-1 font-mono text-[0.58rem] text-faint">
              {shortenAddress(project.evidenceHash, 8, 6)}
              <CopyButton
                value={project.evidenceHash}
                iconOnly
                size="xs"
                label="Copy completion evidence hash"
                className="text-faint"
              />
            </span>
          ) : null}
        </div>
      </div>

      {description ? (
        <p className="mt-3 whitespace-pre-line text-[0.7rem] leading-relaxed text-ink-soft">
          {description}
        </p>
      ) : null}

      {evidence?.submittedAt ? (
        <p className="mt-2 text-[0.6rem] text-faint">
          Submitted {formatDateTime(evidence.submittedAt)}
        </p>
      ) : null}

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <EvidenceList
          label="Before"
          items={before}
          fallback="Before photograph"
        />
        <EvidenceList
          label="After"
          items={after}
          fallback="After photograph"
        />
      </div>

      {documents.length ? (
        <div className="mt-4">
          <p className="text-[0.6rem] font-bold uppercase tracking-[0.12em] text-faint">
            Supporting documents
          </p>
          <ul className="mt-1.5 divide-y divide-line rounded-xl border border-line">
            {documents.map((document, index) => (
              <li
                key={`${document.hash || document.name}-${index}`}
                className="flex items-center gap-2.5 px-3 py-2"
              >
                <FileText className="size-3.5 shrink-0 text-brand-600" aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[0.66rem] font-medium text-ink-soft">
                    {document.name}
                  </span>
                  <span className="block font-mono text-[0.55rem] text-faint">
                    {document.hash
                      ? `${document.hash.slice(0, 20)}…`
                      : 'hash unavailable'}
                  </span>
                </span>
                {document.size ? (
                  <span className="shrink-0 text-[0.58rem] text-faint">
                    {formatBytes(document.size)}
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <p className="mt-4 flex items-start gap-2 rounded-xl border border-line bg-surface-raised px-3 py-2.5 text-[0.62rem] leading-relaxed text-muted">
        <Info className="mt-0.5 size-3 shrink-0 text-faint" aria-hidden="true" />
        The contract stores the evidence hash and manifest. Photograph previews
        marked local are kept in this browser only; they are not recovered from
        the chain.
      </p>

      <p className="mt-2 flex items-start gap-2 rounded-xl border border-warning-100 bg-warning-50 px-3 py-2.5 text-[0.62rem] leading-relaxed text-warning-600">
        <ShieldCheck className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
        Photographs are supporting evidence, not independent proof that the work
        meets technical standards. Verifiers apply the project&apos;s agreed
        conditions.
      </p>
    </div>
  )
}

export default CompletionEvidenceView
