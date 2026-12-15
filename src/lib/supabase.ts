import { createClient, type SupabaseClient } from '@supabase/supabase-js'

function normalizeSupabaseUrl(raw: string | undefined): string {
  const trimmed = raw?.trim() || ''
  if (!trimmed) return ''
  try {
    return new URL(trimmed).origin
  } catch {
    return trimmed.replace(/\/+(rest|auth|storage)\/v\d+.*$/i, '').replace(/\/+$/, '')
  }
}

const supabaseUrl = normalizeSupabaseUrl(import.meta.env.VITE_SUPABASE_URL as string | undefined)
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || ''

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey)

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    })
  : null

// Hapus token sesi Supabase yang kadaluarsa agar tidak memicu loop refresh_token
export function clearStoredSupabaseSession(): void {
  if (typeof localStorage === 'undefined') return
  const keysToRemove: string[] = []
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)
    if (key && /^sb-.*-auth-token/i.test(key)) {
      keysToRemove.push(key)
    }
  }
  for (const key of keysToRemove) {
    localStorage.removeItem(key)
  }
}

export function formatSupabaseAuthError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err || '')
  const lower = msg.toLowerCase()

  if (lower.includes('failed to fetch') || lower.includes('networkerror') || lower.includes('load failed')) {
    return 'Gagal terhubung ke server Supabase. Pastikan koneksi stabil, proyek Supabase tidak dalam status Paused, lalu coba lagi.'
  }
  if (lower.includes('invalid login credentials')) {
    return 'Email atau kata sandi salah.'
  }
  if (lower.includes('email not confirmed')) {
    return 'Email belum dikonfirmasi. Konfirmasi melalui email atau langsung konfirmasi user di Dashboard Supabase.'
  }
  if (lower.includes('refresh token') || lower.includes('invalid_grant')) {
    return 'Sesi login sebelumnya sudah berakhir. Silakan masuk kembali.'
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Terlalu banyak percobaan login. Tunggu 1 menit lalu coba kembali.'
  }
  return msg || 'Autentikasi gagal'
}
