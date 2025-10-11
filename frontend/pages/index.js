import Link from 'next/link'

export default function Home() {
  return (
    <div>
      <h1>LearnVibe Frontend</h1>
      <nav>
        <Link href="/auth/login">Login</Link>
      </nav>
    </div>
  )
}
