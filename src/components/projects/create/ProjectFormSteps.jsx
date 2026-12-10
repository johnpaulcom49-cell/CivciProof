import { useRef, useState } from 'react'
import {
  CalendarDays,
  CircleAlert,
  Coins,
  FileText,
  ImagePlus,
  Info,
  MapPin,
  ShieldCheck,
  Trash2,
  Upload,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react'
import { PROJECT_CATEGORIES, VALIDATION_LIMITS } from '@/config/projectOptions'
import { Badge } from '@/components/common/Badge'
import { buttonStyles } from '@/components/common/Button'
import { FormField, Input, Select, Textarea } from '@/components/common/FormField'
import { formatBytes } from '@/services/projects'
import { cn } from '@/utils/cn'
import {
  COVER_MAX_MB,
  DOCUMENT_ACCEPT,
  DOCUMENT_MAX_MB,
  IMAGE_ACCEPT,
  MAX_DOCUMENTS,
  MAX_PHOTOS,
  PHOTO_MAX_MB,
  formatDisplayDate,
  getVerifierAddresses,
} from './wizardHelpers'

function CharacterCount({ value, max }) {
  const length = String(value || '').length
  return (
    <span
      className={cn(
        'text-[0.6rem] font-normal',
        length > max ? 'text-danger-600' : 'text-faint',
      )}
    >
      {length}/{max}
    </span>
  )
}

function Notice({ tone = 'info', icon: Icon = Info, children }) {
  const tones = {
    info: 'border-brand-100 bg-mint/65 text-brand-800',
    warning: 'border-warning-100 bg-warning-50 text-warning-600',
    lime: 'border-lime-300/70 bg-lime-100/55 text-lime-600',
    danger: 'border-danger-100 bg-danger-50 text-danger-600',
  }

  return (
    <div className={cn('flex items-start gap-2.5 rounded-2xl border p-3.5', tones[tone])}>
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <div className="text-[0.7rem] leading-relaxed">{children}</div>
    </div>
  )
}

function AddressInput({
  id,
  invalid,
  describedBy,
  value,
  onChange,
  placeholder,
}) {
  return (
    <div className="relative">
      <Wallet
        className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-faint"
        aria-hidden="true"
      />
      <Input
        id={id}
        invalid={invalid}
        aria-describedby={describedBy}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        autoComplete="off"
        spellCheck={false}
        className="pl-10 font-mono text-[0.78rem]"
      />
    </div>
  )
}

export function ProjectInfoStep({ form, errors, update }) {
  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          label="Project title"
          required
          error={errors.title}
          hint="A specific infrastructure project, not a general appeal."
          className="sm:col-span-2"
          labelClassName="pr-1"
        >
          {({ id, invalid, ...aria }) => (
            <div className="space-y-1.5">
              <Input
                id={id}
                invalid={invalid}
                {...aria}
                value={form.title}
                onChange={(event) => update('title', event.target.value)}
                placeholder="e.g. Restore the Mwangaza community borehole"
                maxLength={100}
              />
              <div className="flex justify-end">
                <CharacterCount value={form.title} max={100} />
              </div>
            </div>
          )}
        </FormField>

        <FormField
          label="Project category"
          required
          error={errors.category}
          hint="Categories keep the registry filterable."
        >
          <Select
            value={form.category}
            onChange={(event) => update('category', event.target.value)}
          >
            <option value="">Select a category</option>
            {PROJECT_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </Select>
        </FormField>

        <FormField
          label="Community name"
          required
          error={errors.community}
          hint="The group accountable for the project."
        >
          <Input
            value={form.community}
            onChange={(event) => update('community', event.target.value)}
            placeholder="e.g. Mwangaza Water Committee"
            maxLength={90}
          />
        </FormField>

        <FormField
          label="Community location"
          required
          error={errors.location}
          hint="Town, district, region or country."
          className="sm:col-span-2"
        >
          {({ id, invalid, ...aria }) => (
            <div className="relative">
              <MapPin
                className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-faint"
                aria-hidden="true"
              />
              <Input
                id={id}
                invalid={invalid}
                {...aria}
                value={form.location}
                onChange={(event) => update('location', event.target.value)}
                placeholder="e.g. Kajiado County, Kenya"
                maxLength={140}
                className="pl-10"
              />
            </div>
          )}
        </FormField>

        <FormField
          label="Detailed project description"
          required
          error={errors.description}
          hint="Explain the work, materials and expected outcome."
          className="sm:col-span-2"
          labelClassName="pr-1"
        >
          {({ id, invalid, ...aria }) => (
            <div className="space-y-1.5">
              <Textarea
                id={id}
                invalid={invalid}
                {...aria}
                value={form.description}
                onChange={(event) => update('description', event.target.value)}
                placeholder="Describe what will be built or repaired, who will do the work and what changes for residents when it is complete."
                rows={6}
                maxLength={2400}
              />
              <div className="flex justify-end">
                <CharacterCount value={form.description} max={2400} />
              </div>
            </div>
          )}
        </FormField>

        <FormField
          label="Problem being solved"
          required
          error={errors.problem}
          hint="What is broken, who is affected and why it matters now."
          className="sm:col-span-2"
          labelClassName="pr-1"
        >
          {({ id, invalid, ...aria }) => (
            <div className="space-y-1.5">
              <Textarea
                id={id}
                invalid={invalid}
                {...aria}
                value={form.problem}
                onChange={(event) => update('problem', event.target.value)}
                placeholder="e.g. The pump has failed for six weeks, forcing 1,200 residents to collect water from an unsafe river."
                rows={4}
                maxLength={1600}
              />
              <div className="flex justify-end">
                <CharacterCount value={form.problem} max={1600} />
              </div>
            </div>
          )}
        </FormField>
      </div>

      <Notice tone="lime" icon={Info}>
        <span className="font-semibold">Be specific about the outcome.</span>{' '}
        Reviewers compare the promised work with the evidence submitted later.
        Vague descriptions make verification harder and can delay the escrow
        release.
      </Notice>
    </div>
  )
}

export function FundingStep({ form, errors, update }) {
  const target = Number(form.target)
  const formattedTarget = Number.isFinite(target) && target > 0
    ? target.toLocaleString('en-US', { maximumFractionDigits: 2 })
    : '0'

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          label="Funding target"
          required
          error={errors.target}
          hint="The total tUSD8 needed to complete the work."
        >
          {({ id, invalid, ...aria }) => (
            <div className="relative">
              <Coins
                className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-faint"
                aria-hidden="true"
              />
              <Input
                id={id}
                invalid={invalid}
                {...aria}
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                value={form.target}
                onChange={(event) => update('target', event.target.value)}
                placeholder="15000"
                className="pl-10 pr-20 font-display text-base font-semibold"
              />
              <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[0.68rem] font-semibold text-faint">
                tUSD8
              </span>
            </div>
          )}
        </FormField>

        <FormField
          label="Funding deadline"
          required
          error={errors.fundingDeadline}
          hint="Contributions stop at 23:59 on this date."
        >
          {({ id, invalid, ...aria }) => (
            <div className="relative">
              <CalendarDays
                className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-faint"
                aria-hidden="true"
              />
              <Input
                id={id}
                invalid={invalid}
                {...aria}
                type="date"
                value={form.fundingDeadline}
                onChange={(event) =>
                  update('fundingDeadline', event.target.value)
                }
                className="pl-10"
              />
            </div>
          )}
        </FormField>

        <FormField
          label="Proposed contractor wallet address"
          required
          error={errors.contractorAddress}
          hint="Escrow releases go to this address — never to CivicProof."
          className="sm:col-span-2"
        >
          {({ id, invalid, ...aria }) =>
            (
              <AddressInput
                id={id}
                invalid={invalid}
                describedBy={aria['aria-describedby']}
                value={form.contractorAddress}
                onChange={(value) => update('contractorAddress', value)}
                placeholder="0x…"
              />
            )
          }
        </FormField>

        <FormField
          label="Contractor description"
          required
          error={errors.contractorDescription}
          hint="Who is doing the work, and what are they responsible for?"
          className="sm:col-span-2"
          labelClassName="pr-1"
        >
          {({ id, invalid, ...aria }) => (
            <div className="space-y-1.5">
              <Textarea
                id={id}
                invalid={invalid}
                {...aria}
                value={form.contractorDescription}
                onChange={(event) =>
                  update('contractorDescription', event.target.value)
                }
                placeholder="e.g. A local civil works company responsible for materials, installation, testing and a 12-month workmanship warranty."
                rows={4}
                maxLength={800}
              />
              <div className="flex justify-end">
                <CharacterCount value={form.contractorDescription} max={800} />
              </div>
            </div>
          )}
        </FormField>
      </div>

      <div className="grid gap-3 sm:grid-cols-[1.15fr_0.85fr]">
        <div className="rounded-2xl border border-line bg-surface-raised p-4">
          <p className="type-eyebrow text-faint">Funding summary</p>
          <p className="mt-2 font-display text-2xl font-bold tracking-[-0.035em] text-ink">
            {formattedTarget}{' '}
            <span className="text-sm font-semibold text-muted">tUSD8</span>
          </p>
          <p className="mt-1 text-[0.68rem] leading-relaxed text-muted">
            Closes {formatDisplayDate(form.fundingDeadline)} · funds held in
            escrow, not by the creator.
          </p>
        </div>
        <div className="flex gap-2.5 rounded-2xl border border-lime-300/70 bg-lime-100/50 p-4">
          <ShieldCheck
            className="mt-0.5 size-4 shrink-0 text-lime-600"
            aria-hidden="true"
          />
          <p className="text-[0.68rem] leading-relaxed text-lime-600">
            <span className="font-semibold">Release depends on verification.</span>{' '}
            Reaching the target does not send funds to the contractor
            automatically.
          </p>
        </div>
      </div>

      <Notice tone="warning" icon={CircleAlert}>
        <span className="font-semibold">No funds move in this preview.</span>{' '}
        The escrow contract is not deployed yet. This form prepares the exact
        inputs a future contract call will need.
      </Notice>
    </div>
  )
}

export function VerificationStep({ form, errors, update, walletAddress }) {
  const verifiers = getVerifierAddresses(form.verifierAddresses)
  const approval = Number(form.minimumApproval)

  return (
    <div className="space-y-5">
      <Notice tone="info" icon={UserCheck}>
        <span className="font-semibold">
          Verifier eligibility must be established before voting starts.
        </span>{' '}
        Listing an address here proposes a reviewer. It does not automatically
        grant voting rights. The deployed contract must confirm each verifier
        before the verification window opens, and only eligible wallets may
        approve or reject the work.
      </Notice>

      <FormField
        label="Authorized community verifier wallet addresses"
        required
        error={errors.verifierAddresses}
        hint="One EVM address per line. Separate with commas if easier."
        labelClassName="pr-1"
      >
        {({ id, invalid, ...aria }) => (
          <div className="space-y-1.5">
            <Textarea
              id={id}
              invalid={invalid}
              {...aria}
              value={form.verifierAddresses}
              onChange={(event) =>
                update('verifierAddresses', event.target.value)
              }
              placeholder={'0x…\n0x…'}
              rows={5}
              spellCheck={false}
              className="font-mono text-[0.76rem]"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[0.65rem] text-muted">
                {verifiers.length} address{verifiers.length === 1 ? '' : 'es'}{' '}
                proposed
              </span>
              {walletAddress ? (
                <button
                  type="button"
                  onClick={() =>
                    update(
                      'verifierAddresses',
                      [form.verifierAddresses, walletAddress]
                        .filter(Boolean)
                        .join('\n'),
                    )
                  }
                  className={buttonStyles({ variant: 'ghost', size: 'xs' })}
                >
                  Add my wallet
                </button>
              ) : null}
            </div>
          </div>
        )}
      </FormField>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          label="Minimum approval percentage"
          required
          error={errors.minimumApproval}
          hint="Share of eligible verifiers that must approve."
        >
          {({ id, invalid, ...aria }) => (
            <div className="rounded-2xl border border-line bg-surface-raised p-4">
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-display text-3xl font-bold tracking-[-0.04em] text-ink">
                  {Number.isFinite(approval) ? approval : 0}%
                </span>
                <Badge variant="brand" size="xs">
                  Threshold
                </Badge>
              </div>
              <input
                id={id}
                aria-invalid={invalid || undefined}
                {...aria}
                type="range"
                min="1"
                max="100"
                step="1"
                value={form.minimumApproval}
                onChange={(event) =>
                  update('minimumApproval', event.target.value)
                }
                className="mt-3 w-full accent-brand-700"
              />
              <div className="mt-2 flex justify-between text-[0.58rem] font-medium text-faint">
                <span>1%</span>
                <span>100%</span>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {[50, 66, 75, 100].map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => update('minimumApproval', String(value))}
                    className={cn(
                      'rounded-full border px-2.5 py-1 text-[0.62rem] font-semibold transition',
                      Number(form.minimumApproval) === value
                        ? 'border-brand-800 bg-brand-800 text-white'
                        : 'border-line bg-surface text-muted hover:border-brand-200 hover:bg-mint',
                    )}
                  >
                    {value}%
                  </button>
                ))}
              </div>
            </div>
          )}
        </FormField>

        <FormField
          label="Verification deadline"
          required
          error={errors.verificationDeadline}
          hint="Evidence and decisions must be complete by this date."
        >
          {({ id, invalid, ...aria }) => (
            <Input
              id={id}
              invalid={invalid}
              {...aria}
              type="date"
              min={form.fundingDeadline || undefined}
              value={form.verificationDeadline}
              onChange={(event) =>
                update('verificationDeadline', event.target.value)
              }
            />
          )}
        </FormField>

        <FormField
          label="Challenge period (days)"
          required
          error={errors.challengePeriod}
          hint="Time contributors have to dispute an approval."
        >
          {({ id, invalid, ...aria }) => (
            <div className="space-y-2">
              <Input
                id={id}
                invalid={invalid}
                {...aria}
                type="number"
                min="1"
                max="90"
                step="1"
                value={form.challengePeriod}
                onChange={(event) =>
                  update('challengePeriod', event.target.value)
                }
              />
              <div className="flex flex-wrap gap-1.5">
                {[3, 7, 14, 30].map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => update('challengePeriod', String(value))}
                    className={cn(
                      'rounded-full border px-2.5 py-1 text-[0.62rem] font-semibold transition',
                      Number(form.challengePeriod) === value
                        ? 'border-brand-800 bg-brand-800 text-white'
                        : 'border-line bg-surface text-muted hover:border-brand-200 hover:bg-mint',
                    )}
                  >
                    {value}d
                  </button>
                ))}
              </div>
            </div>
          )}
        </FormField>

        <FormField
          label="Dispute resolver address"
          required
          error={errors.disputeResolver}
          hint="The wallet authorised to decide a challenged outcome."
        >
          {({ id, invalid, ...aria }) => (
            <div className="space-y-1.5">
              <AddressInput
                id={id}
                invalid={invalid}
                describedBy={aria['aria-describedby']}
                value={form.disputeResolver}
                onChange={(value) => update('disputeResolver', value)}
                placeholder="0x…"
              />
              {walletAddress ? (
                <button
                  type="button"
                  onClick={() => update('disputeResolver', walletAddress)}
                  className={buttonStyles({ variant: 'ghost', size: 'xs' })}
                >
                  Use my wallet
                </button>
              ) : null}
            </div>
          )}
        </FormField>
      </div>

      <Notice tone="lime" icon={ShieldCheck}>
        <span className="font-semibold">Design the review before funding.</span>{' '}
        Contributors should know who can approve the work, how many approvals
        are needed, how long a challenge stays open and who resolves a dispute.
      </Notice>
    </div>
  )
}

function UploadZone({
  id,
  onFiles,
  accept,
  multiple = false,
  icon: Icon = Upload,
  title,
  hint,
  actionLabel = 'Browse files',
  disabled = false,
  compact = false,
}) {
  const inputRef = useRef(null)
  const [dragging, setDragging] = useState(false)

  const handleFiles = (fileList) => {
    const files = Array.from(fileList || [])
    if (files.length) onFiles(files)
  }

  return (
    <div
      onDragOver={(event) => {
        if (disabled) return
        event.preventDefault()
        setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => {
        if (disabled) return
        event.preventDefault()
        setDragging(false)
        handleFiles(event.dataTransfer.files)
      }}
      className={cn(
        'rounded-2xl border border-dashed transition-colors',
        dragging
          ? 'border-brand-400 bg-mint'
          : 'border-line-strong bg-surface-raised hover:border-brand-200',
        disabled && 'opacity-60',
      )}
    >
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        className="sr-only"
        onChange={(event) => {
          handleFiles(event.target.files)
          event.target.value = ''
        }}
      />
      <button
        type="button"
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
        className={cn(
          'flex w-full items-center gap-3 text-left',
          compact ? 'p-3.5' : 'flex-col justify-center p-6 text-center sm:flex-row sm:text-left',
        )}
      >
        <span
          className={cn(
            'grid shrink-0 place-items-center rounded-xl border border-brand-100 bg-mint text-brand-700',
            compact ? 'size-9' : 'size-11',
          )}
        >
          <Icon className={compact ? 'size-4' : 'size-5'} aria-hidden="true" />
        </span>
        <span className={cn('min-w-0', !compact && 'sm:flex-1')}>
          <span className="block text-xs font-semibold text-ink">{title}</span>
          <span className="mt-0.5 block text-[0.65rem] leading-relaxed text-muted">
            {hint}
          </span>
        </span>
        <span
          className={cn(
            'shrink-0 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[0.65rem] font-semibold text-ink-soft',
            !compact && 'mt-1 sm:mt-0',
          )}
        >
          {actionLabel}
        </span>
      </button>
    </div>
  )
}

function FileHash({ hash }) {
  if (!hash) {
    return (
      <span className="text-[0.56rem] text-faint">
        Hash unavailable in this browser
      </span>
    )
  }
  return (
    <span
      className="font-mono text-[0.56rem] text-faint"
      title={`SHA-256: ${hash}`}
    >
      SHA-256 {hash.slice(0, 10)}…{hash.slice(-6)}
    </span>
  )
}

function EvidenceRow({ file, onRemove, icon: Icon = FileText }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-mint text-brand-700">
        <Icon className="size-4" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-xs font-semibold text-ink">
          {file.name}
        </span>
        <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-[0.6rem] text-muted">
            {formatBytes(file.size)}
          </span>
          <FileHash hash={file.hash} />
        </span>
      </span>
      <button
        type="button"
        onClick={onRemove}
        className="grid size-8 shrink-0 place-items-center rounded-lg text-faint transition hover:bg-danger-50 hover:text-danger-600"
        aria-label={`Remove ${file.name}`}
      >
        <Trash2 className="size-3.5" aria-hidden="true" />
      </button>
    </div>
  )
}

export function EvidenceStep({
  form,
  errors,
  update,
  evidence,
  fileErrors,
  busy,
  onCover,
  onPhotos,
  onDocuments,
  onRemoveCover,
  onRemovePhoto,
  onRemoveDocument,
}) {
  return (
    <div className="space-y-5">
      <div>
        <div className="mb-2 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-ink">Project cover image</p>
            <p className="mt-0.5 text-[0.65rem] text-muted">
              JPEG, PNG or WebP · up to {COVER_MAX_MB} MB
            </p>
          </div>
          {busy ? (
            <Badge variant="info" size="xs" dot>
              Processing
            </Badge>
          ) : null}
        </div>

        {evidence.cover ? (
          <div className="overflow-hidden rounded-2xl border border-line bg-surface">
            <div className="relative aspect-[16/7] overflow-hidden bg-pine-900">
              <img
                src={evidence.cover.preview}
                alt={`Cover preview for ${form.title || 'the project'}`}
                className="size-full object-cover"
              />
              <button
                type="button"
                onClick={onRemoveCover}
                className="absolute right-3 top-3 grid size-8 place-items-center rounded-lg bg-pine-950/60 text-white/80 backdrop-blur transition hover:bg-danger-500 hover:text-white"
                aria-label="Remove cover image"
              >
                <Trash2 className="size-3.5" aria-hidden="true" />
              </button>
            </div>
            <div className="flex items-center justify-between gap-3 px-3.5 py-3">
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-ink">
                  {evidence.cover.name}
                </p>
                <FileHash hash={evidence.cover.hash} />
              </div>
              <span className="shrink-0 text-[0.6rem] text-muted">
                {formatBytes(evidence.cover.size)}
              </span>
            </div>
          </div>
        ) : (
          <UploadZone
            id="project-cover"
            onFiles={onCover}
            accept={IMAGE_ACCEPT}
            icon={ImagePlus}
            title="Drop a cover image here"
            hint="A clear photo of the site or the work to be done."
            actionLabel="Choose image"
            disabled={busy}
          />
        )}
        {errors.cover ? (
          <p className="mt-1.5 text-[0.68rem] text-danger-600">{errors.cover}</p>
        ) : null}
        {fileErrors.cover ? (
          <p className="mt-1.5 text-[0.68rem] text-danger-600">
            {fileErrors.cover}
          </p>
        ) : null}
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-ink">
              Supporting photographs
            </p>
            <p className="mt-0.5 text-[0.65rem] text-muted">
              Up to {MAX_PHOTOS} images · {PHOTO_MAX_MB} MB each
            </p>
          </div>
          <Badge variant="neutral" size="xs">
            {evidence.photos.length}/{MAX_PHOTOS}
          </Badge>
        </div>

        <div className="space-y-2">
          {evidence.photos.map((photo) => (
            <EvidenceRow
              key={photo.id || photo.name}
              file={photo}
              icon={ImagePlus}
              onRemove={() => onRemovePhoto(photo)}
            />
          ))}
        </div>

        {evidence.photos.length < MAX_PHOTOS ? (
          <div className="mt-2">
            <UploadZone
              id="project-photos"
              onFiles={onPhotos}
              accept={IMAGE_ACCEPT}
              multiple
              compact
              icon={ImagePlus}
              title="Add supporting photographs"
              hint="Site conditions, materials, community meetings or previous work."
              actionLabel="Add photos"
              disabled={busy}
            />
          </div>
        ) : null}
        {errors.photos ? (
          <p className="mt-1.5 text-[0.68rem] text-danger-600">{errors.photos}</p>
        ) : null}
        {fileErrors.photos ? (
          <p className="mt-1.5 text-[0.68rem] text-danger-600">
            {fileErrors.photos}
          </p>
        ) : null}
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-ink">
              Supporting documents
            </p>
            <p className="mt-0.5 text-[0.65rem] text-muted">
              Up to {MAX_DOCUMENTS} files · {DOCUMENT_MAX_MB} MB each · PDF,
              Office, CSV, text or images
            </p>
          </div>
          <Badge variant="neutral" size="xs">
            {evidence.documents.length}/{MAX_DOCUMENTS}
          </Badge>
        </div>

        <div className="space-y-2">
          {evidence.documents.map((document) => (
            <EvidenceRow
              key={document.id || document.name}
              file={document}
              onRemove={() => onRemoveDocument(document)}
            />
          ))}
        </div>

        {evidence.documents.length < MAX_DOCUMENTS ? (
          <div className="mt-2">
            <UploadZone
              id="project-documents"
              onFiles={onDocuments}
              accept={DOCUMENT_ACCEPT}
              multiple
              compact
              icon={FileText}
              title="Add supporting documents"
              hint="Quotes, surveys, permits, engineer reports or community minutes."
              actionLabel="Add documents"
              disabled={busy}
            />
          </div>
        ) : null}
        {errors.documents ? (
          <p className="mt-1.5 text-[0.68rem] text-danger-600">
            {errors.documents}
          </p>
        ) : null}
        {fileErrors.documents ? (
          <p className="mt-1.5 text-[0.68rem] text-danger-600">
            {fileErrors.documents}
          </p>
        ) : null}
      </div>

      <FormField
        label="Project location description"
        required
        error={errors.locationDescription}
        hint="Help verifiers find the site and understand the surrounding area."
        labelClassName="pr-1"
      >
        {({ id, invalid, ...aria }) => (
          <div className="space-y-1.5">
            <Textarea
              id={id}
              invalid={invalid}
              {...aria}
              value={form.locationDescription}
              onChange={(event) =>
                update('locationDescription', event.target.value)
              }
              placeholder="e.g. The borehole sits beside the primary school on Mwangaza Road, 2 km east of the market. Access is by the gravel track opposite the health post."
              rows={4}
              maxLength={700}
            />
            <div className="flex justify-end">
              <CharacterCount value={form.locationDescription} max={700} />
            </div>
          </div>
        )}
      </FormField>

      <Notice tone="warning" icon={CircleAlert}>
        <span className="font-semibold">
          These files stay in this browser.
        </span>{' '}
        The preview stores compressed local references and a SHA-256 hash for
        each file. Nothing is uploaded or made permanently available on-chain.
        A future publishing step must pin or upload the files and confirm the
        content hashes before the project is described as deployed.
      </Notice>

      <p className="flex items-center gap-2 text-[0.62rem] text-faint">
        <Users className="size-3" aria-hidden="true" />
        Accepted image types: JPEG, PNG, WebP. Documents are limited to{' '}
        {VALIDATION_LIMITS.documentMb} MB each.
      </p>
    </div>
  )
}

export function EvidenceSummary({ evidence, className }) {
  return (
    <div className={cn('space-y-2', className)}>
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
      <div className="flex flex-wrap gap-2 text-[0.62rem] text-muted">
        <span>{evidence.photos.length} photo(s)</span>
        <span aria-hidden="true">·</span>
        <span>{evidence.documents.length} document(s)</span>
      </div>
    </div>
  )
}
