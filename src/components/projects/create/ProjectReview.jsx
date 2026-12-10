import {
  BadgeCheck,
  CircleAlert,
  FileText,
  ImagePlus,
  Info,
  MapPin,
  ShieldCheck,
  UserCheck,
  Wallet,
} from 'lucide-react'
import { Badge } from '@/components/common/Badge'
import { formatBytes } from '@/services/projects'
import { cn } from '@/utils/cn'
import {
  formatDisplayDate,
  getVerifierAddresses,
} from './wizardHelpers'

function SummaryBlock({ icon: Icon, title, children, className }) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-line bg-surface p-4 sm:p-5',
        className,
      )}
    >
      <div className="flex items-center gap-2.5">
        <span className="grid size-8 place-items-center rounded-lg bg-mint text-brand-700">
          <Icon className="size-4" aria-hidden="true" />
        </span>
        <h3 className="text-xs font-bold uppercase tracking-[0.1em] text-ink">
          {title}
        </h3>
      </div>
      <div className="mt-3.5">{children}</div>
    </div>
  )
}

function Definition({ label, value, mono = false }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-line py-2 last:border-b-0 last:pb-0 first:pt-0">
      <dt className="shrink-0 text-[0.64rem] text-faint">{label}</dt>
      <dd
        className={cn(
          'max-w-[62%] text-right text-[0.7rem] font-medium text-ink-soft',
          mono && 'break-all font-mono text-[0.63rem]',
        )}
      >
        {value || '—'}
      </dd>
    </div>
  )
}

export function ProjectReview({
  form,
  evidence,
  confirmations,
  onToggle,
}) {
  const verifiers = getVerifierAddresses(form.verifierAddresses)
  const target = Number(form.target)

  return (
    <div className="space-y-5">
      <div className="relative overflow-hidden rounded-2xl bg-pine-950 p-5 text-white">
        <div className="absolute inset-0 bg-grid-fine opacity-35" aria-hidden="true" />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div>
            <Badge variant="darkBrand" size="sm" dot>
              Draft or on-chain
            </Badge>
            <h3 className="mt-2.5 font-display text-xl font-bold tracking-[-0.03em]">
              Review the complete record
            </h3>
            <p className="mt-1.5 max-w-xl text-[0.72rem] leading-relaxed text-white/50">
              Save keeps a browser-local draft. Publish sends a real
              transaction that creates the project in the CivicProof escrow
              contract on QDay Aevum, where funding is held until verification.
            </p>
          </div>
          <div className="text-right">
            <p className="font-display text-2xl font-bold text-lime-300">
              {Number.isFinite(target) && target > 0
                ? target.toLocaleString('en-US', { maximumFractionDigits: 2 })
                : '0'}
            </p>
            <p className="text-[0.6rem] uppercase tracking-[0.14em] text-white/35">
              tUSD8 target
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-3.5 lg:grid-cols-2">
        <SummaryBlock icon={MapPin} title="Project">
          <dl>
            <Definition label="Title" value={form.title} />
            <Definition label="Category" value={form.category} />
            <Definition label="Community" value={form.community} />
            <Definition label="Location" value={form.location} />
          </dl>
          <p className="mt-3 rounded-xl bg-surface-raised p-3 text-[0.67rem] leading-relaxed text-muted">
            {form.problem || 'No problem statement yet.'}
          </p>
        </SummaryBlock>

        <SummaryBlock icon={Wallet} title="Funding">
          <dl>
            <Definition
              label="Target"
              value={`${Number.isFinite(target) && target > 0 ? target.toLocaleString('en-US') : '0'} tUSD8`}
            />
            <Definition
              label="Deadline"
              value={formatDisplayDate(form.fundingDeadline)}
            />
            <Definition
              label="Contractor"
              value={form.contractorAddress || 'No address set'}
              mono
            />
            <Definition
              label="Contractor scope"
              value={form.contractorDescription}
            />
          </dl>
        </SummaryBlock>

        <SummaryBlock icon={ShieldCheck} title="Verification">
          <dl>
            <Definition
              label="Verifiers"
              value={`${verifiers.length} proposed wallet${verifiers.length === 1 ? '' : 's'}`}
            />
            <Definition
              label="Approval"
              value={`${form.minimumApproval || 0}% of eligible verifiers`}
            />
            <Definition
              label="Evidence due"
              value={formatDisplayDate(form.verificationDeadline)}
            />
            <Definition
              label="Challenge"
              value={`${form.challengePeriod || 0} days`}
            />
            <Definition
              label="Resolver"
              value={form.disputeResolver || 'No address set'}
              mono
            />
          </dl>
          <p className="mt-3 flex items-start gap-2 rounded-xl border border-brand-100 bg-mint/60 p-3 text-[0.65rem] leading-relaxed text-brand-800">
            <UserCheck className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            Eligibility must be established before voting. Only confirmed
            verifier wallets can approve or reject the work.
          </p>
        </SummaryBlock>

        <SummaryBlock icon={ImagePlus} title="Evidence">
          {evidence.cover ? (
            <div className="overflow-hidden rounded-xl border border-line">
              <img
                src={evidence.cover.preview}
                alt=""
                className="aspect-[16/8] w-full object-cover"
              />
            </div>
          ) : (
            <div className="grid aspect-[16/8] place-items-center rounded-xl border border-dashed border-line-strong bg-surface-raised text-[0.65rem] text-faint">
              No cover image
            </div>
          )}
          <div className="mt-3 grid grid-cols-2 gap-2 text-center">
            <div className="rounded-xl bg-surface-raised p-2.5">
              <p className="font-display text-base font-bold text-ink">
                {evidence.photos.length}
              </p>
              <p className="text-[0.58rem] text-faint">Photographs</p>
            </div>
            <div className="rounded-xl bg-surface-raised p-2.5">
              <p className="font-display text-base font-bold text-ink">
                {evidence.documents.length}
              </p>
              <p className="text-[0.58rem] text-faint">Documents</p>
            </div>
          </div>
          {evidence.documents.length ? (
            <ul className="mt-3 space-y-1.5">
              {evidence.documents.map((document) => (
                <li
                  key={document.id || document.name}
                  className="flex items-center gap-2 text-[0.63rem] text-muted"
                >
                  <FileText className="size-3 shrink-0 text-faint" aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate">{document.name}</span>
                  <span className="shrink-0 text-faint">
                    {formatBytes(document.size)}
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
        </SummaryBlock>
      </div>

      <div className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
        <div className="flex items-center gap-2.5">
          <span className="grid size-8 place-items-center rounded-lg bg-mint text-brand-700">
            <BadgeCheck className="size-4" aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-xs font-bold uppercase tracking-[0.1em] text-ink">
              Before you save
            </h3>
            <p className="mt-0.5 text-[0.65rem] text-muted">
              Required before saving a draft or publishing on-chain.
            </p>
          </div>
        </div>

        <div className="mt-4 space-y-2.5">
          {[
            {
              key: 'accuracy',
              title: 'The project information is accurate',
              text: 'The community, location, funding target, contractor and verification terms reflect the intended project.',
            },
            {
              key: 'localDraft',
              title: 'I understand this is a browser-local draft',
              text: 'Saving does not deploy a contract. Publishing separately sends a real transaction that creates the project in escrow and cannot be erased from the blockchain.',
            },
            {
              key: 'eligibility',
              title: 'Verifier eligibility must be confirmed before voting',
              text: 'Named verifier addresses are registered reviewers. The escrow contract enforces one vote per verifier and rejects the creator and contractor as reviewers.',
            },
          ].map((item) => {
            const checked = Boolean(confirmations[item.key])
            return (
              <label
                key={item.key}
                className={cn(
                  'flex cursor-pointer gap-3 rounded-xl border p-3.5 transition',
                  checked
                    ? 'border-brand-200 bg-mint/50'
                    : 'border-line bg-surface hover:border-brand-200 hover:bg-surface-raised',
                )}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(event) => onToggle(item.key, event.target.checked)}
                  className="mt-0.5 size-4 shrink-0 accent-brand-700"
                />
                <span>
                  <span className="block text-xs font-semibold text-ink">
                    {item.title}
                  </span>
                  <span className="mt-0.5 block text-[0.65rem] leading-relaxed text-muted">
                    {item.text}
                  </span>
                </span>
              </label>
            )
          })}
        </div>
      </div>

      <div className="flex items-start gap-2.5 rounded-2xl border border-warning-100 bg-warning-50 p-4">
        <CircleAlert
          className="mt-0.5 size-4 shrink-0 text-warning-500"
          aria-hidden="true"
        />
        <p className="text-[0.68rem] leading-relaxed text-warning-600">
          <span className="font-semibold">
            On-chain publishing is not enabled in this build.
          </span>{' '}
          The registry and escrow contracts are not deployed. When they are,
          a successful transaction receipt — not a submitted wallet prompt —
          will be required before any project is labelled on-chain.
        </p>
      </div>

      <p className="flex items-center gap-2 text-[0.62rem] text-faint">
        <Info className="size-3" aria-hidden="true" />
        Drafts are saved to this browser only and are not tied to your wallet.
        Clearing site data removes them.
      </p>
    </div>
  )
}

export default ProjectReview
