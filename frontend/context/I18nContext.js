import { createContext, useContext, useState, useEffect } from 'react'
import en from '../locales/en.json'
import af from '../locales/af.json'

const I18nContext = createContext()

export function I18nProvider({ children }){
  const [lang, setLang] = useState(()=> typeof window !== 'undefined' ? localStorage.getItem('lang') || 'en' : 'en')
  const [messages, setMessages] = useState(en)

  useEffect(()=>{
    localStorage.setItem('lang', lang)
    setMessages(lang === 'af' ? af : en)
  }, [lang])

  return <I18nContext.Provider value={{ lang, setLang, t: (k)=> messages[k] || k }}>{children}</I18nContext.Provider>
}

export function useI18n(){ return useContext(I18nContext) }
