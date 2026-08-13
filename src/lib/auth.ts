import bcrypt from "bcryptjs"
import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/auth-session"

const BCRYPT_ROUNDS = 10

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function isValidEmail(email: string): boolean {
  return EMAIL_PATTERN.test(email)
}

/** Devuelve la sesión activa o null. Úsalo al inicio de los Route Handlers. */
export async function requireSession() {
  return getSession()
}

export function validatePassword(password: string): string | null {
  if (password.length < 8) return "La contraseña debe tener al menos 8 caracteres"
  if (!/[a-zA-Z]/.test(password)) return "Debe contener al menos una letra"
  if (!/[0-9]/.test(password)) return "Debe contener al menos un número"
  return null
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS)
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash)
}

/**
 * Crea el usuario admin inicial a partir de variables de entorno, solo si no
 * existe ningún usuario en la base de datos. Idempotente y seguro.
 */
export async function ensureBootstrapAdmin(): Promise<void> {
  const email = process.env.INITIAL_ADMIN_EMAIL?.trim().toLowerCase()
  const password = process.env.INITIAL_ADMIN_PASSWORD
  if (!email || !password) return

  const count = await prisma.user.count()
  if (count > 0) return

  const passwordError = validatePassword(password)
  if (passwordError) {
    console.warn(`[auth] INITIAL_ADMIN_PASSWORD inválido: ${passwordError}`)
    return
  }

  const passwordHash = await hashPassword(password)
  await prisma.user.create({
    data: { email, passwordHash, name: "Administrador" },
  })
  console.info(`[auth] Admin inicial creado: ${email}`)
}