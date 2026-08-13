"use client"

import { useActionState } from "react"
import { UserPlus, AlertCircle, CheckCircle2, KeyRound } from "lucide-react"
import { registerUser, type AuthFormState } from "@/app/actions/auth"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export function UserForm() {
  const [state, formAction, pending] = useActionState<
    AuthFormState | undefined,
    FormData
  >(registerUser, undefined)

  return (
    <Card className="border-white/5 bg-white/[0.03]">
      <CardHeader className="border-b border-white/5 px-4 py-3">
        <CardTitle className="text-sm font-medium text-white flex items-center gap-2">
          <UserPlus className="size-4 text-[#1E88FF]" />
          Crear cuenta de acceso
        </CardTitle>
      </CardHeader>
      <CardContent className="p-4">
        <form action={formAction} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="name" className="mb-1.5 block text-xs font-medium text-zinc-400">
                Nombre
              </label>
              <input
                id="name"
                name="name"
                placeholder="Ej: María Pérez"
                className="w-full rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-white placeholder-zinc-600 outline-none focus:border-[#1E88FF]/50 focus:ring-1 focus:ring-[#1E88FF]/30"
              />
            </div>
            <div>
              <label htmlFor="email" className="mb-1.5 block text-xs font-medium text-zinc-400">
                Email *
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                placeholder="persona@empresa.com"
                className="w-full rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-white placeholder-zinc-600 outline-none focus:border-[#1E88FF]/50 focus:ring-1 focus:ring-[#1E88FF]/30"
              />
            </div>
          </div>

          <div>
            <label htmlFor="password" className="mb-1.5 block text-xs font-medium text-zinc-400">
              Contraseña *
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              minLength={8}
              placeholder="Mínimo 8 caracteres, con letras y números"
              className="w-full rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-white placeholder-zinc-600 outline-none focus:border-[#1E88FF]/50 focus:ring-1 focus:ring-[#1E88FF]/30"
            />
            <p className="mt-1.5 flex items-center gap-1 text-xs text-zinc-500">
              <KeyRound className="size-3" />
              La contraseña debe tener al menos 8 caracteres, una letra y un número
            </p>
          </div>

          {state?.error && (
            <div className="flex items-center gap-2 rounded-lg border border-red-500/20 bg-red-500/5 px-3 py-2">
              <AlertCircle className="size-3.5 shrink-0 text-red-400" />
              <p className="text-xs text-red-400">{state.error}</p>
            </div>
          )}

          {state?.success && (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-3 py-2">
              <CheckCircle2 className="size-3.5 shrink-0 text-emerald-400" />
              <p className="text-xs text-emerald-400">
                Usuario creado. Comparte el email y la contraseña con la persona.
              </p>
            </div>
          )}

          <Button
            type="submit"
            disabled={pending}
            className="bg-gradient-to-r from-[#1E88FF] to-[#22C1FF] border-none text-white text-xs"
          >
            <UserPlus className="mr-1.5 size-3.5" />
            {pending ? "Creando..." : "Crear usuario"}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}