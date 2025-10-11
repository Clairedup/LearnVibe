import Link from 'next/link'
import { useAuth } from '../context/AuthContext'
import { useI18n } from '../context/I18nContext'

export default function Header(){
  const { token, logout, user } = useAuth()
  const { lang, setLang, t } = useI18n()
  return (
    <header>
      <h1>LearnVibe</h1>
      <nav>
        <Link href="/">{t('nav_home')}</Link> | {' '}
        {token ? (
          <>
            <Link href="/dashboard">{t('nav_dashboard')}</Link> | {' '}
            {user && user.role === 'admin' && (<><Link href="/admin/dashboard">{t('nav_admin')}</Link> | {' '}</>)}
            <a href="#" onClick={(e)=>{ e.preventDefault(); logout() }}>Logout</a>
            {' '} {user && `(${user.role})`}
            <select value={lang} onChange={e=>setLang(e.target.value)} style={{ marginLeft: 8 }}>
              <option value="en">EN</option>
              <option value="af">AF</option>
            </select>
          </>
        ) : (
          <Link href="/auth/login">{t('login')}</Link>
        )}
      </nav>
    </header>
  )
}
