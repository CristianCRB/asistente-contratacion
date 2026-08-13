"use client"

import { useState, useRef, useCallback } from "react"
import { useParams, useRouter } from "next/navigation"
import { ArrowLeft, Upload, FileText, X, AlertCircle, CheckCircle2, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

interface FileItem {
  file: File
  name: string
  size: number
}

interface CandidateProgress {
  fileName: string
  stage: string
  score?: number
  name?: string
  done: boolean
  error?: string
}

export default function EvaluatePage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [files, setFiles] = useState<FileItem[]>([])
  const [evaluating, setEvaluating] = useState(false)
  const [progress, setProgress] = useState<CandidateProgress[]>([])
  const [currentCandidate, setCurrentCandidate] = useState(0)
  const [totalCandidates, setTotalCandidates] = useState(0)
  const [globalProgress, setGlobalProgress] = useState(0)
  const abortRef = useRef<AbortController | null>(null)

  const addFiles = useCallback((newFiles: FileList | File[]) => {
    const items = Array.from(newFiles)
      .filter((f) => f.type === "application/pdf" || f.name.endsWith(".pdf"))
      .filter((f) => f.size <= 10 * 1024 * 1024)
      .map((f) => ({ file: f, name: f.name, size: f.size }))

    setFiles((prev) => {
      const existing = new Set(prev.map((f) => f.name))
      const unique = items.filter((f) => !existing.has(f.name))
      return [...prev, ...unique]
    })
  }, [])

  const removeFile = useCallback((name: string) => {
    setFiles((prev) => prev.filter((f) => f.name !== name))
  }, [])

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      if (e.dataTransfer.files.length > 0) addFiles(e.dataTransfer.files)
    },
    [addFiles]
  )

  const handleEvaluate = async () => {
    if (files.length === 0) return

    setEvaluating(true)
    setProgress([])
    setCurrentCandidate(0)
    setTotalCandidates(files.length)
    setGlobalProgress(0)

    const controller = new AbortController()
    abortRef.current = controller

    try {
      const formData = new FormData()
      files.forEach((f) => formData.append("files", f.file))
      formData.append("jobId", id)

      const response = await fetch("/api/evaluate", {
        method: "POST",
        body: formData,
        signal: controller.signal,
      })

      if (!response.ok) throw new Error(`Error del servidor: ${response.status}`)

      const reader = response.body?.getReader()
      if (!reader) throw new Error("No se pudo leer la respuesta")

      const decoder = new TextDecoder()

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        const chunk = decoder.decode(value)
        const lines = chunk.split("\n")

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue
          const data = JSON.parse(line.slice(6))

          if (data.stage === "error") {
            throw new Error(data.error || "Error desconocido")
          }

          if (data.stage === "done") {
            setGlobalProgress(100)
            setTimeout(() => router.push(`/jobs/${id}`), 1500)
            return
          }

          if (data.currentCandidate) {
            setCurrentCandidate(data.currentCandidate)
          }
          if (data.totalCandidates) {
            setTotalCandidates(data.totalCandidates)
          }

          setGlobalProgress(data.progress || 0)

          if (data.candidateComplete && data.candidateName) {
            setProgress((prev) => [
              ...prev,
              {
                fileName: data.candidateName,
                stage: "Completado",
                score: data.overallScore,
                name: data.candidateName,
                done: true,
              },
            ])
          } else if (data.fileName) {
            setProgress((prev) => {
              const existing = prev.findIndex((p) => p.fileName === data.fileName)
              if (existing >= 0) {
                const updated = [...prev]
                updated[existing] = {
                  ...updated[existing],
                  stage: data.message || data.stage,
                  done: false,
                }
                return updated
              }
              return [
                ...prev,
                {
                  fileName: data.fileName,
                  stage: data.message || data.stage,
                  done: false,
                },
              ]
            })
          }
        }
      }
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        setProgress((prev) => [
          ...prev,
          {
            fileName: "Error",
            stage: (err as Error).message,
            done: true,
            error: (err as Error).message,
          },
        ])
      }
    } finally {
      setEvaluating(false)
    }
  }

  const cancel = () => {
    abortRef.current?.abort()
    setEvaluating(false)
  }

  return (
    <main className="flex-1 flex flex-col">
      <div className="mx-auto w-full max-w-3xl px-4 py-8">
        <button
          onClick={() => router.push(`/jobs/${id}`)}
          className="mb-6 flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-200 transition-colors"
        >
          <ArrowLeft className="size-3.5" />
          Volver al puesto
        </button>

        <div className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Evaluar Candidatos
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Sube uno o varios CVs en PDF para evaluarlos contra el puesto
          </p>
        </div>

        {!evaluating ? (
          <>
            <Card
              className="border-2 border-dashed border-white/10 bg-white/[0.02] transition-colors hover:border-[#1E88FF]/30"
              onDrop={handleDrop}
              onDragOver={(e) => e.preventDefault()}
            >
              <CardContent className="flex flex-col items-center py-10">
                <Upload className="mb-3 size-10 text-zinc-500" />
                <p className="text-sm font-medium text-zinc-300">
                  Arrastra los PDFs aquí
                </p>
                <p className="mb-4 text-xs text-zinc-600">o haz clic para seleccionar archivos</p>
                <label>
                  <input
                    type="file"
                    accept=".pdf"
                    multiple
                    onChange={(e) => e.target.files && addFiles(e.target.files)}
                    className="hidden"
                  />
                  <span className="cursor-pointer rounded-lg bg-white/10 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-white/15">
                    Seleccionar Archivos
                  </span>
                </label>
                <p className="mt-3 text-xs text-zinc-600">Máximo 10MB por archivo</p>
              </CardContent>
            </Card>

            {files.length > 0 && (
              <Card className="mt-4 border-white/5 bg-white/[0.03]">
                <CardHeader className="border-b border-white/5 px-4 py-3">
                  <CardTitle className="text-sm font-medium text-white">
                    Archivos seleccionados ({files.length})
                  </CardTitle>
                </CardHeader>
                <CardContent className="divide-y divide-white/5 p-0">
                  {files.map((f) => (
                    <div
                      key={f.name}
                      className="flex items-center justify-between px-4 py-2.5"
                    >
                      <div className="flex items-center gap-3">
                        <FileText className="size-4 text-[#1E88FF]" />
                        <div>
                          <p className="text-sm text-white">{f.name}</p>
                          <p className="text-xs text-zinc-500">
                            {(f.size / 1024).toFixed(0)} KB
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => removeFile(f.name)}
                        className="rounded p-1 text-zinc-500 hover:text-zinc-300 transition-colors"
                      >
                        <X className="size-4" />
                      </button>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            <div className="mt-6 flex justify-end gap-3">
              {files.length > 0 && (
                <Button variant="outline" onClick={() => setFiles([])} className="text-xs">
                  Limpiar
                </Button>
              )}
              <Button
                onClick={handleEvaluate}
                disabled={files.length === 0}
                className="bg-gradient-to-r from-[#1E88FF] to-[#22C1FF] border-none text-white text-xs"
              >
                <Upload className="mr-1.5 size-3.5" />
                Evaluar {files.length} candidato{files.length !== 1 ? "s" : ""}
              </Button>
            </div>
          </>
        ) : (
          <Card className="border-white/5 bg-white/[0.03]">
            <CardHeader className="border-b border-white/5 px-4 py-3">
              <CardTitle className="text-sm font-medium text-white">
                Evaluando candidatos...
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 p-4">
              <div>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="text-zinc-400">
                    Candidato {currentCandidate} de {totalCandidates}
                  </span>
                  <span className="text-zinc-400">{globalProgress}%</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-zinc-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#1E88FF] to-[#22C1FF] transition-all duration-300"
                    style={{ width: `${globalProgress}%` }}
                  />
                </div>
              </div>

              <div className="space-y-2">
                {files.map((f) => {
                  const p = progress.find((pr) => pr.fileName === f.name)
                  return (
                    <div
                      key={f.name}
                      className="flex items-center justify-between rounded-lg border border-white/5 px-3 py-2"
                    >
                      <div className="flex items-center gap-2">
                        {p?.done ? (
                          <CheckCircle2 className="size-4 text-[#22D66E]" />
                        ) : p?.error ? (
                          <AlertCircle className="size-4 text-red-400" />
                        ) : (
                          <Loader2 className="size-4 animate-spin text-[#1E88FF]" />
                        )}
                        <span className="text-xs text-zinc-300">{f.name}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {p?.score !== undefined && (
                          <Badge
                            variant={p.score >= 70 ? "default" : "destructive"}
                            className="text-xs"
                          >
                            {p.score}%
                          </Badge>
                        )}
                        <span className="text-xs text-zinc-500">
                          {p?.stage || "Esperando..."}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>

              <div className="flex justify-end">
                <Button variant="outline" onClick={cancel} className="text-xs">
                  Cancelar
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </main>
  )
}
