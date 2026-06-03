// App settings (theme, language) loaded from the main process. Render
// once at startup, then mutate via window.skillset.updateSettings. The
// main process also re-reads settings on every IPC handler, so changes
// here are immediately visible to the FS layer.
import { createContext, useContext, useEffect, useState } from 'react'
import type { Settings } from '../../preload/index'

interface Ctx {
  settings: Settings
  setSettings: (patch: Partial<Settings>) => Promise<void>
  ready: boolean
}

const SettingsContext = createContext<Ctx>({
  settings: { projectRoot: null, language: 'en', theme: 'system', hiddenTools: [] },
  setSettings: async () => {},
  ready: false
})

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setLocal] = useState<Settings>({
    projectRoot: null,
    language: 'en',
    theme: 'system',
    hiddenTools: []
  })
  const [ready, setReady] = useState(false)

  useEffect(() => {
    window.skillset.getSettings().then((s: Settings) => {
      setLocal(s)
      setReady(true)
    })
  }, [])

  const setSettings = async (patch: Partial<Settings>) => {
    const next = await window.skillset.updateSettings(patch)
    setLocal(next)
  }

  return (
    <SettingsContext.Provider value={{ settings, setSettings, ready }}>
      {children}
    </SettingsContext.Provider>
  )
}

export function useSettings() {
  return useContext(SettingsContext)
}

/**
 * Resolves the active theme (`light` or `dark`) by combining user
 * preference with the system media query, and applies the
 * corresponding class to <html> for Tailwind's `dark:` strategy.
 */
export function useThemeEffect() {
  const { settings } = useSettings()
  useEffect(() => {
    const root = document.documentElement
    const mql = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const dark = settings.theme === 'dark' || (settings.theme === 'system' && mql.matches)
      root.classList.toggle('dark', dark)
    }
    apply()
    mql.addEventListener('change', apply)
    return () => mql.removeEventListener('change', apply)
  }, [settings.theme])
}
