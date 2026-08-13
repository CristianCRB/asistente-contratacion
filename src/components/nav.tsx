"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Briefcase, LayoutDashboard, Plus, Users, LogOut } from "lucide-react"
import { Button } from "@/components/ui/button"
import { logout } from "@/app/actions/auth"

export function Nav() {
  const pathname = usePathname()

  if (pathname === "/login") return null

  return (
    <header className="sticky top-0 z-50 w-full border-b border-white/5 bg-[#070B14]/80 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="flex items-center gap-2 text-sm font-semibold text-white"
          >
            <Briefcase className="size-4 text-[#22C1FF]" />
            <span className="hidden sm:inline">Asistente de Contratación</span>
          </Link>

          <nav className="flex items-center gap-1">
            <Link
              href="/"
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                pathname === "/"
                  ? "bg-white/10 text-white"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <LayoutDashboard className="size-3.5" />
              Dashboard
            </Link>
            <Link
              href="/jobs"
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                pathname.startsWith("/jobs")
                  ? "bg-white/10 text-white"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <Briefcase className="size-3.5" />
              Puestos
            </Link>
            <Link
              href="/users"
              className={`hidden sm:flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                pathname.startsWith("/users")
                  ? "bg-white/10 text-white"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <Users className="size-3.5" />
              Usuarios
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <Link href="/jobs/new">
            <Button
              size="sm"
              className="bg-gradient-to-r from-[#1E88FF] to-[#22C1FF] border-none text-white shadow-lg shadow-[#1E88FF]/20 text-xs h-8"
            >
              <Plus className="size-3.5" aria-hidden="true" />
              Nuevo Puesto
            </Button>
          </Link>
          <form action={logout}>
            <button
              type="submit"
              title="Cerrar sesión"
              className="flex size-8 items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-white/10 hover:text-zinc-200"
            >
              <LogOut className="size-3.5" />
            </button>
          </form>
        </div>
      </div>
    </header>
  )
}
