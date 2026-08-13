"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowLeft, Save } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export default function NewJobPage() {
  const router = useRouter()
  const [title, setTitle] = useState("")
  const [company, setCompany] = useState("")
  const [description, setDescription] = useState("")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim() || !company.trim() || !description.trim()) return

    setSaving(true)
    setError(null)

    try {
      const res = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: title.trim(), company: company.trim(), description: description.trim() }),
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || "Error al crear el puesto")
      }

      const job = await res.json()
      router.push(`/jobs/${job.id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error desconocido")
    } finally {
      setSaving(false)
    }
  }

  const isValid = title.trim() && company.trim() && description.trim()

  return (
    <main className="flex-1 flex flex-col">
      <div className="mx-auto w-full max-w-3xl px-4 py-8">
        <button
          onClick={() => router.back()}
          className="mb-6 flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-200 transition-colors"
        >
          <ArrowLeft className="size-3.5" />
          Volver
        </button>

        <div className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Nuevo Puesto de Trabajo
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Ingresa los detalles del puesto para empezar a evaluar candidatos
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <Card className="border-white/5 bg-white/[0.03]">
            <CardHeader>
              <CardTitle className="text-sm font-medium text-white">
                Información del Puesto
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                  Título del Puesto *
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ej: Desarrollador Full Stack Senior"
                  className="w-full rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-white placeholder-zinc-600 outline-none focus:border-[#1E88FF]/50 focus:ring-1 focus:ring-[#1E88FF]/30"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                  Empresa *
                </label>
                <input
                  type="text"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="Ej: TechCorp S.A.S"
                  className="w-full rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-white placeholder-zinc-600 outline-none focus:border-[#1E88FF]/50 focus:ring-1 focus:ring-[#1E88FF]/30"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                  Descripción del Puesto *
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe el puesto, responsabilidades, requisitos, habilidades necesarias..."
                  rows={12}
                  className="w-full resize-y rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-white placeholder-zinc-600 outline-none focus:border-[#1E88FF]/50 focus:ring-1 focus:ring-[#1E88FF]/30"
                />
                <p className="mt-1 text-xs text-zinc-600">
                  {description.length} caracteres
                </p>
              </div>

              {error && (
                <div className="rounded-lg border border-red-500/20 bg-red-500/5 px-3 py-2">
                  <p className="text-xs text-red-400">{error}</p>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => router.back()}
                  className="text-xs"
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={!isValid || saving}
                  className="bg-gradient-to-r from-[#1E88FF] to-[#22C1FF] border-none text-white text-xs"
                >
                  <Save className="mr-1.5 size-3.5" />
                  {saving ? "Guardando..." : "Crear Puesto"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </form>
      </div>
    </main>
  )
}
