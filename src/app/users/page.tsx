import { redirect } from "next/navigation"
import { Users, Trash2, ShieldCheck, Mail } from "lucide-react"
import { getSession } from "@/lib/auth-session"
import { prisma } from "@/lib/prisma"
import { deleteUser } from "@/app/actions/auth"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { UserForm } from "./user-form"

export const dynamic = "force-dynamic"

export default async function UsersPage() {
  const session = await getSession()
  if (!session) redirect("/login")

  const users = await prisma.user.findMany({ orderBy: { createdAt: "desc" } })

  return (
    <main className="flex-1 flex flex-col">
      <div className="mx-auto w-full max-w-3xl px-4 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold tracking-tight text-white">Usuarios</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Crea cuentas de acceso para las personas que revisarán el proyecto
          </p>
        </div>

        <div className="space-y-6">
          <UserForm />

          <Card className="border-white/5 bg-white/[0.03]">
            <CardHeader className="border-b border-white/5 px-4 py-3">
              <CardTitle className="flex items-center gap-2 text-sm font-medium text-white">
                <Users className="size-4 text-[#1E88FF]" />
                Cuentas creadas ({users.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {users.length === 0 ? (
                <p className="px-4 py-8 text-center text-sm text-zinc-500">
                  No hay usuarios aún
                </p>
              ) : (
                <div className="divide-y divide-white/5">
                  {users.map((user) => (
                    <div key={user.id} className="flex items-center justify-between gap-4 px-4 py-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#1E88FF]/10 text-xs font-medium text-[#1E88FF]">
                          {(user.name || user.email).charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-white">
                            {user.name || "Sin nombre"}
                            {session.userId === user.id && (
                              <span className="ml-2 text-xs text-zinc-500">(tú)</span>
                            )}
                          </p>
                          <p className="flex items-center gap-1 truncate text-xs text-zinc-500">
                            <Mail className="size-3" />
                            {user.email}
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="flex items-center gap-1 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-400">
                          <ShieldCheck className="size-3" />
                          {user.role}
                        </span>
                        {session.userId !== user.id ? (
                          <form action={deleteUser.bind(null, user.id)}>
                            <button
                              type="submit"
                              title="Eliminar usuario"
                              className="rounded-lg p-1.5 text-zinc-600 transition-colors hover:bg-red-500/10 hover:text-red-400"
                            >
                              <Trash2 className="size-4" />
                            </button>
                          </form>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  )
}