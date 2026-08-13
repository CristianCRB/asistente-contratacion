"use client"

import { useEffect, useState, useCallback } from "react"
import { useParams, useRouter } from "next/navigation"
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  MessageSquare,
  Send,
  Star,
  Target,
  Users,
  AlertCircle,
  FileText,
  Briefcase,
  GraduationCap,
  HelpCircle,
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ScoreRing } from "@/components/score-ring"
import type { PipelineStatus, EvaluationResult } from "@/lib/types"

interface CandidateDetail {
  id: string
  fullName: string
  email: string | null
  phone: string | null
  location: string | null
  linkedin: string | null
  currentPosition: string | null
  yearsExperience: number | null
  skills: string[]
  source: string | null
  createdAt: string
  evaluations: (EvaluationResult & { jobTitle: string; jobId: string })[]
  jobs: {
    jobId: string
    jobTitle: string
    status: string
    notes: { id: string; content: string; createdAt: string }[]
  }[]
}

const STATUS_ACTIONS: { status: PipelineStatus; label: string; color: string }[] = [
  { status: "REVIEWED", label: "Revisado", color: "bg-purple-500/10 text-purple-400 border-purple-500/20" },
  { status: "SHORTLISTED", label: "Preseleccionar", color: "bg-amber-500/10 text-amber-400 border-amber-500/20" },
  { status: "INTERVIEW", label: "Entrevista", color: "bg-indigo-500/10 text-indigo-400 border-indigo-500/20" },
  { status: "OFFER", label: "Oferta", color: "bg-green-500/10 text-green-400 border-green-500/20" },
  { status: "HIRED", label: "Contratar", color: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" },
  { status: "REJECTED", label: "Rechazar", color: "bg-red-500/10 text-red-400 border-red-500/20" },
]

function RadarChart({ scores }: { scores: { label: string; value: number }[] }) {
  const size = 200
  const cx = size / 2
  const cy = size / 2
  const radius = 80

  const angleStep = (2 * Math.PI) / scores.length

  const getPoint = (index: number, value: number) => {
    const angle = angleStep * index - Math.PI / 2
    const r = (value / 100) * radius
    return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) }
  }

  const gridLevels = [0.2, 0.4, 0.6, 0.8, 1.0]

  return (
    <svg width={size} height={size} className="mx-auto">
      {gridLevels.map((level) => {
        const points = scores
          .map((_, i) => {
            const p = getPoint(i, level * 100)
            return `${p.x},${p.y}`
          })
          .join(" ")
        return (
          <polygon
            key={level}
            points={points}
            fill="none"
            stroke="rgb(255 255 255 / 0.05)"
            strokeWidth={1}
          />
        )
      })}

      {scores.map((_, i) => {
        const p = getPoint(i, 100)
        return (
          <line
            key={i}
            x1={cx}
            y1={cy}
            x2={p.x}
            y2={p.y}
            stroke="rgb(255 255 255 / 0.05)"
            strokeWidth={1}
          />
        )
      })}

      <polygon
        points={scores
          .map((s, i) => {
            const p = getPoint(i, s.value)
            return `${p.x},${p.y}`
          })
          .join(" ")}
        fill="rgba(30, 136, 255, 0.15)"
        stroke="#1E88FF"
        strokeWidth={2}
      />

      {scores.map((s, i) => {
        const p = getPoint(i, s.value)
        return <circle key={i} cx={p.x} cy={p.y} r={3} fill="#1E88FF" />
      })}

      {scores.map((s, i) => {
        const p = getPoint(i, 110)
        return (
          <text
            key={i}
            x={p.x}
            y={p.y}
            textAnchor="middle"
            dominantBaseline="middle"
            className="fill-zinc-400"
            fontSize={10}
          >
            {s.label}
          </text>
        )
      })}
    </svg>
  )
}

export default function CandidateDetailPage() {
  const { id, candidateId } = useParams<{ id: string; candidateId: string }>()
  const router = useRouter()
  const [candidate, setCandidate] = useState<CandidateDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [note, setNote] = useState("")
  const [savingNote, setSavingNote] = useState(false)
  const [activeJob, setActiveJob] = useState<string | null>(null)

  const fetchCandidate = useCallback(() => {
    fetch(`/api/candidates/${candidateId}`)
      .then((r) => r.json())
      .then((data) => {
        if (!data.error) {
          setCandidate(data)
          if (data.jobs.length > 0) setActiveJob(data.jobs[0].jobId)
        }
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [candidateId])

  useEffect(() => {
    fetchCandidate()
  }, [fetchCandidate])

  const updateStatus = async (status: PipelineStatus) => {
    if (!activeJob) return
    try {
      await fetch(`/api/candidates/${candidateId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId: activeJob, status }),
      })
      fetchCandidate()
    } catch {}
  }

  const addNote = async () => {
    if (!note.trim() || !activeJob) return
    setSavingNote(true)
    try {
      await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ candidateId, jobId: activeJob, content: note.trim() }),
      })
      setNote("")
      fetchCandidate()
    } catch {}
    setSavingNote(false)
  }

  if (loading) {
    return (
      <main className="flex-1 flex items-center justify-center">
        <div className="size-6 animate-spin rounded-full border-2 border-[#1E88FF] border-t-transparent" />
      </main>
    )
  }

  if (!candidate) {
    return (
      <main className="flex-1 flex flex-col items-center justify-center">
        <AlertCircle className="mb-3 size-10 text-zinc-600" />
        <p className="text-sm text-zinc-400">Candidato no encontrado</p>
        <Button variant="outline" onClick={() => router.back()} className="mt-4 text-xs">
          Volver
        </Button>
      </main>
    )
  }

  const evaluation = candidate.evaluations[0]
  const currentJob = candidate.jobs.find((j) => j.jobId === activeJob)
  const currentNotes = currentJob?.notes || []

  return (
    <main className="flex-1 flex flex-col">
      <div className="mx-auto w-full max-w-5xl px-4 py-8">
        <button
          onClick={() => router.push(`/jobs/${id}`)}
          className="mb-6 flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-200 transition-colors"
        >
          <ArrowLeft className="size-3.5" />
          Volver a candidatos
        </button>

        {/* Header */}
        <div className="mb-6 flex items-start justify-between">
          <div className="flex items-center gap-4">
            <div className="flex size-14 items-center justify-center rounded-full bg-[#1E88FF]/10 text-xl font-bold text-[#1E88FF]">
              {candidate.fullName.charAt(0)}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">{candidate.fullName}</h1>
              <p className="text-sm text-zinc-400">
                {candidate.currentPosition || "Sin puesto actual"}
                {candidate.location ? ` · ${candidate.location}` : ""}
              </p>
              <div className="mt-1 flex items-center gap-3 text-xs text-zinc-500">
                {candidate.email && <span>{candidate.email}</span>}
                {candidate.phone && <span>{candidate.phone}</span>}
                {candidate.yearsExperience && (
                  <span>{candidate.yearsExperience} años de exp.</span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Pipeline Actions */}
        <Card className="mb-6 border-white/5 bg-white/[0.03]">
          <CardContent className="py-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-zinc-400 mr-1">Pipeline:</span>
              {STATUS_ACTIONS.map((action) => (
                <button
                  key={action.status}
                  onClick={() => updateStatus(action.status)}
                  className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                    currentJob?.status === action.status
                      ? action.color + " ring-1 ring-white/10"
                      : "border-white/5 text-zinc-500 hover:text-zinc-300 hover:border-white/10"
                  }`}
                >
                  {action.label}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {evaluation ? (
          <>
            {/* Score Overview */}
            <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <Card className="border-white/5 bg-white/[0.03] lg:col-span-1">
                <CardContent className="flex flex-col items-center py-4">
                  <ScoreRing score={evaluation.overallScore} size={100} />
                  <span className="mt-1 text-xs font-medium text-zinc-500">General</span>
                </CardContent>
              </Card>

              {[
                { key: "skills", label: "Skills", icon: Star, value: evaluation.dimensionScores.skills },
                { key: "experience", label: "Experiencia", icon: Briefcase, value: evaluation.dimensionScores.experience },
                { key: "education", label: "Educación", icon: GraduationCap, value: evaluation.dimensionScores.education },
                { key: "culture_fit", label: "Cultura", icon: Users, value: evaluation.dimensionScores.culture_fit },
              ].map((dim) => (
                <Card key={dim.key} className="border-white/5 bg-white/[0.03]">
                  <CardContent className="flex flex-col items-center py-4">
                    <dim.icon className={`mb-2 size-5 ${
                      dim.value >= 80 ? "text-[#22D66E]" : dim.value >= 60 ? "text-[#1E88FF]" : "text-red-400"
                    }`} />
                    <span className="text-lg font-bold text-white">{dim.value}%</span>
                    <span className="text-xs text-zinc-500">{dim.label}</span>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Radar + Recommendation */}
            <div className="mb-6 grid gap-4 sm:grid-cols-3">
              <Card className="border-white/5 bg-white/[0.03]">
                <CardHeader>
                  <CardTitle className="text-sm font-medium text-white">Radar</CardTitle>
                </CardHeader>
                <CardContent>
                  <RadarChart
                    scores={[
                      { label: "Skills", value: evaluation.dimensionScores.skills },
                      { label: "Exp.", value: evaluation.dimensionScores.experience },
                      { label: "Edu.", value: evaluation.dimensionScores.education },
                      { label: "Cultura", value: evaluation.dimensionScores.culture_fit },
                    ]}
                  />
                </CardContent>
              </Card>

              <Card className="border-white/5 bg-white/[0.03] sm:col-span-2">
                <CardHeader>
                  <CardTitle className="text-sm font-medium text-white">Recomendación</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className={`rounded-lg border p-3 ${
                    evaluation.hiringRecommendation === "SI"
                      ? "border-[#22D66E]/20 bg-[#22D66E]/5"
                      : evaluation.hiringRecommendation === "NO"
                      ? "border-red-500/20 bg-red-500/5"
                      : "border-amber-500/20 bg-amber-500/5"
                  }`}>
                    <div className="flex items-center gap-2">
                      {evaluation.hiringRecommendation === "SI" ? (
                        <CheckCircle2 className="size-5 text-[#22D66E]" />
                      ) : evaluation.hiringRecommendation === "NO" ? (
                        <XCircle className="size-5 text-red-400" />
                      ) : (
                        <AlertTriangle className="size-5 text-amber-400" />
                      )}
                      <span className={`text-sm font-semibold ${
                        evaluation.hiringRecommendation === "SI"
                          ? "text-[#22D66E]"
                          : evaluation.hiringRecommendation === "NO"
                          ? "text-red-400"
                          : "text-amber-400"
                      }`}>
                        {evaluation.hiringRecommendation === "SI"
                          ? "Recomendado para contratar"
                          : evaluation.hiringRecommendation === "NO"
                          ? "No recomendado"
                          : "Recomendación condicional"}
                      </span>
                    </div>
                    {evaluation.atsSummary && (
                      <p className="mt-2 text-xs text-zinc-400">{evaluation.atsSummary}</p>
                    )}
                  </div>

                  <div className="grid gap-2 sm:grid-cols-2">
                    <div>
                      <h4 className="mb-1.5 text-xs font-medium text-[#22D66E] flex items-center gap-1">
                        <Star className="size-3" /> Fortalezas
                      </h4>
                      <ul className="space-y-1">
                        {evaluation.strengths.map((s, i) => (
                          <li key={i} className="flex items-start gap-1.5 text-xs text-zinc-300">
                            <CheckCircle2 className="mt-0.5 size-3 shrink-0 text-[#22D66E]" />
                            {s}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h4 className="mb-1.5 text-xs font-medium text-red-400 flex items-center gap-1">
                        <AlertTriangle className="size-3" /> Debilidades
                      </h4>
                      <ul className="space-y-1">
                        {evaluation.weaknesses.map((w, i) => (
                          <li key={i} className="flex items-start gap-1.5 text-xs text-zinc-300">
                            <XCircle className="mt-0.5 size-3 shrink-0 text-red-400" />
                            {w}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Skills + Risks + Interview Questions */}
            <div className="mb-6 grid gap-4 sm:grid-cols-3">
              <Card className="border-white/5 bg-white/[0.03] overflow-hidden">
                <CardHeader>
                  <CardTitle className="text-sm font-medium text-white flex items-center gap-1.5">
                    <Target className="size-3.5 text-[#1E88FF]" /> Skills Match
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 min-w-0">
                  <div>
                    <p className="mb-1.5 text-xs font-medium text-zinc-500">Coinciden</p>
                    <div className="flex flex-wrap gap-1.5">
                      {candidate.skills.length > 0 ? (
                        candidate.skills.slice(0, 8).map((skill, i) => (
                          <Badge key={i} variant="default" className="max-w-full truncate text-xs bg-[#22D66E]/10 text-[#22D66E] border-[#22D66E]/20 shrink-0">
                            {skill}
                          </Badge>
                        ))
                      ) : (
                        <span className="text-xs text-zinc-600">Sin datos</span>
                      )}
                    </div>
                  </div>
                  {evaluation.missingKeywords.length > 0 && (
                    <div>
                      <p className="mb-1.5 text-xs font-medium text-zinc-500">Faltantes críticas</p>
                      <div className="flex flex-wrap gap-1.5">
                        {evaluation.missingKeywords.slice(0, 8).map((kw, i) => (
                          <Badge key={i} variant="destructive" className="max-w-full truncate text-xs shrink-0">
                            {kw}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card className="border-white/5 bg-white/[0.03]">
                <CardHeader>
                  <CardTitle className="text-sm font-medium text-white flex items-center gap-1.5">
                    <AlertCircle className="size-3.5 text-red-400" /> Riesgos
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {evaluation.risks.length > 0 ? (
                    <ul className="space-y-1.5">
                      {evaluation.risks.map((r, i) => (
                        <li key={i} className="flex items-start gap-1.5 text-xs text-zinc-300">
                          <AlertTriangle className="mt-0.5 size-3 shrink-0 text-red-400" />
                          {r}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-zinc-600">Sin riesgos detectados</p>
                  )}
                </CardContent>
              </Card>

              <Card className="border-white/5 bg-white/[0.03]">
                <CardHeader>
                  <CardTitle className="text-sm font-medium text-white flex items-center gap-1.5">
                    <HelpCircle className="size-3.5 text-indigo-400" /> Preguntas para Entrevista
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {evaluation.interviewQuestions.length > 0 ? (
                    <ul className="space-y-1.5">
                      {evaluation.interviewQuestions.map((q, i) => (
                        <li key={i} className="flex items-start gap-1.5 text-xs text-zinc-300">
                          <MessageSquare className="mt-0.5 size-3 shrink-0 text-indigo-400" />
                          {q}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-zinc-600">Sin preguntas sugeridas</p>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* ATS Analysis */}
            <Card className="mb-6 border-white/5 bg-white/[0.03]">
              <CardHeader>
                <CardTitle className="text-sm font-medium text-white flex items-center gap-1.5">
                  <FileText className="size-3.5 text-[#22C1FF]" /> Análisis ATS
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="mb-3 flex items-center gap-2">
                  <span className="text-xs text-zinc-500">Compatibilidad ATS:</span>
                  <span className={`text-sm font-bold ${
                    evaluation.overallScore >= 80
                      ? "text-[#22D66E]"
                      : evaluation.overallScore >= 60
                      ? "text-[#1E88FF]"
                      : "text-red-400"
                  }`}>
                    {evaluation.overallScore}%
                  </span>
                </div>
                {evaluation.atsSummary && (
                  <p className="text-xs text-zinc-400">{evaluation.atsSummary}</p>
                )}
              </CardContent>
            </Card>
          </>
        ) : (
          <Card className="border-white/5 bg-white/[0.03]">
            <CardContent className="py-8 text-center">
              <p className="text-sm text-zinc-400">Este candidato aún no tiene evaluación</p>
            </CardContent>
          </Card>
        )}

        {/* Notes */}
        <Card className="border-white/5 bg-white/[0.03]">
          <CardHeader>
            <CardTitle className="text-sm font-medium text-white flex items-center gap-1.5">
              <MessageSquare className="size-3.5 text-purple-400" /> Notas del Reclutador
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="mb-3 flex gap-2">
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Agregar nota..."
                className="flex-1 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-white placeholder-zinc-600 outline-none focus:border-[#1E88FF]/50 focus:ring-1 focus:ring-[#1E88FF]/30"
                onKeyDown={(e) => e.key === "Enter" && addNote()}
              />
              <Button
                onClick={addNote}
                disabled={!note.trim() || savingNote}
                size="sm"
                className="bg-gradient-to-r from-[#1E88FF] to-[#22C1FF] border-none text-white"
              >
                <Send className="size-3.5" />
              </Button>
            </div>

            {currentNotes.length > 0 ? (
              <div className="space-y-2">
                {currentNotes.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-lg border border-white/5 bg-white/[0.02] px-3 py-2"
                  >
                    <p className="text-sm text-zinc-300">{n.content}</p>
                    <p className="mt-1 text-xs text-zinc-600">
                      {new Date(n.createdAt).toLocaleString("es")}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-zinc-600">Sin notas aún</p>
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
