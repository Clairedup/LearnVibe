import '../styles/globals.css'
import { AuthProvider } from '../context/AuthContext'
import { I18nProvider } from '../context/I18nContext'
import Header from '../components/Header'
import Footer from '../components/Footer'
import Script from 'next/script'

export default function App({ Component, pageProps }) {
  return (
    <AuthProvider>
      <I18nProvider>
      {/* Analytics (optional) - set NEXT_PUBLIC_ANALYTICS_ID in deployment env to enable */}
      {process.env.NEXT_PUBLIC_ANALYTICS_ID && (
        <Script id="analytics" strategy="afterInteractive">
          {`(function(i,s,o,g,r,a,m){i['GoogleAnalyticsObject']=r;i[r]=i[r]||function(){
            (i[r].q=i[r].q||[]).push(arguments)},i[r].l=1*new Date();a=s.createElement(o),
            m=s.getElementsByTagName(o)[0];a.async=1;a.src=g;m.parentNode.insertBefore(a,m)
          })(window,document,'script','https://www.google-analytics.com/analytics.js','ga');
          ga('create', '${process.env.NEXT_PUBLIC_ANALYTICS_ID}', 'auto');
          ga('send', 'pageview');`}
        </Script>
      )}
  <Header />
      <main>
        <Component {...pageProps} />
      </main>
      <Footer />
      </I18nProvider>
    </AuthProvider>
  )
}
