import { NextRequest } from "next/server"
import { prisma } from "@/lib/prisma"
import { requireSession } from "@/lib/auth"

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireSession()
  if (!session) return Response.json({ error: "No autorizado" }, { status: 401 })
  try {
    const { id } = await params

    const candidate = await prisma.candidate.findUnique({
      where: { id },
      include: {
        evaluations: {
          orderBy: { createdAt: "desc" },
          include: { job: true },
        },
        candidateJobs: {
          orderBy: { updatedAt: "desc" },
          include: {
            job: true,
            notes: { orderBy: { createdAt: "desc" } },
          },
        },
      },
    })

    if (!candidate) {
      return Response.json({ error: "Candidato no encontrado" }, { status: 404 })
    }

    return Response.json({
      id: candidate.id,
      fullName: candidate.fullName,
      email: candidate.email,
      phone: candidate.phone,
      location: candidate.location,
      linkedin: candidate.linkedin,
      currentPosition: candidate.currentPosition,
      yearsExperience: candidate.yearsExperience,
      skills: JSON.parse(candidate.skills),
      source: candidate.source,
      createdAt: candidate.createdAt.toISOString(),
      evaluations: candidate.evaluations.map((ev) => ({
        id: ev.id,
        jobId: ev.jobId,
        jobTitle: ev.job.title,
        overallScore: ev.overallScore,
        dimensionScores: JSON.parse(ev.dimensionScores),
        strengths: JSON.parse(ev.strengths),
        weaknesses: JSON.parse(ev.weaknesses),
        hiringRecommendation: ev.hiringRecommendation,
        risks: JSON.parse(ev.risks),
        interviewQuestions: JSON.parse(ev.interviewQuestions),
        missingKeywords: JSON.parse(ev.missingKeywords),
        atsSummary: ev.atsSummary,
        createdAt: ev.createdAt.toISOString(),
      })),
      jobs: candidate.candidateJobs.map((cj) => ({
        jobId: cj.jobId,
        jobTitle: cj.job.title,
        status: cj.status,
        updatedAt: cj.updatedAt.toISOString(),
        notes: cj.notes.map((n) => ({
          id: n.id,
          content: n.content,
          createdAt: n.createdAt.toISOString(),
        })),
      })),
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error al obtener candidato"
    return Response.json({ error: message }, { status: 500 })
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireSession()
  if (!session) return Response.json({ error: "No autorizado" }, { status: 401 })
  try {
    const { id } = await params
    const body = await req.json()
    const { jobId, status } = body

    if (!jobId || !status) {
      return Response.json(
        { error: "Faltan campos requeridos: jobId, status" },
        { status: 400 }
      )
    }

    const cj = await prisma.candidateJob.update({
      where: {
        candidateId_jobId: {
          candidateId: id,
          jobId,
        },
      },
      data: { status },
    })

    return Response.json({
      candidateId: cj.candidateId,
      jobId: cj.jobId,
      status: cj.status,
      updatedAt: cj.updatedAt.toISOString(),
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error al actualizar estado"
    return Response.json({ error: message }, { status: 500 })
  }
}
