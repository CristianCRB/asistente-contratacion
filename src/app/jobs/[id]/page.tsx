"use client"

import { useEffect, useState, useCallback } from "react"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import {
  ArrowLeft,
  Upload,
  Users,
  Sliders,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ArrowUpDown,
  FileText,
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import type { Candidate, PipelineStatus, JobStatus } from "@/lib/types"
import { JOB_STATUSES, JOB_STATUS_LABELS, JOB_STATUS_BADGE_CLASSES } from "@/lib/types"

const STATUS_COLORS: Record<PipelineStatus, string> = {
  NEW: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  REVIEWED: "bg-purple-500/10 text-purple-400 border-purple-500/20",
  SHORTLISTED: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  INTERVIEW: "bg-indigo-500/10 text-indigo-400 border-indigo-500/20",
  OFFER: "bg-green-500/10 text-green-400 border-green-500/20",
  HIRED: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  REJECTED: "bg-red-500/10 text-red-400 border-red-500/20",
}

const STATUS_LABELS: Record<PipelineStatus, string> = {
  NEW: "Nuevo",
  REVIEWED: "Revisado",
  SHORTLISTED: "Preseleccionado",
  INTERVIEW: "Entrevista",
  OFFER: "Oferta",
  HIRED: "Contratado",
  REJECTED: "Rechazado",
}

interface JobDetail {
  id: string
  title: string
  company: string
  description: string
  skillsRequired: string[]
  status: JobStatus
  candidateCount: number
  candidates: Candidate[]
}

export default function JobDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [job, setJob] = useState<JobDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [threshold, setThreshold] = useState(70)
  const [sortBy, setSortBy] = useState<"score" | "name" | "date">("score")
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc")
  const [hideRejected, setHideRejected] = useState(false)
  const [updatingJobStatus, setUpdatingJobStatus] = useState<JobStatus | null>(null)
  const [jobStatusError, setJobStatusError] = useState<string | null>(null)

  const fetchJob = useCallback(() => {
    fetch(`/api/jobs/${id}`)
      .then((r) => r.json())
      .then((data) => {
        setJob(data.error ? null : data)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [id])

  useEffect(() => {
    fetchJob()
  }, [fetchJob])

  const updateStatus = async (candidateId: string, status: PipelineStatus) => {
    try {
      await fetch(`/api/candidates/${candidateId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId: id, status }),
      })
      fetchJob()
    } catch {}
  }

  const updateJobStatus = async (status: JobStatus) => {
    if (!job || status === job.status || updatingJobStatus) return
    setUpdatingJobStatus(status)
    setJobStatusError(null)
    try {
      const res = await fetch(`/api/jobs/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error || "Error al actualizar el estado del puesto")
      }
      fetchJob()
    } catch (err) {
      setJobStatusError(err instanceof Error ? err.message : "Error desconocido")
    } finally {
      setUpdatingJobStatus(null)
    }
  }

  const sortedCandidates = [...(job?.candidates || [])]
    .filter((c) => !hideRejected || (c.evaluation?.overallScore ?? 0) >= threshold)
    .sort((a, b) => {
      const aScore = a.evaluation?.overallScore ?? 0
      const bScore = b.evaluation?.overallScore ?? 0
      if (sortBy === "score") return sortDir === "desc" ? bScore - aScore : aScore - bScore
      if (sortBy === "name") return sortDir === "desc" ? b.fullName.localeCompare(a.fullName) : a.fullName.localeCompare(b.fullName)
      return sortDir === "desc" ? new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime() : new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    })

  const toggleSort = (field: typeof sortBy) => {
    if (sortBy === field) {
      setSortDir((d) => (d === "desc" ? "asc" : "desc"))
    } else {
      setSortBy(field)
      setSortDir("desc")
    }
  }

  if (loading) {
    return (
      <main className="flex-1 flex items-center justify-center">
        <div className="size-6 animate-spin rounded-full border-2 border-[#1E88FF] border-t-transparent" />
      </main>
    )
  }

  if (!job) {
    return (
      <main className="flex-1 flex flex-col items-center justify-center px-4">
        <AlertCircle className="mb-3 size-10 text-zinc-600" />
        <p className="text-sm text-zinc-400">Puesto no encontrado</p>
        <Button variant="outline" onClick={() => router.push("/jobs")} className="mt-4 text-xs">
          Volver a puestos
        </Button>
      </main>
    )
  }

  const passingCandidates = sortedCandidates.filter((c) => (c.evaluation?.overallScore ?? 0) >= threshold)
  const failingCandidates = sortedCandidates.filter((c) => (c.evaluation?.overallScore ?? 0) < threshold)

  return (
    <main className="flex-1 flex flex-col">
      <div className="mx-auto w-full max-w-6xl px-4 py-8">
        <button
          onClick={() => router.push("/jobs")}
          className="mb-4 flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-200 transition-colors"
        >
          <ArrowLeft className="size-3.5" />
          Volver a puestos
        </button>

        <div className="mb-6 flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">{job.title}</h1>
            <p className="text-sm text-zinc-400">{job.company}</p>
          </div>
          <div className="flex items-center gap-2">
            <Link href={`/jobs/${id}/evaluate`}>
              <Button className="bg-gradient-to-r from-[#1E88FF] to-[#22C1FF] border-none text-white text-xs">
                <Upload className="mr-1.5 size-3.5" />
                Evaluar CVs
              </Button>
            </Link>
          </div>
        </div>

        <div className="mb-6 grid gap-3 sm:grid-cols-3">
          <Card className="border-white/5 bg-white/[0.03]">
            <CardContent className="flex items-center gap-3 py-3">
              <Users className="size-5 text-[#1E88FF]" />
              <div>
                <p className="text-xs text-zinc-500">Total candidatos</p>
                <p className="text-lg font-bold text-white">{job.candidates.length}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="border-white/5 bg-white/[0.03]">
            <CardContent className="flex items-center gap-3 py-3">
              <CheckCircle2 className="size-5 text-[#22D66E]" />
              <div>
                <p className="text-xs text-zinc-500">Pasan filtro (&ge;{threshold}%)</p>
                <p className="text-lg font-bold text-white">{passingCandidates.length}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="border-white/5 bg-white/[0.03]">
            <CardContent className="flex items-center gap-3 py-3">
              <XCircle className="size-5 text-red-400" />
              <div>
                <p className="text-xs text-zinc-500">Descartados (&lt;{threshold}%)</p>
                <p className="text-lg font-bold text-white">{failingCandidates.length}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="mb-6 border-white/5 bg-white/[0.03]">
          <CardContent className="py-4">
            <div className="flex items-center gap-4">
              <Sliders className="size-4 text-zinc-400" />
              <span className="text-xs font-medium text-zinc-300 min-w-20">
                Filtro ATS: <span className="text-white">{threshold}%</span>
              </span>
              <input
                type="range"
                min={0}
                max={100}
                value={threshold}
                onChange={(e) => setThreshold(Number(e.target.value))}
                className="flex-1 h-1.5 rounded-full appearance-none bg-zinc-800 cursor-pointer
                  [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:size-4 [&::-webkit-slider-thumb]:rounded-full
                  [&::-webkit-slider-thumb]:bg-gradient-to-r [&::-webkit-slider-thumb]:from-[#1E88FF] [&::-webkit-slider-thumb]:to-[#22C1FF]
                  [&::-webkit-slider-thumb]:shadow-lg [&::-webkit-slider-thumb]:shadow-[#1E88FF]/30 [&::-webkit-slider-thumb]:cursor-pointer"
              />
              <div className="flex items-center gap-2">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hideRejected}
                    onChange={(e) => setHideRejected(e.target.checked)}
                    className="rounded border-zinc-700 bg-zinc-800 text-[#1E88FF] focus:ring-[#1E88FF]/30"
                  />
                  <span className="text-xs text-zinc-500">Ocultar descartados</span>
                </label>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="mb-6 border-white/5 bg-white/[0.03]">
          <CardContent className="py-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="min-w-24 text-xs font-medium text-zinc-300">
                Estado del puesto:
              </span>
              {JOB_STATUSES.map((s) => {
                const active = job.status === s
                const saving = updatingJobStatus === s
                return (
                  <button
                    key={s}
                    onClick={() => updateJobStatus(s)}
                    disabled={saving || updatingJobStatus !== null}
                    className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors disabled:cursor-wait disabled:opacity-60 ${
                      active
                        ? JOB_STATUS_BADGE_CLASSES[s]
                        : "border-white/10 bg-white/[0.03] text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    {saving ? "Guardando..." : JOB_STATUS_LABELS[s]}
                  </button>
                )
              })}
            </div>
            {jobStatusError && (
              <p className="mt-2 flex items-center gap-1.5 text-xs text-red-400">
                <AlertCircle className="size-3.5" />
                Error: {jobStatusError}
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="border-white/5 bg-white/[0.03]">
          <CardHeader className="border-b border-white/5 px-4 py-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-white">Candidatos</CardTitle>
              <div className="flex items-center gap-2">
                <button onClick={() => toggleSort("score")} className="flex items-center gap-1 text-xs text-zinc-400 hover:text-zinc-200">
                  Score <ArrowUpDown className="size-3" />
                </button>
                <button onClick={() => toggleSort("name")} className="flex items-center gap-1 text-xs text-zinc-400 hover:text-zinc-200">
                  Nombre <ArrowUpDown className="size-3" />
                </button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {sortedCandidates.length === 0 ? (
              <div className="flex flex-col items-center py-12">
                <FileText className="mb-3 size-10 text-zinc-600" />
                <p className="mb-1 text-sm text-zinc-400">No hay candidatos aún</p>
                <p className="mb-4 text-xs text-zinc-600">Sube CVs para empezar a evaluar</p>
                <Link href={`/jobs/${id}/evaluate`}>
                  <Button className="bg-gradient-to-r from-[#1E88FF] to-[#22C1FF] border-none text-white text-xs">
                    <Upload className="mr-1.5 size-3.5" />
                    Evaluar CVs
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-white/5">
                {sortedCandidates.map((candidate) => {
                  const score = candidate.evaluation?.overallScore ?? 0
                  const passes = score >= threshold

                  return (
                    <div
                      key={candidate.id}
                      className="flex items-center gap-4 px-4 py-3 transition-colors hover:bg-white/[0.02]"
                    >
                      <Link
                        href={`/jobs/${id}/candidates/${candidate.id}`}
                        className="flex min-w-0 flex-1 items-center gap-3"
                      >
                        <div className="flex size-9 items-center justify-center rounded-full bg-[#1E88FF]/10 text-xs font-medium text-[#1E88FF]">
                          {candidate.fullName.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-white">
                            {candidate.fullName}
                          </p>
                          <p className="truncate text-xs text-zinc-500">
                            {candidate.currentPosition || "—"}
                          </p>
                        </div>
                        <div className="ml-2 text-right">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${
                              passes
                                ? "bg-[#22D66E]/10 text-[#22D66E]"
                                : "bg-red-500/10 text-red-400"
                            }`}
                          >
                            {passes ? (
                              <CheckCircle2 className="size-3" />
                            ) : (
                              <XCircle className="size-3" />
                            )}
                            {score}%
                          </span>
                        </div>
                      </Link>

                      <select
                        value={candidate.status || "NEW"}
                        onChange={(e) => updateStatus(candidate.id, e.target.value as PipelineStatus)}
                        className={`shrink-0 rounded-md border px-2 py-1 text-xs outline-none cursor-pointer ${
                          STATUS_COLORS[candidate.status as PipelineStatus] || STATUS_COLORS.NEW
                        }`}
                      >
                        {(Object.entries(STATUS_LABELS) as [PipelineStatus, string][]).map(
                          ([key, label]) => (
                            <option key={key} value={key}>
                              {label}
                            </option>
                          )
                        )}
                      </select>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
