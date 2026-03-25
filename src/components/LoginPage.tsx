import { useState } from 'react'
import { buildAuthHeader, type HsdsConfig } from '../contexts/HsdsContext'
import { HSDS_BASE_DIR, HSDS_URL } from '../config'
import { createHsdsClient } from '../lib/hsds'

interface LoginPageProps {
  onLogin: (config: HsdsConfig) => void
}

export default function LoginPage({ onLogin }: LoginPageProps) {
  const [url, setUrl] = useState(HSDS_URL)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [baseDir, setBaseDir] = useState(HSDS_BASE_DIR)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      const authHeader = buildAuthHeader(username, password)
      const nextConfig: HsdsConfig = { url, username, password, baseDir, authHeader }
      const client = createHsdsClient(nextConfig)
      await client.getAbout()

      onLogin(nextConfig)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Connection failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex items-center justify-center h-full bg-gray-950">
      <div className="w-full max-w-sm">
        {/* Logo / title */}
        <div className="flex flex-col items-center mb-8 gap-2">
          <svg
            className="w-12 h-12 text-blue-400 opacity-80"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
          >
            <ellipse cx="12" cy="12" rx="10" ry="4" />
            <ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)" />
            <ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)" />
          </svg>
          <h1 className="text-xl font-semibold text-white tracking-wide">VESTweb</h1>
          <p className="text-xs text-gray-500">HSDS Server Connection</p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-gray-900 border border-gray-800 rounded-xl px-6 py-6 flex flex-col gap-4"
        >
          <Field label="Server URL">
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="http://server:5101"
              required
              className="input"
            />
          </Field>

          <Field label="Username">
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="reader"
              autoComplete="username"
              required
              className="input"
            />
          </Field>

          <Field label="Password">
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
              required
              className="input"
            />
          </Field>

          <Field label="Base Directory">
            <input
              type="text"
              value={baseDir}
              onChange={(e) => setBaseDir(e.target.value)}
              placeholder="/public"
              required
              className="input"
            />
          </Field>

          {error && (
            <p className="text-xs text-red-400 bg-red-950 border border-red-800 rounded-md px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-1 w-full py-2 rounded-md bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium text-white transition-colors"
          >
            {loading ? 'Connecting…' : 'Connect'}
          </button>
        </form>

        <p className="text-center text-xs text-gray-700 mt-4">
          Credentials are stored in session only
        </p>
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs text-gray-400 font-medium">{label}</label>
      {children}
    </div>
  )
}
