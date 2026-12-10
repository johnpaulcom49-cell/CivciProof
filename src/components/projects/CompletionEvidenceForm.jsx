import { useState } from 'react'
import {
  AlertTriangle,
  Camera,
  FileText,
  ImagePlus,
  LoaderCircle,
  ShieldCheck,
  Trash2,
} from 'lucide-react'
import { Button } from '@/components/common/Button'
import { FormField, Textarea } from '@/components/common/FormField'
import { TransactionProgress } from '@/components/web3/TransactionProgress'
import { useEscrowAction } from '@/hooks/useEscrowAction'
import {
  encodeCompletionEvidence,
  submitCompletion,
} from '@/services/escrow'
import { saveCompletionPreviews } from '@/services/evidenceStore'
import { createImagePreview, formatBytes, hashFile } from '@/services/projects'
import { cn } from '@/utils/cn'

const MAX_IMAGES = 4
const MAX_DOCUMENTS = 4
const IMAGE_MAX_MB = 8
const DOCUMENT_MAX_MB = 10

const emptyGroup = { before: [], after: [], documents: [] }

function fileId(file) {
  return `${file.name}-${file.size}-${file.lastModified}`
}

function FileDrop({ id, label, hint, accept, multiple, onFiles, busy }) {
  return (
    <label
      htmlFor={id}
      className="flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-line-strong bg-surface-raised px-3 py-4 text-center transition hover:border-brand-300 hover:bg-mint/25 focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-600/35"
    >
      <ImagePlus className="size-4 text-brand-600" aria-hidden="true" />
      <span className="text-[0.68rem] font-semibold text-ink">{label}</span>
      <span className="text-[0.58rem] text-faint">{hint}</span>
      {busy ? (
        <LoaderCircle className="mt-1 size-3 animate-spin text-brand-600" aria-hidden="true" />
      ) : null}
      <input
        id={id}
        type="file"
        accept={accept}
        multiple={multiple}
        className="sr-only"
        onChange={onFiles}
      />
    </label>
  )
}

function PreviewStrip({ items, onRemove }) {
  if (!items.length) return null
  return (
    <ul className="mt-2 grid gap-2 sm:grid-cols-2">
      {items.map((item) => (
        <li
          key={item.id}
          className="flex items-center gap-2 rounded-lg border border-line bg-surface p-2"
        >
          {item.preview ? (
            <img
              src={item.preview}
              alt={`Local preview of ${item.name}`}
              className="size-10 shrink-0 rounded-md object-cover"
            />
          ) : (
            <span className="grid size-10 shrink-0 place-items-center rounded-md bg-mint text-brand-700">
              <FileText className="size-4" aria-hidden="true" />
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-[0.66rem] font-semibold text-ink">
              {item.name}
            </p>
            <p className="truncate font-mono text-[0.55rem] text-faint">
              {item.hash ? `${item.hash.slice(0, 18)}…` : 'no hash'}
              {item.size ? ` · ${formatBytes(item.size)}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onRemove(item.id)}
            className="grid size-6 shrink-0 place-items-center rounded-md text-faint transition hover:bg-danger-50 hover:text-danger-600"
            aria-label={`Remove ${item.name}`}
          >
            <Trash2 className="size-3" aria-hidden="true" />
          </button>
        </li>
      ))}
    </ul>
  )
}

export function CompletionEvidenceForm({ project, onSubmitted, className }) {
  const [description, setDescription] = useState('')
  const [files, setFiles] = useState(emptyGroup)
  const [fileError, setFileError] = useState('')
  const [hashing, setHashing] = useState(false)
  const runState = useEscrowAction({ onChanged: onSubmitted })

  const addFiles = async (group, fileList) => {
    const incoming = Array.from(fileList || [])
    if (!incoming.length) return
    setFileError('')

    const isImageGroup = group === 'before' || group === 'after'
    const limit = isImageGroup ? MAX_IMAGES : MAX_DOCUMENTS
    const current = files[group]
    if (current.length + incoming.length > limit) {
      setFileError(
        `You can attach up to ${limit} ${isImageGroup ? 'photographs' : 'documents'} in this section.`,
      )
      return
    }

    setHashing(true)
    try {
      const prepared = []
      for (const file of incoming) {
        if (isImageGroup) {
          if (!String(file.type).startsWith('image/')) {
            setFileError('Before and after evidence must be image files.')
            continue
          }
          if (file.size > IMAGE_MAX_MB * 1024 * 1024) {
            setFileError(`Each photograph must be ${IMAGE_MAX_MB} MB or smaller.`)
            continue
          }
        } else if (file.size > DOCUMENT_MAX_MB * 1024 * 1024) {
          setFileError(`Each document must be ${DOCUMENT_MAX_MB} MB or smaller.`)
          continue
        }

        const [hash, preview] = await Promise.all([
          hashFile(file),
          isImageGroup
            ? createImagePreview(file, { maxWidth: 960, quality: 0.72 })
            : Promise.resolve(null),
        ])
        prepared.push({
          id: fileId(file),
          name: file.name,
          size: file.size,
          type: file.type,
          hash,
          preview,
          file,
        })
      }
      if (prepared.length) {
        setFiles((currentFiles) => ({
          ...currentFiles,
          [group]: [...currentFiles[group], ...prepared],
        }))
      }
    } finally {
      setHashing(false)
    }
  }

  const remove = (group, id) => {
    setFiles((current) => ({
      ...current,
      [group]: current[group].filter((item) => item.id !== id),
    }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setFileError('')

    const trimmed = description.trim()
    if (trimmed.length < 20) {
      setFileError('Describe the completed work in at least 20 characters.')
      return
    }
    if (!files.before.length || !files.after.length) {
      setFileError(
        'Attach at least one before photograph and one after photograph.',
      )
      return
    }

    let encoded
    try {
      encoded = encodeCompletionEvidence({
        description: trimmed,
        before: files.before,
        after: files.after,
        documents: files.documents,
      })
    } catch (error) {
      setFileError(error?.message || 'The evidence could not be encoded.')
      return
    }

    const result = await runState.run(
      ({ provider, onStatus }) =>
        submitCompletion({
          provider,
          contractProjectId: project.contractProjectId,
          evidenceHash: encoded.evidenceHash,
          evidenceURI: encoded.evidenceURI,
          onStatus,
        }),
      {
        title: 'Completion evidence submitted',
        description: 'Registered verifiers can now review the completed work.',
        successDescription:
          'The evidence hash and manifest are recorded in the escrow contract. Verifiers can now approve or reject the work.',
      },
    )

    if (result) {
      saveCompletionPreviews(project.contractProjectId, {
        description: trimmed,
        before: files.before.map(({ name, hash, preview }) => ({
          name,
          hash,
          preview,
        })),
        after: files.after.map(({ name, hash, preview }) => ({
          name,
          hash,
          preview,
        })),
        documents: files.documents.map(({ name, hash, size, type }) => ({
          name,
          hash,
          size,
          type,
        })),
      })
      setDescription('')
      setFiles(emptyGroup)
    }
  }

  return (
    <form
      className={cn(
        'rounded-2xl border border-brand-100 bg-mint/25 p-4 sm:p-5',
        className,
      )}
      onSubmit={handleSubmit}
    >
      <div className="flex items-start gap-2.5">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-800 text-white">
          <Camera className="size-4" aria-hidden="true" />
        </span>
        <div>
          <h3 className="text-sm font-semibold text-ink">
            Submit completion evidence
          </h3>
          <p className="mt-0.5 text-[0.66rem] leading-relaxed text-muted">
            Record what was completed, then attach before-and-after photographs
            and supporting documents. The contract stores a hash and evidence
            manifest; the photographs themselves stay in this browser.
          </p>
        </div>
      </div>

      <div className="mt-4 space-y-3">
        <FormField
          label="Completed work description"
          hint="What changed, where, and what the community should verify."
          error={fileError && !description.trim() ? fileError : undefined}
        >
          {({ id, invalid, ...aria }) => (
            <Textarea
              id={id}
              invalid={invalid}
              {...aria}
              rows={4}
              maxLength={1200}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Describe the completed work, materials used and any remaining limitations…"
            />
          )}
        </FormField>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <p className="mb-1.5 text-[0.65rem] font-semibold text-ink-soft">
              Before photographs
            </p>
            <FileDrop
              id="completion-before"
              label="Add before photos"
              hint={`${files.before.length}/${MAX_IMAGES} · JPEG, PNG or WebP`}
              accept="image/jpeg,image/png,image/webp"
              multiple
              busy={hashing}
              onFiles={(event) => addFiles('before', event.target.files)}
            />
            <PreviewStrip
              items={files.before}
              onRemove={(id) => remove('before', id)}
            />
          </div>
          <div>
            <p className="mb-1.5 text-[0.65rem] font-semibold text-ink-soft">
              After photographs
            </p>
            <FileDrop
              id="completion-after"
              label="Add after photos"
              hint={`${files.after.length}/${MAX_IMAGES} · JPEG, PNG or WebP`}
              accept="image/jpeg,image/png,image/webp"
              multiple
              busy={hashing}
              onFiles={(event) => addFiles('after', event.target.files)}
            />
            <PreviewStrip
              items={files.after}
              onRemove={(id) => remove('after', id)}
            />
          </div>
        </div>

        <div>
          <p className="mb-1.5 text-[0.65rem] font-semibold text-ink-soft">
            Supporting documents
          </p>
          <FileDrop
            id="completion-documents"
            label="Attach documents"
            hint={`${files.documents.length}/${MAX_DOCUMENTS} · PDF, DOC, XLS, CSV`}
            accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,application/pdf"
            multiple
            busy={hashing}
            onFiles={(event) => addFiles('documents', event.target.files)}
          />
          <PreviewStrip
            items={files.documents}
            onRemove={(id) => remove('documents', id)}
          />
        </div>

        {fileError ? (
          <p className="flex items-start gap-1.5 rounded-lg border border-danger-100 bg-danger-50 p-2.5 text-[0.64rem] leading-relaxed text-danger-600">
            <AlertTriangle className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
            {fileError}
          </p>
        ) : null}

        <p className="flex items-start gap-2 rounded-xl border border-warning-100 bg-warning-50 p-3 text-[0.64rem] leading-relaxed text-warning-600">
          <ShieldCheck className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          Photographs are supporting evidence. They are not independent proof
          that the work meets technical standards, and verifiers still apply the
          project&apos;s agreed conditions.
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit" size="sm" loading={runState.busy || hashing}>
            Submit evidence on-chain
          </Button>
          <span className="text-[0.6rem] text-faint">
            Your wallet must approve the transaction. Nothing is submitted
            silently.
          </span>
        </div>

        <TransactionProgress
          status={runState.txStatus}
          hash={runState.txHash}
          error={runState.error}
        />
      </div>
    </form>
  )
}

export default CompletionEvidenceForm
