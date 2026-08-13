"use client"

import { useActionState } from "react"
import { Briefcase, LogIn, AlertCircle } from "lucide-react"
import { login, type AuthFormState } from "@/app/actions/auth"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export default function LoginPage() {
  const [state, formAction, pending] = useActionState<
    AuthFormState | undefined,
    FormData
  >(login, undefined)

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center justify-center gap-2 text-white">
          <Briefcase className="size-5 text-[#22C1FF]" />
          <span className="text-lg font-semibold">Asistente de Contratación</span>
        </div>

        <Card className="border-white/5 bg-white/[0.03]">
          <CardHeader>
            <CardTitle className="text-sm font-medium text-white">
              Iniciar sesión
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form action={formAction} className="space-y-4">
              <div>
                <label htmlFor="email" className="mb-1.5 block text-xs font-medium text-zinc-400">
                  Email
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  placeholder="tu@empresa.com"
                  className="w-full rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-white placeholder-zinc-600 outline-none focus:border-[#1E88FF]/50 focus:ring-1 focus:ring-[#1E88FF]/30"
                />
              </div>

              <div>
                <label htmlFor="password" className="mb-1.5 block text-xs font-medium text-zinc-400">
                  Contraseña
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-white placeholder-zinc-600 outline-none focus:border-[#1E88FF]/50 focus:ring-1 focus:ring-[#1E88FF]/30"
                />
              </div>

              {state?.error && (
                <div className="flex items-center gap-2 rounded-lg border border-red-500/20 bg-red-500/5 px-3 py-2">
                  <AlertCircle className="size-3.5 shrink-0 text-red-400" />
                  <p className="text-xs text-red-400">{state.error}</p>
                </div>
              )}

              <Button
                type="submit"
                disabled={pending}
                className="w-full bg-gradient-to-r from-[#1E88FF] to-[#22C1FF] border-none text-white"
              >
                <LogIn className="mr-1.5 size-3.5" />
                {pending ? "Ingresando..." : "Ingresar"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </main>
  )
}