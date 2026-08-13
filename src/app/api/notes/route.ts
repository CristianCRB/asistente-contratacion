import { NextRequest } from "next/server"
import { prisma } from "@/lib/prisma"
import { requireSession } from "@/lib/auth"

export async function POST(req: NextRequest) {
  const session = await requireSession()
  if (!session) return Response.json({ error: "No autorizado" }, { status: 401 })
  try {
    const body = await req.json()
    const { candidateId, jobId, content } = body

    if (!candidateId || !jobId || !content) {
      return Response.json(
        { error: "Faltan campos requeridos: candidateId, jobId, content" },
        { status: 400 }
      )
    }

    const note = await prisma.note.create({
      data: {
        content,
        candidateId,
        jobId,
      },
    })

    return Response.json({
      id: note.id,
      content: note.content,
      createdAt: note.createdAt.toISOString(),
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error al crear nota"
    return Response.json({ error: message }, { status: 500 })
  }
}
