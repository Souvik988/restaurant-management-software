import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import Shell, { AppProvider } from '@/components/layout/Shell'
import Login from '@/pages/Login'
import { SessionProvider, useSession } from '@/lib/session'
import { routes } from '@/routes'

function Gate() {
  const { status } = useSession()
  if (status === 'checking') return <div className="min-h-screen grid place-items-center text-sub"><Loader2 className="animate-spin" /></div>
  if (status === 'login' || status === 'offline') return <Login />
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Shell />}>
            {routes.map((r) => <Route key={r.path} path={r.path} element={<r.el />} />)}
          </Route>
        </Routes>
      </BrowserRouter>
    </AppProvider>
  )
}

export default function App() { return <SessionProvider><Gate /></SessionProvider> }
