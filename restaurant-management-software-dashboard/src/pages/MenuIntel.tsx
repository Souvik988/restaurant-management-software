import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ArrowRight, Check, Crown, Dog, Flame, Megaphone, Puzzle, Sparkles, Star, Tractor, Wand2, Ban, TrendingUp, Plus, Combine, Clock4, AlertTriangle, Leaf } from 'lucide-react'
import { Badge, Card, CountUp, DishTile, KV, Meter, PageHeader, Segmented, Stat, Sticker, Toggle, art, toast, type Fill } from '@/components/ui'
import { Tip, axisProps, gridProps } from '@/components/charts'
import { categories, menu, recipes, ingredients } from '@/data/mock'
import { engineer, stickerOf, type Eng, type Quad } from '@/lib/brain'
import { cn, compact, rupee } from '@/lib/utils'

const QM: Record<Quad, { fill: Fill; icon: typeof Star; tag: string; e: number; hex: string }> = {
  Star: { fill: 'gold', icon: Star, tag: 'Popular & profitable', e: -0.6, hex: '#FFC93C' },
  Plowhorse: { fill: 'sky', icon: Tractor, tag: 'Popular, low margin', e: -1.1, hex: '#8FD0DA' },
  Puzzle: { fill: 'pink', icon: Puzzle, tag: 'Profitable, unpopular', e: -1.4, hex: '#F7B2C4' },
  Dog: { fill: 'tang', icon: Dog, tag: 'Neither — fix or drop', e: -1.8, hex: '#FF8A5B' },
}
const LP: Record<Quad, string> = { Puzzle: 'top-3 left-3', Star: 'top-3 right-3 flex-row-reverse text-right', Dog: 'bottom-3 left-3', Plowhorse: 'bottom-3 right-3 flex-row-reverse text-right' }
const project = (m: Eng, price: number) => { const sold = m.sold * Math.pow(price / m.price, QM[m.quad].e); return { sold, profit: (price - m.cost) * sold } }

/* ═════════════ Menu Intelligence ═════════════ */
export function MenuIntelligence() {
  const [cat, setCat] = useState('All')
  const [period, setPeriod] = useState('30 days')
  const { rows, popT, cmAvg } = useMemo(() => engineer(), [])
  const shown = rows.filter((r) => cat === 'All' || r.cat === cat)
  const [selId, setSelId] = useState(rows.find((r) => r.quad === 'Plowhorse')!.id)
  const [applied, setApplied] = useState<string[]>([])
  const sel = rows.find((r) => r.id === selId)!
  const [price, setPrice] = useState(sel.newPrice ?? sel.price)
  const pick = (m: Eng) => { setSelId(m.id); setPrice(m.newPrice ?? m.price) }
  const maxMix = Math.max(...rows.map((r) => r.mix)), maxCm = Math.max(...rows.map((r) => r.cm))
  const X = (mix: number) => (mix < popT ? (mix / popT) * 50 : 50 + ((mix - popT) / (maxMix - popT)) * 46)
  const Y = (cm: number) => (cm < cmAvg ? (cm / cmAvg) * 50 : 50 + ((cm - cmAvg) / (maxCm - cmAvg)) * 46)
  const plan = [...rows].sort((a, b) => b.impact - a.impact).slice(0, 10)
  const uplift = plan.filter((p) => !applied.includes(p.id)).reduce((a, p) => a + p.impact, 0)
  const now = project(sel, sel.price), sim = project(sel, price)
  const curve = Array.from({ length: 13 }, (_, i) => { const p = Math.round(sel.price * (0.8 + i * 0.04)); return { p: `₹${p}`, profit: Math.round(project(sel, p).profit) } })
  const avgFc = rows.reduce((a, r) => a + r.cost * r.sold, 0) / rows.reduce((a, r) => a + r.price * r.sold, 0) * 100
  const rec = recipes[sel.id]

  return (
    <div>
      <PageHeader eyebrow="Menu engineering · AI" title="Menu Intelligence" sticker="f_butter_chicken.webp"
        sub="Every dish scored on how much it sells and how much it earns. Brain tells you what to do with each one and how many rupees it is worth."
        actions={<><Segmented value={period} onChange={setPeriod} options={['7 days', '30 days', '90 days']} /><button className="btn btn-primary shine-on" onClick={() => { setApplied(plan.map((p) => p.id)); toast(`Applied ${plan.length} safe moves · +${compact(uplift)}/month`) }}><Wand2 size={15} />Apply all safe moves</button></>} />

      <div className="grid grid-cols-2 xl:grid-cols-5 gap-3 mb-5 stagger">
        <div className="card p-4 flex items-center gap-3"><Meter value={72} size={70} color="#3E8B3A" /><div><div className="text-[12.5px] font-semibold text-sub">Menu score</div><div className="font-display font-bold text-[26px] leading-none">72<span className="text-[14px] text-faint">/100</span></div><div className="text-[11.5px] text-leaf-600 font-semibold">+6 this month</div></div></div>
        <Stat fill="gold" label="Margin earned" value={<CountUp value={rows.reduce((a, r) => a + r.cmTotal, 0)} fmt={compact} />} delta={5.4} hint={period} />
        <Stat fill="red" label="Money on the table" value={<CountUp value={uplift} fmt={compact} />} hint="per month if you act" />
        <Stat fill="sky" label="Avg food cost" value={`${avgFc.toFixed(1)}%`} delta={-0.6} hint="target 30%" />
        <Stat fill="pink" label="Dishes to act on" value={rows.filter((r) => r.quad !== 'Star').length} hint={`of ${rows.length}`} />
      </div>

      <div className="grid xl:grid-cols-[1.35fr_1fr] gap-5 mb-5 items-start">
        {/* Matrix board */}
        <Card title="The matrix" sub="Left → right: how much it sells · bottom → top: margin per plate. Tap a dish." pad={false}
          action={<select className="input h-8 w-40 mr-0" value={cat} onChange={(e) => setCat(e.target.value)}><option>All</option>{categories.map((c) => <option key={c}>{c}</option>)}</select>}>
          <div className="px-5 pb-5">
            <div className="relative aspect-[1/1] 2xl:aspect-[5/4] rounded-2xl border-[2px] border-edge overflow-hidden">
              {([['Puzzle', 'left-0 top-0'], ['Star', 'right-0 top-0'], ['Dog', 'left-0 bottom-0'], ['Plowhorse', 'right-0 bottom-0']] as const).map(([q, pos]) => {
                const I = QM[q].icon
                return (
                  <div key={q} className={cn('absolute w-1/2 h-1/2 p-3', pos)} style={{ background: QM[q].hex + 'cc' }}>
                    <div className={cn('absolute z-20 flex items-center gap-2 bg-white/70 rounded-xl p-1 pr-2 border border-edge/20', LP[q])}>
                      <span className="w-8 h-8 rounded-lg bg-white/80 border-[1.5px] border-edge grid place-items-center"><I size={16} /></span>
                      <div><div className="font-display font-bold text-[20px] leading-none text-[#17110E]">{q}s · {rows.filter((r) => r.quad === q).length}</div><div className="text-[11px] text-[#17110E]/75 font-semibold">{QM[q].tag}</div></div>
                    </div>
                  </div>
                )
              })}
              <div className="absolute left-1/2 top-0 bottom-0 border-l-[2px] border-dashed border-edge" />
              <div className="absolute top-1/2 left-0 right-0 border-t-[2px] border-dashed border-edge" />
              <span className="absolute left-1/2 top-2 -translate-x-1/2 text-[10px] font-bold bg-white/90 border border-edge px-1.5 rounded">popularity line {popT.toFixed(1)}%</span>
              <span className="absolute top-1/2 left-2 -translate-y-1/2 text-[10px] font-bold bg-white/90 border border-edge px-1.5 rounded">avg margin ₹{Math.round(cmAvg)}</span>
              {shown.map((m, i) => {
                const s = stickerOf(m)
                const on = m.id === selId
                const size = Math.min(60, 30 + Math.sqrt(m.cmTotal / 1400))
                return (
                  <button key={m.id} onClick={() => pick(m)} title={`${m.name} · ${m.sold} sold · ₹${m.cm} margin`}
                    className={cn('absolute -translate-x-1/2 translate-y-1/2 transition-all duration-300 group animate-popin', on ? 'z-30 scale-125' : 'z-10 hover:z-20 hover:scale-125')}
                    style={{ left: `${X(m.mix)}%`, bottom: `${Y(m.cm)}%`, animationDelay: `${i * 20}ms` }}>
                    {s ? <img src={s} alt="" className={cn('stk object-contain', on && 'animate-floaty')} style={{ width: size, height: size }} />
                      : <span className={cn('block rounded-full border-[1.5px] border-edge bg-white', on && 'ring-4 ring-brand-500')} style={{ width: size * 0.55, height: size * 0.55 }} />}
                    <span className={cn('absolute left-1/2 -translate-x-1/2 top-full mt-0.5 whitespace-nowrap text-[10px] font-bold px-1.5 rounded bg-[#17110E] text-white transition', on ? 'opacity-100' : 'opacity-0 group-hover:opacity-100')}>{m.name}</span>
                  </button>
                )
              })}
            </div>
            <div className="flex justify-between text-[11px] text-faint mt-2 font-semibold"><span>← sells less</span><span>sells more →</span></div>
          </div>
        </Card>

        {/* Dish coach */}
        <Card className="relative overflow-hidden" pad={false}>
          <div className={cn('px-5 pt-5 pb-4 relative border-b-[1.5px] border-edge', `block-${QM[sel.quad].fill}`)} style={{ border: 0, borderBottom: '1.5px solid rgb(var(--edge))' }}>
            <div className="absolute -right-12 -top-12 w-48 h-48 rounded-full burst-bg animate-spin-slow" />
            <div className="relative flex items-center gap-4">
              {stickerOf(sel) ? <Sticker src={stickerOf(sel)!} className="w-24 h-24 animate-floaty" /> : <DishTile id={sel.id} name={sel.name} hue={sel.hue} size={84} />}
              <div className="min-w-0">
                <Badge tone="dark">{sel.quad} · score {sel.score}</Badge>
                <div className="font-display font-bold text-[26px] leading-tight mt-1">{sel.name}</div>
                <div className="text-[12.5px] font-semibold opacity-75">{sel.cat} · {sel.station} · ★ {sel.rating}</div>
              </div>
            </div>
          </div>
          <div className="p-5 space-y-4">
            <div className="grid grid-cols-4 gap-2 text-center">{[['Price', rupee(sel.price)], ['Cost', rupee(sel.cost)], ['Margin', rupee(sel.cm)], ['Food cost', `${sel.fc.toFixed(0)}%`]].map(([k, v]) => <div key={k} className="soft p-2"><div className="text-[10.5px] text-faint font-semibold">{k}</div><div className="font-display font-bold text-[18px]">{v}</div></div>)}</div>
            <div className="rounded-xl block-ink p-3.5">
              <div className="flex items-center gap-2 font-display font-bold text-[17px]"><Sparkles size={15} className="text-haldi-400" />Brain says: {sel.action}</div>
              <p className="text-[12.5px] opacity-85 mt-1">{sel.why}</p>
              <div className="mt-2 text-[12.5px]">Worth about <b className="text-haldi-400 font-display text-[16px]">+{compact(sel.impact)}</b> a month</div>
            </div>
            <div>
              <div className="flex items-center justify-between text-[13px] font-semibold"><span>Try a price</span><span className="font-display text-[22px]">{rupee(price)}</span></div>
              <input type="range" min={Math.round(sel.price * 0.8)} max={Math.round(sel.price * 1.3)} value={price} onChange={(e) => setPrice(+e.target.value)} className="w-full accent-brand-500" />
              <div className="grid grid-cols-3 gap-2 text-center mt-1">
                <div className="soft p-2"><div className="text-[10.5px] text-faint">Plates / month</div><b className="num">{Math.round(sim.sold)}</b> <span className={cn('text-[11px]', sim.sold < now.sold ? 'text-brand-600' : 'text-leaf-600')}>{((sim.sold / now.sold - 1) * 100).toFixed(1)}%</span></div>
                <div className="soft p-2"><div className="text-[10.5px] text-faint">Margin / month</div><b className="num">{compact(sim.profit)}</b></div>
                <div className={cn('p-2 rounded-xl border-[1.5px] border-edge', sim.profit >= now.profit ? 'bg-leaf-300' : 'bg-brand-100')}><div className="text-[10.5px]">Change</div><b className="num">{sim.profit >= now.profit ? '+' : ''}{compact(sim.profit - now.profit)}</b></div>
              </div>
              <div className="h-[110px] mt-2 -ml-3"><ResponsiveContainer><LineChart data={curve}><XAxis dataKey="p" {...axisProps} interval={2} /><YAxis hide domain={['dataMin', 'dataMax']} /><Tooltip content={<Tip />} /><ReferenceLine x={`₹${sel.price}`} stroke="#17110E" strokeDasharray="3 3" /><Line dataKey="profit" name="Margin/month" stroke="rgb(var(--b500))" strokeWidth={2.5} dot={false} /></LineChart></ResponsiveContainer></div>
            </div>
            {rec && <div><div className="text-[12.5px] font-bold mb-1.5">Plate cost breakdown</div><div className="h-5 flex rounded-lg overflow-hidden border-[1.5px] border-edge">{rec.map((x, i) => { const ing = ingredients.find((g) => g.id === x.ing); const c = (ing?.cost ?? 0) * x.qty; return <div key={i} title={`${ing?.name}: ₹${c.toFixed(0)}`} style={{ width: `${(c / sel.cost) * 100}%`, background: ['#FFC93C', '#FF8A5B', '#8FD0DA', '#F7B2C4', '#9FD27F', '#E5487F'][i % 6] }} /> })}</div></div>}
            <div className="flex flex-wrap gap-2">
              <button className="btn btn-primary btn-sm" onClick={() => toast(`${sel.name} → ${rupee(price)} on POS, app & aggregators`)}><Check size={14} />Apply {rupee(price)}</button>
              <button className="btn btn-hot btn-sm" onClick={() => toast(`${sel.name} featured on app home & specials board`)}><Megaphone size={14} />Feature it</button>
              <button className="btn btn-outline btn-sm" onClick={() => toast(`Captains will now suggest ${sel.name}`)}><Crown size={14} />Captain pick</button>
              <button className="btn btn-ghost btn-sm text-brand-600" onClick={() => toast(`${sel.name} hidden from menu`, 'hot')}><Ban size={14} />Retire</button>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid xl:grid-cols-[1.5fr_1fr] gap-5 mb-5">
        <Card title="Do this next" sub="Ranked by rupees per month · tick to apply" pad={false} action={<span className="tape text-[14px] mr-1">+{compact(uplift)}/mo left</span>}>
          <table className="tbl w-full">
            <thead><tr><th>Dish</th><th>Group</th><th>Move</th><th>Impact / mo</th><th></th></tr></thead>
            <tbody>{plan.map((p) => (
              <tr key={p.id} className={cn('cursor-pointer', applied.includes(p.id) && 'opacity-50')} onClick={() => pick(p)}>
                <td><div className="flex items-center gap-2.5"><DishTile id={p.id} name={p.name} hue={p.hue} size={34} veg={p.veg} /><b className={applied.includes(p.id) ? 'line-through' : ''}>{p.name}</b></div></td>
                <td><span className={cn('chip border-[1.5px] border-edge', `block-${QM[p.quad].fill}`)}>{p.quad}</span></td>
                <td className="text-[12.5px]">{p.action}{p.newPrice && (p.quad === 'Star' || p.quad === 'Plowhorse') ? ` · ₹${p.price}→₹${p.newPrice}` : ''}</td>
                <td className="font-display font-bold text-[16px] text-leaf-600">+{compact(p.impact)}</td>
                <td>{applied.includes(p.id) ? <Badge tone="green">Applied</Badge> : <button className="btn btn-outline btn-sm h-7" onClick={(e) => { e.stopPropagation(); setApplied((a) => [...a, p.id]); toast(`${p.action}: ${p.name}`) }}>Apply</button>}</td>
              </tr>
            ))}</tbody>
          </table>
        </Card>
        <div className="space-y-5">
          <Card title="Where to put them on the menu card" sub="Eyes land top-right first (the golden triangle)" className="kraft">
            <div className="relative paper rounded-xl border-[1.5px] border-edge aspect-[4/3] p-3 overflow-hidden">
              <svg className="absolute inset-0 w-full h-full" viewBox="0 0 100 75" preserveAspectRatio="none"><polygon points="50,38 92,8 8,8" fill="#FFC93C" opacity=".35" /><path d="M50 38 L92 8 L8 8 Z" fill="none" stroke="rgb(var(--b500))" strokeWidth=".6" strokeDasharray="2 1.5" /></svg>
              <div className="absolute right-3 top-3 text-right"><span className="text-[10px] font-bold block">① look here first</span>{rows.filter((r) => r.quad === 'Star').slice(0, 2).map((r) => <div key={r.id} className="text-[11.5px] font-display font-bold">{r.name}</div>)}</div>
              <div className="absolute left-3 top-3"><span className="text-[10px] font-bold block">③</span>{rows.filter((r) => r.quad === 'Puzzle').slice(0, 2).map((r) => <div key={r.id} className="text-[11.5px] font-display font-bold">{r.name}</div>)}</div>
              <div className="absolute left-1/2 -translate-x-1/2 top-[44%] text-center"><span className="text-[10px] font-bold block">② centre box</span><div className="text-[11.5px] font-display font-bold border-[1.5px] border-brand-500 px-2 rounded">{rows.filter((r) => r.quad === 'Puzzle')[2]?.name ?? 'Chef special'}</div></div>
              <div className="absolute bottom-2 left-3 right-3 text-[10.5px] text-sub">Bottom of sections: {rows.filter((r) => r.quad === 'Dog').slice(0, 3).map((r) => r.name).join(', ')}</div>
            </div>
          </Card>
          <Card title="Category health">
            <div className="h-[200px] -ml-3"><ResponsiveContainer><BarChart data={categories.map((c) => { const it = rows.filter((r) => r.cat === c); return { c: c.split(' ')[0], margin: it.reduce((a, r) => a + r.cmTotal, 0), fc: it.reduce((a, r) => a + r.cost * r.sold, 0) / Math.max(1, it.reduce((a, r) => a + r.price * r.sold, 0)) * 100 } })}><CartesianGrid {...gridProps} /><XAxis dataKey="c" {...axisProps} interval={0} tick={{ ...axisProps.tick, fontSize: 10 }} /><YAxis {...axisProps} tickFormatter={(v) => compact(v)} width={50} /><Tooltip content={<Tip />} cursor={{ fill: 'rgb(var(--sunken))' }} /><Bar dataKey="margin" name="Margin" fill="rgb(var(--b500))" stroke="#17110E" strokeWidth={1.5} radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div>
          </Card>
        </div>
      </div>

      <Card title="Movers this month" sub="Dishes that changed group since November">
        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3">
          {[[rows[10], 'Plowhorse', 'Star', 'Price +₹20 held demand'], [rows[3], 'Star', 'Plowhorse', 'Fish cost up 14%'], [rows[29], 'Dog', 'Puzzle', 'New photo on app'], [rows[16], 'Puzzle', 'Dog', 'Dropped from specials board']].map(([m, a, b, why]) => {
            const d = m as Eng
            return <button key={d.id} onClick={() => pick(d)} className="soft card-hover p-3 flex items-center gap-3 text-left"><DishTile id={d.id} name={d.name} hue={d.hue} size={44} /><div className="min-w-0"><b className="text-[13px] block truncate">{d.name}</b><div className="flex items-center gap-1 text-[11.5px] mt-0.5"><span className={cn('chip h-5 border border-edge', `block-${QM[a as Quad].fill}`)}>{a as string}</span><ArrowRight size={12} /><span className={cn('chip h-5 border border-edge', `block-${QM[b as Quad].fill}`)}>{b as string}</span></div><div className="text-[11px] text-faint mt-0.5">{why as string}</div></div></button>
          })}
        </div>
      </Card>
    </div>
  )
}

/* ═════════════ Price Lab ═════════════ */
const rivals = ['Haveli Kitchen', 'Punjab Grill Express', 'Sher-e-Punjab']
export function PriceLab() {
  const { rows } = useMemo(() => engineer(), [])
  const [infl, setInfl] = useState(8)
  const [markup, setMarkup] = useState(15)
  const hit = rows.filter((r) => ['Mains', 'Tandoor', 'Biryani & Rice', 'Starters'].includes(r.cat)).map((r) => ({ ...r, newCost: r.cost * (1 + infl / 100), needs: Math.ceil((r.cost * (1 + infl / 100)) / (r.cost / r.price) / 10) * 10 - 1 })).sort((a, b) => b.newCost / b.price - a.newCost / a.price)
  return (
    <div>
      <PageHeader eyebrow="Menu" title="Price Lab" sticker="u_tag.png" sub="Test prices before guests see them: elasticity by dish, what rivals charge, how ingredient inflation eats your margin, and online markups." />
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 mb-5 stagger">
        <Stat fill="gold" label="Safe price moves" value={rows.filter((r) => r.quad === 'Star' || r.quad === 'Plowhorse').length} hint="low demand risk" />
        <Stat fill="leaf" label="Uplift if applied" value={compact(rows.filter((r) => r.quad === 'Star' || r.quad === 'Plowhorse').reduce((a, r) => a + r.impact, 0))} hint="per month" />
        <Stat fill="sky" label="You vs rivals" value="−6.2%" hint="avg price gap" />
        <Stat fill="pink" label="Last price change" value="42 days" hint="review every 90" />
      </div>
      <div className="grid xl:grid-cols-2 gap-5 mb-5">
        <Card title="What rivals charge" sub="Within 3 km · scraped weekly from Swiggy/Zomato menus" pad={false}>
          <table className="tbl w-full"><thead><tr><th>Dish</th><th>You</th>{rivals.map((r) => <th key={r}>{r.split(' ')[0]}</th>)}<th>Position</th></tr></thead>
            <tbody>{rows.filter((r) => r.tags.length).slice(0, 9).map((m, i) => { const rv = rivals.map((_, k) => Math.round(m.price * (0.88 + ((i * 7 + k * 13) % 30) / 100) / 10) * 10 - 1); const avg = rv.reduce((a, b) => a + b, 0) / 3; const gap = (m.price / avg - 1) * 100; return <tr key={m.id}><td className="font-semibold">{m.name}</td><td className="num font-bold">₹{m.price}</td>{rv.map((p, k) => <td key={k} className="num text-sub">₹{p}</td>)}<td><Badge tone={gap < -5 ? 'green' : gap > 5 ? 'red' : 'gray'}>{gap > 0 ? '+' : ''}{gap.toFixed(0)}%</Badge></td></tr> })}</tbody></table>
        </Card>
        <Card title="Ingredient inflation stress test" sub="If ingredient prices rise by…" action={<span className="font-display font-bold text-[22px] text-brand-600">{infl}%</span>}>
          <input type="range" min={0} max={25} value={infl} onChange={(e) => setInfl(+e.target.value)} className="w-full accent-brand-500 mb-3" />
          <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">{hit.slice(0, 8).map((m) => { const fc = (m.newCost / m.price) * 100; return <div key={m.id} className="flex items-center gap-3 text-[13px]"><span className="flex-1 truncate font-medium">{m.name}</span><Badge tone={fc > 35 ? 'red' : fc > 30 ? 'amber' : 'green'}>{fc.toFixed(0)}% FC</Badge><span className="num w-28 text-right">{fc > 32 ? <>₹{m.price} → <b>₹{m.needs}</b></> : <span className="text-faint">hold</span>}</span></div> })}</div>
        </Card>
      </div>
      <div className="grid xl:grid-cols-[1fr_1.2fr] gap-5">
        <Card title="Online price markup" sub="Recover aggregator commission without scaring guests">
          <div className="flex items-center gap-3"><input type="range" min={0} max={30} value={markup} onChange={(e) => setMarkup(+e.target.value)} className="flex-1 accent-brand-500" /><span className="font-display font-bold text-[22px] w-14 text-right">{markup}%</span></div>
          <KV k="Commission + GST on commission" v="~24.8%" /><KV k="Your effective margin on Swiggy/Zomato" v={<b className={markup < 12 ? 'text-brand-600' : 'text-leaf-600'}>{(62 - 24.8 + markup * 0.8).toFixed(1)}%</b>} /><KV k="Est. order drop from markup" v={`${(markup * 0.18).toFixed(1)}%`} />
          <KV strong k="Net effect / month" v={<span className="text-leaf-600">+{compact(markup * 9400 - markup * markup * 120)}</span>} />
          <button className="btn btn-primary btn-sm mt-3" onClick={() => toast(`Swiggy & Zomato prices set to +${markup}%`)}>Apply to aggregators</button>
        </Card>
        <Card title="Charm pricing check" sub="Prices ending in 9 sell better; round numbers feel premium">
          <div className="grid sm:grid-cols-2 gap-2">{menu.filter((m) => m.price % 10 !== 9).slice(0, 8).map((m) => <div key={m.id} className="soft p-2.5 flex items-center justify-between text-[13px]"><span className="truncate">{m.name}</span><span className="num">₹{m.price} → <b>₹{Math.round(m.price / 10) * 10 - 1}</b></span></div>)}{menu.filter((m) => m.price % 10 !== 9).length === 0 && <div className="text-sub text-[13px]">All prices already end in 9 ✓</div>}</div>
          <div className="mt-3 text-[12.5px] text-sub">Premium items (₹500+) can drop the ₹ sign on the printed menu — guests spend ~8% more when prices look like numbers.</div>
        </Card>
      </div>
    </div>
  )
}

/* ═════════════ Basket & Combos ═════════════ */
export function Basket() {
  const pairs = [
    ['Butter Chicken', 'Butter Naan', 64, 3.1], ['Dal Makhani', 'Jeera Rice', 41, 2.6], ['Kolkata Mutton Biryani', 'Mishti Doi', 28, 2.2], ['Tandoori Chicken (Full)', 'Masala Chaas', 22, 1.9],
    ['Chilli Chicken Gravy', 'Hakka Noodles', 37, 2.8], ['Paneer Tikka Angaar', 'Gondhoraj Mojito', 18, 1.7], ['Kosha Mangsho', 'Laccha Paratha', 33, 2.9], ['Chicken Dum Biryani', 'Fresh Lime Soda', 19, 1.4],
  ] as const
  const [pickd, setPickd] = useState<string[]>(['m11', 'm22', 'm29'])
  const items = menu.filter((m) => pickd.includes(m.id))
  const sum = items.reduce((a, m) => a + m.price, 0), cost = items.reduce((a, m) => a + m.cost, 0)
  const combo = Math.round(sum * 0.88 / 10) * 10 - 1
  return (
    <div>
      <PageHeader eyebrow="Menu" title="Basket & Combos" sticker="f_thali.webp" sub="What guests buy together, which pairings your captains should suggest, and combos that lift the bill without killing margin." />
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 mb-5 stagger">
        <Stat fill="gold" label="Items per bill" value="3.4" delta={2.1} /><Stat fill="sky" label="Naan attach on curries" value="71%" delta={-3.2} hint="target 80%" />
        <Stat fill="pink" label="Dessert attach" value="18%" delta={4.4} /><Stat fill="leaf" label="Combo share of sales" value="12.6%" delta={1.8} />
      </div>
      <div className="grid xl:grid-cols-[1.2fr_1fr] gap-5">
        <Card title="Bought together" sub="Lift > 1 means guests pair them more than chance" pad={false}>
          <table className="tbl w-full"><thead><tr><th>If they order</th><th>They also take</th><th>How often</th><th>Lift</th><th></th></tr></thead>
            <tbody>{pairs.map(([a, b, c, l]) => <tr key={a + b}><td className="font-semibold">{a}</td><td>{b}</td><td><div className="flex items-center gap-2"><div className="w-24 h-2.5 rounded-full bg-sunken border border-line overflow-hidden"><div className="h-full bg-brand-500" style={{ width: `${c}%` }} /></div><span className="num text-[12px]">{c}%</span></div></td><td><b className="font-display text-[16px]">{l}×</b></td><td><button className="btn btn-outline btn-sm h-7" onClick={() => toast(`POS will prompt “${b}?” after ${a}`)}>POS nudge</button></td></tr>)}</tbody></table>
        </Card>
        <Card title="Combo builder" sub="Tap dishes · Brain prices it" tone="gold">
          <div className="flex flex-wrap gap-1.5 mb-3 max-h-[150px] overflow-y-auto">{menu.filter((m) => m.cat !== 'Bar').map((m) => <button key={m.id} onClick={() => setPickd((p) => (p.includes(m.id) ? p.filter((x) => x !== m.id) : [...p, m.id]))} className={cn('chip border-[1.5px] h-7', pickd.includes(m.id) ? 'bg-brand-500 text-white border-edge' : 'border-line bg-surface')}>{pickd.includes(m.id) ? <Check size={12} /> : <Plus size={12} />}{m.name}</button>)}</div>
          <div className="flex -space-x-3 mb-3">{items.map((m) => stickerOf(m) ? <Sticker key={m.id} src={stickerOf(m)!} className="w-16 h-16" /> : <DishTile key={m.id} id={m.id} name={m.name} hue={m.hue} size={52} />)}</div>
          <KV k="Separately" v={<s>{rupee(sum)}</s>} /><KV k="Suggested combo price" v={<b className="font-display text-[20px]">{rupee(combo)}</b>} /><KV k="Combo margin" v={`${(((combo - cost) / combo) * 100).toFixed(0)}% · ${rupee(combo - cost)}`} /><KV k="Expected AOV lift" v={<span className="text-leaf-600 font-bold">+₹{Math.round(sum * 0.14)}</span>} />
          <button className="btn btn-primary mt-3 w-full" onClick={() => toast('Combo published to POS, app and aggregators')}><Combine size={15} />Publish combo</button>
        </Card>
      </div>
    </div>
  )
}

/* ═════════════ Daypart Menus ═════════════ */
const parts = [['Breakfast', '07:00–11:00', 'gold'], ['Lunch', '12:00–15:30', 'sky'], ['Evening snacks', '16:00–19:00', 'pink'], ['Dinner', '19:00–23:30', 'red'], ['Late night', '23:30–02:00', 'ink']] as const
export function Daypart() {
  const [on, setOn] = useState<Record<string, boolean>>({ Breakfast: false, Lunch: true, 'Evening snacks': true, Dinner: true, 'Late night': true })
  const heat = menu.slice(0, 16).map((m, i) => ({ m, v: parts.map((_, k) => Math.round(Math.max(0, Math.sin((i + 1) * (k + 2)) * 40 + (k === 3 ? 55 : k === 1 ? 35 : 10)))) }))
  return (
    <div>
      <PageHeader eyebrow="Menu" title="Daypart Menus" sticker="u_cloud.png" sub="Different menus for different hours, on every channel. See what each daypart really sells and switch dishes on or off by time." />
      <div className="grid sm:grid-cols-2 xl:grid-cols-5 gap-3 mb-5 stagger">
        {parts.map(([n, t, f]) => <div key={n} className={cn('card card-hover p-4', `block-${f}`)}><div className="flex justify-between items-start"><Clock4 size={18} /><Toggle on={on[n]} onChange={(v) => setOn((o) => ({ ...o, [n]: v }))} size="sm" /></div><div className="font-display font-bold text-[22px] mt-2">{n}</div><div className="text-[12px] opacity-80">{t}</div><div className="text-[12px] font-bold mt-2">{on[n] ? `${12 + n.length} dishes live` : 'Off'}</div></div>)}
      </div>
      <Card title="What sells when" sub="Plates per daypart · last 30 days · darker = more" pad={false}>
        <div className="overflow-x-auto px-5 pb-5"><table className="w-full text-[12.5px]"><thead><tr><th className="text-left py-2">Dish</th>{parts.map(([n]) => <th key={n} className="px-1 py-2 font-bold">{n}</th>)}</tr></thead>
          <tbody>{heat.map(({ m, v }) => <tr key={m.id}><td className="py-1 pr-3 font-semibold whitespace-nowrap"><span className={cn('mr-2', m.veg ? 'veg' : 'nonveg')} />{m.name}</td>{v.map((x, k) => <td key={k} className="p-0.5"><div className="h-8 rounded-md grid place-items-center font-bold border border-edge/20" style={{ background: `rgba(215,56,26,${Math.min(0.92, x / 110)})`, color: x > 55 ? 'white' : 'inherit' }}>{x}</div></td>)}</tr>)}</tbody></table></div>
      </Card>
    </div>
  )
}

/* ═════════════ Nutrition & Allergens ═════════════ */
const ALL = ['Gluten', 'Dairy', 'Nuts', 'Shellfish', 'Egg', 'Soy', 'Mustard', 'Fish']
export function Nutrition() {
  const data = menu.filter((m) => m.cat !== 'Bar').map((m, i) => ({ m, kcal: Math.round(m.cost * 2.4 + 120 + (i * 37) % 160), p: Math.round(m.cost / 9 + (m.veg ? 4 : 14)), c: Math.round(30 + (i * 13) % 60), f: Math.round(10 + (i * 7) % 34), al: ALL.filter((_, k) => (i + k * 3) % 5 === 0 || (k === 1 && /Paneer|Butter|Malai|Lassi|Doi|Dal/.test(m.name)) || (k === 3 && /Prawn|Chingri/.test(m.name)) || (k === 7 && /Fish|Ilish|Pomfret|Bhetki/.test(m.name)) || (k === 0 && m.cat === 'Breads')), jain: m.veg && i % 3 === 0 }))
  const [sel, setSel] = useState(data[10])
  return (
    <div>
      <PageHeader eyebrow="Menu" title="Nutrition & Allergens" sticker="f_dal_makhani.webp" sub="Calories, macros and allergens for every dish, computed from the recipe. Flows to the app's dish page, the POS allergy warning and the KOT." />
      <div className="grid xl:grid-cols-[1.5fr_1fr] gap-5">
        <Card pad={false} title="All dishes" sub="Tap a row for the label">
          <div className="max-h-[560px] overflow-y-auto"><table className="tbl w-full"><thead className="sticky top-0"><tr><th>Dish</th><th>kcal</th><th>Protein</th><th>Carbs</th><th>Fat</th><th>Allergens</th></tr></thead>
            <tbody>{data.map((d) => <tr key={d.m.id} className={cn('cursor-pointer', sel.m.id === d.m.id && 'bg-haldi-100 dark:bg-white/5')} onClick={() => setSel(d)}><td><span className={cn('mr-2', d.m.veg ? 'veg' : 'nonveg')} /><b>{d.m.name}</b>{d.jain && <Badge tone="green" className="ml-2">Jain ok</Badge>}</td><td className="num">{d.kcal}</td><td className="num">{d.p}g</td><td className="num">{d.c}g</td><td className="num">{d.f}g</td><td><div className="flex flex-wrap gap-1">{d.al.map((a) => <span key={a} className="chip h-5 bg-haldi-200 text-[#17110E] text-[10.5px]">{a}</span>)}</div></td></tr>)}</tbody></table></div>
        </Card>
        <div className="space-y-5">
          <div className="card p-5 paper relative overflow-hidden">
            {stickerOf(sel.m) && <Sticker src={stickerOf(sel.m)!} className="absolute -right-3 -top-3 w-28 h-28 animate-floaty" />}
            <div className="font-display font-bold text-[24px] pr-20">{sel.m.name}</div><div className="text-[12px] text-sub">Per serving · as shown in the app</div>
            <div className="grid grid-cols-4 gap-2 mt-4">{[['Energy', `${sel.kcal}`, 'kcal', 'bg-haldi-400'], ['Protein', `${sel.p}`, 'g', 'bg-leaf-300'], ['Carbs', `${sel.c}`, 'g', 'bg-sky2-300'], ['Fat', `${sel.f}`, 'g', 'bg-plum-200']].map(([k, v, u, c]) => <div key={k} className={cn('rounded-xl border-[1.5px] border-edge p-2 text-center', c)}><div className="text-[10.5px] font-semibold">{k}</div><div className="font-display font-bold text-[20px] leading-none">{v}<span className="text-[11px]">{u}</span></div></div>)}</div>
            <div className="mt-4"><div className="text-[12px] font-bold mb-1.5 flex items-center gap-1"><AlertTriangle size={13} className="text-brand-500" />Contains</div><div className="flex flex-wrap gap-1.5">{sel.al.length ? sel.al.map((a) => <span key={a} className="chip bg-brand-500 text-white border border-edge">{a}</span>) : <span className="text-[12.5px] text-sub">No major allergens</span>}</div></div>
            <div className="mt-3 flex flex-wrap gap-1.5">{sel.m.veg && <span className="chip bg-leaf-300 border border-edge"><Leaf size={11} />Veg</span>}{sel.jain && <span className="chip bg-leaf-100 border border-edge">Jain on request</span>}{sel.p > 25 && <span className="chip bg-sky2-300 border border-edge"><Flame size={11} />High protein</span>}</div>
          </div>
          <Card title="Allergen safety" sub="How the system uses this">
            {['Guest profile allergies (from the app) flag on POS and KOT in red', 'Kitchen must tap “allergy checked” before the ticket can be bumped', 'Dish page in the app shows the full label and allergen chips', 'Recipe edits re-compute the label automatically'].map((t) => <div key={t} className="flex gap-2 py-1 text-[13px]"><Check size={15} className="text-leaf-500 mt-0.5 shrink-0" />{t}</div>)}
            <div className="mt-2 flex items-center gap-2 text-[12px] text-sub"><TrendingUp size={13} />{data.filter((d) => d.al.length === 0).length} dishes are allergen-free · {data.filter((d) => d.jain).length} Jain-friendly</div>
          </Card>
        </div>
      </div>
    </div>
  )
}

export const QuadIcon = ({ q }: { q: Quad }) => { const I = QM[q].icon; return <I size={14} /> }
