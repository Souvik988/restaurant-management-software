import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, Mic, Send, Sparkles, X } from 'lucide-react'
import { answer, type Answer } from '@/lib/brain'
import { art } from '@/components/ui'
import { cn, compact } from '@/lib/utils'

const starters = ['How is business this week?', 'Which dishes should I remove?', 'What prices can I raise?', 'What will run out tonight?', 'How much are Swiggy & Zomato costing me?', 'Are my regulars coming back?']
type Msg = { me: boolean; text: string; a?: Answer }

export default function Copilot({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [q, setQ] = useState('')
  const [typing, setTyping] = useState(false)
  const end = useRef<HTMLDivElement>(null)
  const nav = useNavigate()
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }) }, [msgs, typing])
  useEffect(() => { if (!open) return; const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h) }, [open, onClose])
  const ask = (text: string) => {
    if (!text.trim()) return
    setMsgs((m) => [...m, { me: true, text }]); setQ(''); setTyping(true)
    setTimeout(() => { setTyping(false); setMsgs((m) => [...m, { me: false, text: '', a: answer(text) }]) }, 650)
  }
  if (!open) return null
  return (
    <div className="fixed inset-0 z-[65]">
      <div className="absolute inset-0 bg-black/25" onClick={onClose} />
      <aside className="absolute right-3 top-3 bottom-3 w-[min(440px,calc(100vw-24px))] card shadow-pop flex flex-col overflow-hidden animate-slidein">
        <header className="block-ink border-0 px-5 py-4 flex items-center gap-3 relative overflow-hidden">
          <div className="absolute -right-10 -top-10 w-40 h-40 rounded-full burst-bg animate-spin-slow opacity-40" />
          <img src={art('chotu_cook.webp')} alt="" className="w-12 h-12 object-contain animate-floaty relative" />
          <div className="flex-1 relative"><div className="font-display font-bold text-[22px] leading-none">Ask ServeOS</div><div className="text-[11.5px] opacity-70 mt-1">Answers straight from your live numbers · Ctrl J</div></div>
          <button onClick={onClose} className="relative w-8 h-8 grid place-items-center rounded-lg hover:bg-white/10" aria-label="Close"><X size={17} /></button>
        </header>
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {!msgs.length && (
            <div className="animate-rise">
              <p className="font-hand text-[22px] leading-tight text-brand-600 mb-3">Kya jaanna hai aaj? Ask anything about your dhaba.</p>
              <div className="flex flex-wrap gap-2">{starters.map((s) => <button key={s} onClick={() => ask(s)} className="btn btn-outline btn-sm h-auto py-1.5 text-left whitespace-normal">{s}</button>)}</div>
            </div>
          )}
          {msgs.map((m, i) => m.me ? (
            <div key={i} className="flex justify-end animate-rise"><div className="max-w-[80%] rounded-2xl rounded-br-md bg-brand-500 text-white px-3.5 py-2 text-[13.5px] border-[1.5px] border-edge">{m.text}</div></div>
          ) : (
            <div key={i} className="flex gap-2 animate-rise">
              <span className="w-8 h-8 rounded-full block-gold grid place-items-center shrink-0"><Sparkles size={14} /></span>
              <div className="flex-1 soft p-3.5 text-[13.5px]">
                <p>{m.a!.text}</p>
                {m.a!.bullets && <ul className="mt-2 space-y-1">{m.a!.bullets.map((b) => <li key={b} className="flex gap-2 text-[13px]"><span className="text-brand-500 font-bold">→</span><span>{b}</span></li>)}</ul>}
                {m.a!.chart && (
                  <div className="mt-3 flex items-end gap-1.5 h-20">{m.a!.chart.map((c, k) => { const mx = Math.max(...m.a!.chart!.map((x) => x.value)); return <div key={k} className="flex-1 flex flex-col items-center gap-1"><div className="w-full rounded-t-md bg-brand-500 border-[1.5px] border-edge origin-bottom animate-grow" style={{ height: `${(c.value / mx) * 60}px`, animationDelay: `${k * 50}ms` }} title={compact(c.value)} /><span className="text-[10px] text-faint">{c.label}</span></div> })}</div>
                )}
                {m.a!.to && <button onClick={() => { nav(m.a!.to!.path); onClose() }} className="btn btn-hot btn-sm mt-3">{m.a!.to.label}<ArrowRight size={13} /></button>}
              </div>
            </div>
          ))}
          {typing && <div className="flex gap-1.5 pl-10">{[0, 1, 2].map((k) => <span key={k} className="w-2 h-2 rounded-full bg-brand-500 animate-blink" style={{ animationDelay: `${k * 0.15}s` }} />)}</div>}
          <div ref={end} />
        </div>
        <form onSubmit={(e) => { e.preventDefault(); ask(q) }} className="p-3 border-t-[1.5px] border-line flex gap-2">
          <button type="button" className="btn btn-outline btn-icon" aria-label="Voice"><Mic size={16} /></button>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. kal kitna chicken lagega?" className="input h-9 flex-1" autoFocus />
          <button className={cn('btn btn-primary btn-icon')} aria-label="Send"><Send size={15} /></button>
        </form>
      </aside>
    </div>
  )
}
