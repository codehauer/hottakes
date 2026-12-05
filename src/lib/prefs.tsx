import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import { useRouter } from '@tanstack/react-router'
import { setPrefs, type ThemePref } from './api'
import type { Lang } from './i18n'

interface PrefsValue {
  lang: Lang
  theme: ThemePref
  setLang: (l: Lang) => void
  setTheme: (t: ThemePref) => void
}

const PrefsContext = createContext<PrefsValue | null>(null)

export function PrefsProvider({
  initial,
  children,
}: {
  initial: { lang: Lang; theme: ThemePref }
  children: (prefs: PrefsValue) => ReactNode
}) {
  const router = useRouter()
  const [lang, setLangState] = useState(initial.lang)
  const [theme, setThemeState] = useState(initial.theme)

  const setLang = useCallback(
    (l: Lang) => {
      setLangState(l)
      void setPrefs({ data: { lang: l } }).then(() => router.invalidate())
    },
    [router],
  )
  const setTheme = useCallback((t: ThemePref) => {
    setThemeState(t)
    void setPrefs({ data: { theme: t } })
  }, [])

  const value = { lang, theme, setLang, setTheme }
  return <PrefsContext.Provider value={value}>{children(value)}</PrefsContext.Provider>
}

export function usePrefs(): PrefsValue {
  const v = useContext(PrefsContext)
  if (!v) throw new Error('usePrefs outside PrefsProvider')
  return v
}
