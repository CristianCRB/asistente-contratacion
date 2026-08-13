"use server"

import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { createSession, clearSession, getSession } from "@/lib/auth-session"
import {
  isValidEmail,
  validatePassword,
  hashPassword,
  verifyPassword,
  ensureBootstrapAdmin,
} from "@/lib/auth"

export interface AuthFormState {
  error?: string
  success?: boolean
}

export async function login(
  _prev: AuthFormState | undefined,
  formData: FormData
): Promise<AuthFormState> {
  await ensureBootstrapAdmin()

  const email = String(formData.get("email") ?? "").trim().toLowerCase()
  const password = String(formData.get("password") ?? "")

  if (!email || !password) {
    return { error: "Ingresa tu email y contraseña" }
  }

  const user = await prisma.user.findUnique({ where: { email } })

  if (!user) {
    await new Promise((r) => setTimeout(r, 600))
    return { error: "Credenciales incorrectas" }
  }

  const valid = await verifyPassword(password, user.passwordHash)
  if (!valid) {
    await new Promise((r) => setTimeout(r, 600))
    return { error: "Credenciales incorrectas" }
  }

  await createSession({ id: user.id, email: user.email, role: user.role })
  redirect("/")
}

export async function registerUser(
  _prev: AuthFormState | undefined,
  formData: FormData
): Promise<AuthFormState> {
  const session = await getSession()
  if (!session) {
    return { error: "No autenticado" }
  }

  const name = String(formData.get("name") ?? "").trim()
  const email = String(formData.get("email") ?? "").trim().toLowerCase()
  const password = String(formData.get("password") ?? "")

  if (!isValidEmail(email)) {
    return { error: "Email inválido" }
  }
  const passwordError = validatePassword(password)
  if (passwordError) {
    return { error: passwordError }
  }

  const existing = await prisma.user.findUnique({ where: { email } })
  if (existing) {
    return { error: "Ya existe un usuario con ese email" }
  }

  const passwordHash = await hashPassword(password)
  await prisma.user.create({
    data: { email, passwordHash, name: name || null },
  })

  return { success: true }
}

export async function deleteUser(userId: string): Promise<void> {
  const session = await getSession()
  if (!session || session.userId === userId) return
  await prisma.user.deleteMany({ where: { id: userId } })
}

export async function logout(): Promise<void> {
  await clearSession()
  redirect("/login")
}