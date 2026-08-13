"use client"

import { useEffect, useState, useCallback } from "react"
import Link from "next/link"
import { Briefcase, Plus, ArrowRight, Search, AlertCircle } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { JobStatusSelect } from "@/components/job-status-select"
import type { Job, JobStatus } from "@/lib/types"
import { JOB_STATUSES, JOB_STATUS_LABELS } from "@/lib/types"

export default function JobsPage() {
  const [jobs, setJobs] = useState<Job[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<JobStatus | "ALL">("ALL")

  const fetchJobs = useCallback(() => {
    fetch("/api/jobs")
      .then((r) => r.json())
      .then((data) => {
        if (data.error) throw new Error(data.error)
        setJobs(data.jobs || [])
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

  const filtered = jobs.filter(
    (j) =>
      (statusFilter === "ALL" || j.status === statusFilter) &&
      (j.title.toLowerCase().includes(search.toLowerCase()) ||
        j.company.toLowerCase().includes(search.toLowerCase()))
  )

  return (
    <main className="flex-1 flex flex-col">
      <div className="mx-auto w-full max-w-5xl px-4 py-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              Puestos de Trabajo
            </h1>
            <p className="mt-1 text-sm text-zinc-400">
              Gestiona tus procesos de contratación
            </p>
          </div>
          <Link href="/jobs/new">
            <Button className="bg-gradient-to-r from-[#1E88FF] to-[#22C1FF] border-none text-white">
              <Plus className="mr-1.5 size-4" />
              Nuevo Puesto
            </Button>
          </Link>
        </div>

        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            placeholder="Buscar por título o empresa..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-white/10 bg-white/[0.03] py-2.5 pl-10 pr-4 text-sm text-white placeholder-zinc-500 outline-none focus:border-[#1E88FF]/50 focus:ring-1 focus:ring-[#1E88FF]/30"
          />
        </div>

        <div className="mb-6 flex flex-wrap items-center gap-1.5">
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
        ) : filtered.length === 0 ? (
          <Card className="border-white/5 bg-white/[0.03]">
            <CardContent className="flex flex-col items-center py-12">
              <Briefcase className="mb-3 size-10 text-zinc-600" />
              <p className="text-sm text-zinc-400">
                {search || statusFilter !== "ALL" ? "No se encontraron puestos" : "No hay puestos aún"}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {filtered.map((job) => (
              <Card key={job.id} className="border-white/5 bg-white/[0.03] transition-colors hover:bg-white/[0.06] cursor-pointer">
                <CardContent className="flex items-center gap-4 py-4">
                  <Link
                    href={`/jobs/${job.id}`}
                    className="flex min-w-0 flex-1 items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-4">
                      <div className="flex size-10 items-center justify-center rounded-lg bg-[#1E88FF]/10">
                        <Briefcase className="size-5 text-[#1E88FF]" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-white">{job.title}</p>
                        <p className="text-xs text-zinc-500">{job.company}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <p className="text-sm font-semibold text-white">
                          {job.candidateCount ?? 0}
                        </p>
                        <p className="text-xs text-zinc-500">candidatos</p>
                      </div>
                      <ArrowRight className="size-4 text-zinc-600" />
                    </div>
                  </Link>
                  <JobStatusSelect
                    jobId={job.id}
                    status={job.status}
                    onChanged={fetchJobs}
                  />
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </main>
  )
}
