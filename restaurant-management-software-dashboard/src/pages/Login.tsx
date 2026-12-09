import { useState } from 'react'
import { Eye, EyeOff, Loader2, ServerOff, ShieldCheck, Sparkles, TrendingUp, ChefHat } from 'lucide-react'
import { useSession } from '@/lib/session'
import { ApiError } from '@/lib/api'
import { art } from '@/components/ui'

const points = [[TrendingUp, 'Know what to do next', 'Brain turns your sales, stock and staff data into a ranked to-do list.'], [ChefHat, 'One system, every outlet', 'POS, kitchen pass, online orders, stock and finance in one place.'], [ShieldCheck, 'Built for teams', 'Roles, audit trail and secure sign-in for every person on your staff.']] as const

export default function Login() {
  const { login, status, retry, useDemo } = useSession()
  const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [org, setOrg] = useState('')
  const [show, setShow] = useState(false); const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const [more, setMore] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr('')
    try { await login(email.trim(), password, org.trim() || undefined) }
    catch (x) { setErr(x instanceof ApiError ? x.message : 'Could not sign in'); setBusy(false) }
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-[1.05fr_1fr] bg-bg">
      <div className="hidden lg:flex relative flex-col justify-between p-12 text-white overflow-hidden" style={{ background: 'rgb(var(--b500)) url(/apna/assets/paper_grain.png)', backgroundBlendMode: 'multiply' }}>
        <div className="absolute -right-40 -top-40 w-[520px] h-[520px] rounded-full burst-bg opacity-30 animate-spin-slow" />
        <div className="relative flex items-center gap-3"><img src={art('logo_stamp.png')} alt="" className="w-12 h-12" /><div><div className="font-display font-extrabold text-[22px] leading-none">ServeOS</div><div className="text-[12px] opacity-80 mt-1">Restaurant management system</div></div></div>
        <div className="relative max-w-md">
          <h1 className="font-display font-extrabold text-[40px] leading-[1.1] tracking-tight">Run every outlet from one calm screen.</h1>
          <div className="mt-8 space-y-5">{points.map(([I, t, d]) => <div key={t} className="flex gap-3.5"><span className="w-10 h-10 shrink-0 rounded-xl bg-white/15 grid place-items-center"><I size={19} /></span><div><div className="font-semibold">{t}</div><div className="text-[13.5px] opacity-80 leading-relaxed">{d}</div></div></div>)}</div>
        </div>
        <img src={art('chotu_cook.webp')} alt="" className="absolute right-8 bottom-6 w-56 animate-floaty" />
      </div>

      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-[400px]">
          <div className="lg:hidden flex items-center gap-3 mb-8"><img src={art('logo_stamp.png')} alt="" className="w-10 h-10" /><div className="font-display font-extrabold text-[20px]">ServeOS</div></div>
          {status === 'offline' ? (
            <div className="card p-6 text-center">
              <span className="w-12 h-12 mx-auto rounded-2xl bg-sunken grid place-items-center text-sub"><ServerOff size={22} /></span>
              <h2 className="font-display font-extrabold text-[22px] mt-4">Cannot reach the server</h2>
              <p className="text-sub text-[13.5px] mt-2">The ServeOS API is not running or your connection dropped. Start the backend, then try again.</p>
              <div className="flex gap-2 mt-5 justify-center"><button onClick={retry} className="btn btn-primary">Try again</button><button onClick={useDemo} className="btn btn-outline"><Sparkles size={15} />Explore demo data</button></div>
            </div>
          ) : (
            <form onSubmit={submit}>
              <h2 className="font-display font-extrabold text-[28px] tracking-tight">Welcome back</h2>
              <p className="text-sub text-[14px] mt-1.5">Sign in to manage your restaurant.</p>
              <label className="block mt-7"><span className="text-[12.5px] font-semibold">Email</span><input className="input mt-1.5 h-11" type="email" autoComplete="username" autoFocus required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@restaurant.com" /></label>
              <label className="block mt-4"><span className="text-[12.5px] font-semibold">Password</span>
                <div className="relative mt-1.5"><input className="input h-11 pr-11" type={show ? 'text' : 'password'} autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
                  <button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 text-faint hover:text-ink" aria-label={show ? 'Hide password' : 'Show password'}>{show ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></label>
              {more ? <label className="block mt-4"><span className="text-[12.5px] font-semibold">Business code</span><input className="input mt-1.5 h-11" value={org} onChange={(e) => setOrg(e.target.value)} placeholder="e.g. apna-dhaba" /></label>
                : <button type="button" onClick={() => setMore(true)} className="text-[12.5px] text-sub hover:text-brand-600 mt-3">I use more than one business</button>}
              {err && <div role="alert" className="mt-4 rounded-lg bg-chili-50 text-chili-700 border border-chili-200 text-[13px] px-3 py-2">{err}</div>}
              <button className="btn btn-primary btn-lg w-full mt-6" disabled={busy}>{busy ? <Loader2 size={17} className="animate-spin" /> : 'Sign in'}</button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
