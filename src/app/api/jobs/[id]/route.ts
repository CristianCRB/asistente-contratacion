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

    const job = await prisma.job.findUnique({
      where: { id },
      include: {
        candidates: {
          include: {
            candidate: {
              include: {
                evaluations: {
                  where: { jobId: id },
                  orderBy: { createdAt: "desc" },
                  take: 1,
                },
              },
            },
          },
          orderBy: { createdAt: "desc" },
        },
      },
    })

    if (!job) {
      return Response.json({ error: "Job no encontrado" }, { status: 404 })
    }

    const candidates = job.candidates.map((cj) => {
      const ev = cj.candidate.evaluations[0]
      return {
        id: cj.candidate.id,
        fullName: cj.candidate.fullName,
        email: cj.candidate.email,
        phone: cj.candidate.phone,
        location: cj.candidate.location,
        linkedin: cj.candidate.linkedin,
        currentPosition: cj.candidate.currentPosition,
        yearsExperience: cj.candidate.yearsExperience,
        skills: JSON.parse(cj.candidate.skills),
        source: cj.candidate.source,
        status: cj.status,
        createdAt: cj.candidate.createdAt.toISOString(),
        evaluation: ev
          ? {
              id: ev.id,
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
            }
          : null,
      }
    })

    return Response.json({
      id: job.id,
      title: job.title,
      company: job.company,
      description: job.description,
      skillsRequired: JSON.parse(job.skillsRequired),
      status: job.status,
      createdAt: job.createdAt.toISOString(),
      updatedAt: job.updatedAt.toISOString(),
      candidateCount: candidates.length,
      candidates,
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error al obtener job"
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
    const { title, company, description, status } = body

    const job = await prisma.job.update({
      where: { id },
      data: {
        ...(title !== undefined && { title }),
        ...(company !== undefined && { company }),
        ...(description !== undefined && { description }),
        ...(status !== undefined && { status }),
      },
    })

    return Response.json({
      id: job.id,
      title: job.title,
      company: job.company,
      description: job.description,
      skillsRequired: JSON.parse(job.skillsRequired),
      status: job.status,
      createdAt: job.createdAt.toISOString(),
      updatedAt: job.updatedAt.toISOString(),
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error al actualizar job"
    return Response.json({ error: message }, { status: 500 })
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireSession()
  if (!session) return Response.json({ error: "No autorizado" }, { status: 401 })
  try {
    const { id } = await params

    await prisma.$transaction([
      prisma.note.deleteMany({ where: { jobId: id } }),
      prisma.evaluation.deleteMany({ where: { jobId: id } }),
      prisma.candidateJob.deleteMany({ where: { jobId: id } }),
      prisma.job.delete({ where: { id } }),
    ])

    return Response.json({ success: true })
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error al eliminar el puesto"
    return Response.json({ error: message }, { status: 500 })
  }
}
