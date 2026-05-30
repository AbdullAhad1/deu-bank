import { createContext, useContext, useState, useCallback, ReactNode } from 'react'
import { Language, getStoredLanguage, setStoredLanguage, translations, languageNames } from '../utils/i18n'

interface LanguageContextType {
  language: Language
  setLanguage: (lang: Language) => void
  t: (key: string) => string
  languageNames: Record<Language, string>
}

const LanguageContext = createContext<LanguageContextType>({
  language: 'en',
  setLanguage: () => {},
  t: (key) => key,
  languageNames,
})

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLang] = useState<Language>(getStoredLanguage())

  const setLanguage = useCallback((lang: Language) => {
    setLang(lang)
    setStoredLanguage(lang)
    document.documentElement.setAttribute('lang', lang)
  }, [])

  const t = useCallback((key: string): string => {
    return translations[language]?.[key] || translations.en[key] || key
  }, [language])

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t, languageNames }}>
      {children}
    </LanguageContext.Provider>
  )
}

export function useLanguage() {
  return useContext(LanguageContext)
}
