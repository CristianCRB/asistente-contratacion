import { NextRequest } from "next/server"
import { prisma } from "@/lib/prisma"
import { extractTextFromPDF } from "@/lib/pdf-utils"
import { hiringEvaluationSkill } from "@/lib/skills/hiring-evaluation"
import { requireSession } from "@/lib/auth"
import type { ProcessingStage } from "@/lib/types"

export const runtime = "nodejs"
export const maxDuration = 300

function statusEvent(stage: ProcessingStage, progress: number, message: string, extra: Record<string, unknown> = {}) {
  return `data: ${JSON.stringify({ stage, progress, message, ...extra })}\n\n`
}

function errorEvent(error: string) {
  return `data: ${JSON.stringify({ stage: "error", progress: 0, error })}\n\n`
}

export async function POST(req: NextRequest) {
  const session = await requireSession()
  if (!session) {
    return new Response(errorEvent("No autorizado"), {
      status: 401,
      headers: { "Content-Type": "text/event-stream" },
    })
  }
  try {
    const formData = await req.formData()
    const files = formData.getAll("files") as File[]
    const jobId = formData.get("jobId") as string | null

    if (!files || files.length === 0 || !jobId) {
      return new Response(
        errorEvent("Faltan los archivos PDF o el ID del puesto"),
        {
          status: 400,
          headers: { "Content-Type": "text/event-stream" },
        }
      )
    }

    const job = await prisma.job.findUnique({ where: { id: jobId } })
    if (!job) {
      return new Response(errorEvent("Puesto de trabajo no encontrado"), {
        status: 404,
        headers: { "Content-Type": "text/event-stream" },
      })
    }

    const encoder = new TextEncoder()
    const total = files.length

    const stream = new ReadableStream({
      start: async (controller) => {
        try {
          for (let i = 0; i < total; i++) {
            const file = files[i]
            const baseProgress = Math.round((i / total) * 100)

            controller.enqueue(
              encoder.encode(
                statusEvent("extracting", baseProgress, `Procesando candidato ${i + 1} de ${total}...`, {
                  currentCandidate: i + 1,
                  totalCandidates: total,
                  fileName: file.name,
                })
              )
            )

            const arrayBuffer = await file.arrayBuffer()
            const buffer = Buffer.from(arrayBuffer)
            const rawText = await extractTextFromPDF(buffer)

            controller.enqueue(
              encoder.encode(
                statusEvent("extracting", baseProgress + 15, `Texto extraído: ${file.name}`)
              )
            )

            controller.enqueue(
              encoder.encode(
                statusEvent("evaluating", baseProgress + 30, `Analizando con IA: ${file.name}...`)
              )
            )

            const evaluation = await hiringEvaluationSkill(rawText, job.description)

            controller.enqueue(
              encoder.encode(
                statusEvent("evaluating", baseProgress + 70, `Evaluación completada: ${file.name}`)
              )
            )

            // Persist candidate and evaluation
            const candidate = await prisma.candidate.upsert({
              where: {
                id: file.name + jobId,
              },
              update: {},
              create: {
                id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
                fullName: evaluation.personal_info.full_name || file.name.replace(".pdf", ""),
                email: evaluation.personal_info.email || null,
                phone: evaluation.personal_info.phone || null,
                location: evaluation.personal_info.location || null,
                linkedin: evaluation.personal_info.linkedin || null,
                currentPosition: evaluation.personal_info.current_position || null,
                yearsExperience: evaluation.personal_info.years_of_experience || null,
                skills: JSON.stringify(evaluation.skills.matched),
                rawResumeText: rawText.slice(0, 5000),
                source: file.name,
              },
            })

            await prisma.evaluation.create({
              data: {
                candidateId: candidate.id,
                jobId,
                overallScore: evaluation.overall_score,
                dimensionScores: JSON.stringify(evaluation.dimension_scores),
                strengths: JSON.stringify(evaluation.strengths),
                weaknesses: JSON.stringify(evaluation.weaknesses),
                hiringRecommendation: evaluation.hiring_recommendation,
                risks: JSON.stringify(evaluation.risks),
                interviewQuestions: JSON.stringify(evaluation.interview_questions),
                missingKeywords: JSON.stringify(evaluation.ats_analysis.missing_keywords),
                atsSummary: evaluation.ats_analysis.summary,
                rawAiResponse: JSON.stringify(evaluation),
              },
            })

            await prisma.candidateJob.upsert({
              where: {
                candidateId_jobId: {
                  candidateId: candidate.id,
                  jobId,
                },
              },
              update: {},
              create: {
                candidateId: candidate.id,
                jobId,
              },
            })

            controller.enqueue(
              encoder.encode(
                statusEvent("evaluating", baseProgress + 90, `Guardado: ${evaluation.personal_info.full_name}`, {
                  candidateComplete: true,
                  candidateId: candidate.id,
                  candidateName: evaluation.personal_info.full_name,
                  overallScore: evaluation.overall_score,
                })
              )
            )
          }

          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({ stage: "done", progress: 100, message: "Todos los candidatos evaluados" })}\n\n`
            )
          )

          controller.close()
        } catch (err) {
          const message = err instanceof Error ? err.message : "Error desconocido"
          controller.enqueue(encoder.encode(errorEvent(message)))
          controller.close()
        }
      },
    })

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error desconocido"
    return new Response(errorEvent(message), {
      status: 500,
      headers: { "Content-Type": "text/event-stream" },
    })
  }
}
