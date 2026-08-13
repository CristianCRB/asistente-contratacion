import { NextRequest } from "next/server"
import { prisma } from "@/lib/prisma"
import { requireSession } from "@/lib/auth"

export async function GET() {
  const session = await requireSession()
  if (!session) return Response.json({ error: "No autorizado" }, { status: 401 })
  try {
    const jobs = await prisma.job.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        _count: { select: { candidates: true } },
        evaluations: { select: { overallScore: true } },
      },
    })

    const allScores = jobs.flatMap((j) => j.evaluations.map((e) => e.overallScore))

    const result = jobs.map((job) => {
      const scores = job.evaluations.map((e) => e.overallScore)
      const avgScore = scores.length > 0
        ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
        : null

      return {
        id: job.id,
        title: job.title,
        company: job.company,
        description: job.description,
        skillsRequired: JSON.parse(job.skillsRequired),
        status: job.status,
        createdAt: job.createdAt.toISOString(),
        updatedAt: job.updatedAt.toISOString(),
        candidateCount: job._count.candidates,
        avgScore,
      }
    })

    const globalAvgScore = allScores.length > 0
      ? Math.round(allScores.reduce((a, b) => a + b, 0) / allScores.length)
      : null

    return Response.json({ jobs: result, globalAvgScore })
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error al listar jobs"
    return Response.json({ error: message }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  const session = await requireSession()
  if (!session) return Response.json({ error: "No autorizado" }, { status: 401 })
  try {
    const body = await req.json()
    const { title, company, description } = body

    if (!title || !company || !description) {
      return Response.json(
        { error: "Faltan campos requeridos: title, company, description" },
        { status: 400 }
      )
    }

    const job = await prisma.job.create({
      data: {
        title,
        company,
        description,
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
      candidateCount: 0,
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error al crear job"
    return Response.json({ error: message }, { status: 500 })
  }
}
