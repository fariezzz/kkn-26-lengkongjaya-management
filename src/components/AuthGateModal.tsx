import { useState } from 'react'
import { KeyRound, Lock, Mail, UserPlus, X } from 'lucide-react'
import {
  clearStoredSupabaseSession,
  formatSupabaseAuthError,
  isSupabaseConfigured,
  supabase,
} from '../lib/supabase'

interface AuthGateModalProps {
  isStandalone?: boolean
  initialNotice?: string | null
  onClose?: () => void
  onUseLocalMode?: () => void
}

export function AuthGateModal({
  isStandalone = false,
  initialNotice = null,
  onClose,
  onUseLocalMode,
}: AuthGateModalProps) {
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<string | null>(initialNotice)
  const [error, setError] = useState<string | null>(null)

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!supabase) return
    setLoading(true)
    setError(null)
    setMessage(null)

    try {
      clearStoredSupabaseSession()
      if (authTab === 'login') {
        const { error: signInErr } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        })
        if (signInErr) throw signInErr
        await supabase.auth.startAutoRefresh()
        onClose?.()
      } else {
        const { error: signUpErr } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        })
        if (signUpErr) throw signUpErr
        setMessage('Akun berhasil dibuat. Silakan masuk menggunakan email dan kata sandi Anda.')
        setAuthTab('login')
      }
    } catch (err) {
      setError(formatSupabaseAuthError(err))
    } finally {
      setLoading(false)
    }
  }

  const content = (
    <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#18181B]/12 bg-white shadow-xl">
      <div className="flex items-center justify-between border-b border-[#18181B]/10 px-6 py-4">
        <h2 className="text-[18px] font-medium text-[#18181B]">
          {isSupabaseConfigured ? 'Masuk akun sekretaris' : 'Hubungkan ke Supabase'}
        </h2>
        {!isStandalone && onClose && (
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#4B4B50] hover:bg-[#F1EFEA] hover:text-[#18181B]"
            aria-label="Tutup"
          >
            <X strokeWidth={1.5} className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="p-6">
        {isSupabaseConfigured ? (
          <>
            <div className="mb-5 grid grid-cols-2 gap-1 rounded-lg bg-[#F8F7F4] p-1 text-[13px] font-medium">
              <button
                type="button"
                onClick={() => setAuthTab('login')}
                className={`h-8 rounded-md transition-colors duration-150 ${
                  authTab === 'login' ? 'bg-white text-[#18181B] shadow-xs' : 'text-[#4B4B50]'
                }`}
              >
                Masuk
              </button>
              <button
                type="button"
                onClick={() => setAuthTab('register')}
                className={`h-8 rounded-md transition-colors duration-150 ${
                  authTab === 'register' ? 'bg-white text-[#18181B] shadow-xs' : 'text-[#4B4B50]'
                }`}
              >
                Daftar akun
              </button>
            </div>

            {error && (
              <div className="mb-4 rounded-lg border border-[#18181B]/25 bg-[#F8F7F4] px-3.5 py-2.5 text-[13px] font-medium text-[#18181B]">
                {error}
              </div>
            )}
            {message && (
              <div className="mb-4 rounded-lg border border-[#1B4332]/25 bg-[#EDF3F0] px-3.5 py-2.5 text-[13px] text-[#1B4332]">
                {message}
              </div>
            )}

            <form onSubmit={handleAuthSubmit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-[13px] font-medium text-[#18181B]">Email</label>
                <div className="relative">
                  <Mail
                    strokeWidth={1.5}
                    className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-[#4B4B50]"
                  />
                  <input
                    type="email"
                    required
                    placeholder="sekretaris.kkn26@gmail.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="h-10 w-full rounded-lg border border-[#18181B]/15 pr-3 pl-9 text-sm focus:border-[#1B4332] focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-[13px] font-medium text-[#18181B]">
                  Kata sandi
                </label>
                <div className="relative">
                  <Lock
                    strokeWidth={1.5}
                    className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-[#4B4B50]"
                  />
                  <input
                    type="password"
                    required
                    minLength={6}
                    placeholder="Minimal 6 karakter"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-10 w-full rounded-lg border border-[#18181B]/15 pr-3 pl-9 text-sm focus:border-[#1B4332] focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#1B4332] px-4 text-[13px] font-medium text-white hover:bg-[#143326] disabled:opacity-60"
              >
                {authTab === 'login' ? (
                  <>
                    <KeyRound strokeWidth={1.5} className="h-4 w-4" />
                    {loading ? 'Memproses' : 'Masuk'}
                  </>
                ) : (
                  <>
                    <UserPlus strokeWidth={1.5} className="h-4 w-4" />
                    {loading ? 'Mendaftarkan' : 'Buat akun'}
                  </>
                )}
              </button>
            </form>

            {onUseLocalMode && (
              <div className="mt-5 border-t border-[#18181B]/10 pt-4 text-center">
                <button
                  type="button"
                  onClick={onUseLocalMode}
                  className="text-[13px] text-[#4B4B50] underline-offset-4 hover:text-[#18181B] hover:underline"
                >
                  Lanjutkan menggunakan Mode Lokal
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="space-y-4 text-[13px] leading-relaxed text-[#18181B]">
            <p className="text-[#4B4B50]">
              Aplikasi sedang berjalan dalam Mode Lokal. Ikuti tiga langkah berikut untuk
              mengaktifkan sinkronisasi cloud bersama rekan sekretaris:
            </p>
            <ol className="list-decimal space-y-2.5 pl-5">
              <li>
                Buat proyek gratis di supabase.com lalu jalankan isi file{' '}
                <code className="rounded bg-[#F1EFEA] px-1.5 py-0.5 font-mono text-[12px]">
                  supabase/schema.sql
                </code>{' '}
                di SQL Editor.
              </li>
              <li>
                Salin Project URL dan anon key ke file{' '}
                <code className="rounded bg-[#F1EFEA] px-1.5 py-0.5 font-mono text-[12px]">
                  .env.local
                </code>
                :
                <pre className="mt-2 overflow-x-auto rounded-lg bg-[#18181B] p-3 font-mono text-[12px] text-[#F8F7F4]">
{`VITE_SUPABASE_URL=https://xxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGci...`}
                </pre>
              </li>
              <li>
                Tambahkan akun email sekretaris pada Authentication lalu mulai ulang aplikasi.
              </li>
            </ol>

            {onClose && (
              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-9 rounded-lg bg-[#1B4332] px-4 text-[13px] font-medium text-white hover:bg-[#143326]"
                >
                  Tutup
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )

  if (isStandalone) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F7F4] p-4">{content}</div>
    )
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#18181B]/45 p-4">
      {content}
    </div>
  )
}
