"use client"

import { useState } from "react"
import { AlertCircle, Loader2 } from "lucide-react"
import type { JobStatus } from "@/lib/types"
import {
  JOB_STATUSES,
  JOB_STATUS_LABELS,
  JOB_STATUS_BADGE_CLASSES,
} from "@/lib/types"

interface JobStatusSelectProps {
  jobId: string
  status: JobStatus
  onChanged?: () => void
}

export function JobStatusSelect({ jobId, status, onChanged }: JobStatusSelectProps) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const current: JobStatus = JOB_STATUSES.includes(status) ? status : "ACTIVE"

  const handleChange = async (next: JobStatus) => {
    if (next === current) return
    setSaving(true)
    setError(null)
    try {
      const res = await fetch(`/api/jobs/${jobId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error || "Error al actualizar el estado")
      }
      onChanged?.()
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Error desconocido"
      setError(msg)
      console.error(msg)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex items-center" title={error || undefined}>
      <select
        value={current}
        disabled={saving}
        onChange={(e) => handleChange(e.target.value as JobStatus)}
        className={`shrink-0 cursor-pointer rounded-md border px-2 py-1 text-xs outline-none disabled:cursor-wait disabled:opacity-60 ${
          JOB_STATUS_BADGE_CLASSES[current]
        }`}
      >
        {JOB_STATUSES.map((s) => (
          <option key={s} value={s}>
            {JOB_STATUS_LABELS[s]}
          </option>
        ))}
      </select>
      {saving && <Loader2 className="ml-1.5 size-3 animate-spin text-zinc-500" />}
      {error && <AlertCircle className="ml-1.5 size-3.5 text-red-400" />}
    </div>
  )
}
