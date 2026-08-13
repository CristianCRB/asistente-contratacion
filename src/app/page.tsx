"use client"

import { useEffect, useState, useCallback } from "react"
import Link from "next/link"
import { Briefcase, Users, TrendingUp, Clock, ArrowRight, AlertCircle, Trash2 } from "lucide-react"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { JobStatusSelect } from "@/components/job-status-select"
import type { Job, JobStatus } from "@/lib/types"
import { JOB_STATUSES, JOB_STATUS_LABELS } from "@/lib/types"

export default function Dashboard() {
  const [jobs, setJobs] = useState<Job[]>([])
  const [globalAvgScore, setGlobalAvgScore] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Job | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState<JobStatus | "ALL">("ALL")

  const fetchJobs = useCallback(() => {
    fetch("/api/jobs")
      .then((r) => r.json())
      .then((data) => {
        if (data.error) throw new Error(data.error)
        setJobs(data.jobs || [])
        setGlobalAvgScore(data.globalAvgScore)
        setLoading(false)
      })
      .catch((err) => {
        setError(err.message)
        setLoading(false)
      })
  }, [])

  useEffect(() => {
    fetchJobs()
  }, [fetchJobs])

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    setDeleteError(null)
    try {
      const res = await fetch(`/api/jobs/${deleteTarget.id}`, { method: "DELETE" })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || "Error al eliminar")
      }
      setJobs((prev) => prev.filter((j) => j.id !== deleteTarget.id))
      setDeleteTarget(null)
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : "Error desconocido")
    } finally {
      setDeleting(false)
    }
  }

  const totalCandidates = jobs.reduce((sum, j) => sum + (j.candidateCount || 0), 0)
  const activeJobs = jobs.filter((j) => j.status === "ACTIVE").length

  const visibleJobs =
    statusFilter === "ALL" ? jobs : jobs.filter((j) => j.status === statusFilter)

  return (
    <main className="flex-1 flex flex-col">
      <div className="mx-auto w-full max-w-5xl px-4 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Resumen de tus procesos de contratación activos
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="border-white/5 bg-white/[0.03]">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-medium text-zinc-400">
                Puestos Activos
              </CardTitle>
              <Briefcase className="size-4 text-[#22C1FF]" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">{activeJobs}</div>
              <p className="text-xs text-zinc-500">Total: {jobs.length}</p>
            </CardContent>
          </Card>

          <Card className="border-white/5 bg-white/[0.03]">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-medium text-zinc-400">
                Candidatos Evaluados
              </CardTitle>
              <Users className="size-4 text-[#1E88FF]" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">{totalCandidates}</div>
            </CardContent>
          </Card>

          <Card className="border-white/5 bg-white/[0.03]">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-medium text-zinc-400">
                Score Promedio
              </CardTitle>
              <TrendingUp className="size-4 text-[#22D66E]" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">
                {globalAvgScore !== null ? globalAvgScore.toFixed(1) : "—"}
              </div>
            </CardContent>
          </Card>

          <Card className="border-white/5 bg-white/[0.03]">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-medium text-zinc-400">
                Última Actividad
              </CardTitle>
              <Clock className="size-4 text-zinc-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">
                {jobs.length > 0
                  ? new Date(jobs[0].createdAt).toLocaleDateString("es")
                  : "—"}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="mt-8">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white">Puestos de Trabajo</h2>
            <Link href="/jobs/new">
              <Button
                size="sm"
                className="bg-gradient-to-r from-[#1E88FF] to-[#22C1FF] border-none text-white text-xs"
              >
                + Nuevo Puesto
              </Button>
            </Link>
          </div>

          <div className="mb-4 flex flex-wrap items-center gap-1.5">
            {([
              { value: "ALL", label: "Todos" },
              ...JOB_STATUSES.map((s) => ({ value: s, label: JOB_STATUS_LABELS[s] })),
            ] as { value: JobStatus | "ALL"; label: string }[]).map((opt) => (
              <button
                key={opt.value}
                onClick={() => setStatusFilter(opt.value)}
                className={`rounded-full border px-3 py-1 text-xs transition-colors ${
                  statusFilter === opt.value
                    ? "border-[#1E88FF]/50 bg-[#1E88FF]/10 text-[#22C1FF]"
                    : "border-white/10 bg-white/[0.03] text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="size-6 animate-spin rounded-full border-2 border-[#1E88FF] border-t-transparent" />
            </div>
          ) : error ? (
            <Card className="border-red-500/20 bg-red-500/5">
              <CardContent className="flex items-center gap-3 py-4">
                <AlertCircle className="size-5 text-red-400" />
                <p className="text-sm text-red-400">Error: {error}</p>
              </CardContent>
            </Card>
          ) : jobs.length === 0 ? (
            <Card className="border-white/5 bg-white/[0.03]">
              <CardContent className="flex flex-col items-center py-12">
                <Briefcase className="mb-3 size-10 text-zinc-600" />
                <p className="mb-1 text-sm font-medium text-zinc-300">
                  No hay puestos de trabajo aún
                </p>
                <p className="mb-4 text-xs text-zinc-500">
                  Crea tu primer puesto para empezar a evaluar candidatos
                </p>
                <Link href="/jobs/new">
                  <Button className="bg-gradient-to-r from-[#1E88FF] to-[#22C1FF] border-none text-white">
                    + Crear Primer Puesto
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ) : visibleJobs.length === 0 ? (
            <Card className="border-white/5 bg-white/[0.03]">
              <CardContent className="flex flex-col items-center py-12">
                <Briefcase className="mb-3 size-10 text-zinc-600" />
                <p className="text-sm text-zinc-400">
                  No hay puestos con ese estado
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {visibleJobs.map((job) => (
                <Card
                  key={job.id}
                  className="group border-white/5 bg-white/[0.03] transition-colors hover:bg-white/[0.06]"
                >
                  <CardContent className="flex items-center justify-between py-4">
                    <Link href={`/jobs/${job.id}`} className="flex flex-1 items-center gap-4 min-w-0">
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#1E88FF]/10">
                        <Briefcase className="size-5 text-[#1E88FF]" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-white">{job.title}</p>
                        <p className="truncate text-xs text-zinc-500">{job.company}</p>
                      </div>
                    </Link>
                    <div className="flex shrink-0 items-center gap-4">
                      <div className="text-right">
                        <p className="text-sm font-semibold text-white">
                          {job.candidateCount ?? 0}
                        </p>
                        <p className="text-xs text-zinc-500">candidatos</p>
                      </div>
                      <JobStatusSelect
                        jobId={job.id}
                        status={job.status}
                        onChanged={fetchJobs}
                      />
                      <button
                        onClick={(e) => {
                          e.preventDefault()
                          setDeleteTarget(job)
                        }}
                        className="rounded-lg p-2 text-zinc-600 opacity-0 transition-all hover:bg-red-500/10 hover:text-red-400 group-hover:opacity-100"
                        title="Eliminar puesto"
                      >
                        <Trash2 className="size-4" />
                      </button>
                      <ArrowRight className="size-4 text-zinc-600" />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Eliminar puesto"
        message={
          deleteTarget
            ? `¿Estás seguro de eliminar "${deleteTarget.title}" de ${deleteTarget.company}? También se eliminarán todos los candidatos y evaluaciones asociados. Esta acción no se puede deshacer.`
            : ""
        }
        confirmLabel="Eliminar"
        cancelLabel="Cancelar"
        variant="danger"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => {
          setDeleteTarget(null)
          setDeleteError(null)
        }}
        error={deleteError}
      />
    </main>
  )
}
