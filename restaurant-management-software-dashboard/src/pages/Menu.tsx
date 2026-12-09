import { useMemo, useState } from 'react'
import { CartesianGrid, ReferenceArea, ReferenceLine, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis, Cell } from 'recharts'
import { Plus, Upload, RefreshCw, Star, Tractor, Puzzle, Dog, Sparkles, ArrowUpRight, Layers, Calculator, ChefHat, Info, Copy, Clock3, Globe2 } from 'lucide-react'
import { PageHeader, Card, Badge, Segmented, SearchBox, Stat, Toggle, Drawer, Field, toast, DishTile } from '@/components/ui'
import { axisProps, gridProps } from '@/components/charts'
import { menu as seed, categories, modifiers, recipes, ingredients, type MenuItem } from '@/data/mock'
import { cn, rupee, pct } from '@/lib/utils'

/* ═════════════════════════ Menu & Catalog ═════════════════════════ */
export function MenuCatalog() {
  const [list, setList] = useState(seed)
  const [cat, setCat] = useState('All')
  const [q, setQ] = useState('')
  const [tab, setTab] = useState('Items')
  const [edit, setEdit] = useState<MenuItem | null>(null)
  const rows = list.filter((m) => (cat === 'All' || m.cat === cat) && m.name.toLowerCase().includes(q.toLowerCase()))
  const set = (id: string, patch: Partial<MenuItem>) => setList((l) => l.map((m) => (m.id === id ? { ...m, ...patch } : m)))

  return (
    <div>
      <PageHeader eyebrow="Menu" title="Menu & Catalog" sub="One master menu for dine-in, takeaway, Swiggy, Zomato, own app and website. Change a price or 86 a dish once — it syncs everywhere."
        actions={<><button className="btn btn-outline"><Upload size={15} />Import Excel</button><button className="btn btn-outline" onClick={() => toast('Menu synced to 5 channels')}><RefreshCw size={15} />Sync channels</button><button className="btn btn-primary" onClick={() => setEdit(seed[0])}><Plus size={15} />Add item</button></>}>
        <Segmented value={tab} onChange={setTab} options={['Items', 'Modifiers & Add-ons', 'Combos', 'Channel pricing', 'Schedules']} />
      </PageHeader>

      {tab === 'Items' && <>
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-5">
          <Stat label="Live items" value={list.filter((m) => m.available).length} hint={`of ${list.length}`} /><Stat label="86’d now" value={list.filter((m) => !m.available).length} tone="chili" hint="auto from stock" />
          <Stat label="Avg food cost" value={pct((list.reduce((a, m) => a + m.cost / m.price, 0) / list.length) * 100)} tone="saffron" /><Stat label="Channels in sync" value="5/5" hint="2 min ago" tone="sky" /><Stat label="Avg rating" value="4.4★" tone="plum" />
        </div>
        <Card pad={false}>
          <div className="flex flex-wrap items-center gap-3 p-4 border-b border-line">
            <SearchBox value={q} onChange={setQ} placeholder="Search menu…" className="w-64" />
            <div className="flex gap-1.5 flex-wrap">{['All', ...categories].map((c) => <button key={c} onClick={() => setCat(c)} className={cn('h-8 px-3 rounded-full text-[12.5px] border transition', cat === c ? 'bg-ink text-bg border-ink' : 'border-line text-sub hover:text-ink')}>{c}</button>)}</div>
          </div>
          <div className="overflow-x-auto">
            <table className="tbl w-full">
              <thead><tr><th>Item</th><th>Category</th><th>Station</th><th className="!text-right">Price</th><th className="!text-right">Plate cost</th><th>Food cost</th><th>Online</th><th>In stock</th><th /></tr></thead>
              <tbody>{rows.map((m) => {
                const fc = (m.cost / m.price) * 100
                return (
                  <tr key={m.id}>
                    <td><div className="flex items-center gap-3"><DishTile id={m.id} name={m.name} hue={m.hue} size={38} /><div><div className="flex items-center gap-1.5 font-medium"><span className={m.veg ? 'veg' : 'nonveg'} />{m.name}</div><div className="flex gap-1 mt-0.5">{m.tags.map((t) => <Badge key={t} tone={t === 'Bestseller' ? 'red' : t === 'Signature' ? 'green' : 'amber'} className="h-5 text-[10.5px]">{t}</Badge>)}<span className="text-[11px] text-faint">{m.rating}★ · {m.prep}m</span></div></div></div></td>
                    <td className="text-sub">{m.cat}</td><td><Badge>{m.station}</Badge></td>
                    <td className="text-right font-semibold num">{rupee(m.price)}</td><td className="text-right num text-sub">{rupee(m.cost)}</td>
                    <td><div className="flex items-center gap-2 w-28"><div className="flex-1 h-1.5 rounded-full bg-sunken overflow-hidden"><div className={cn('h-full', fc > 38 ? 'bg-chili-500' : fc > 32 ? 'bg-saffron-400' : 'bg-brand-500')} style={{ width: `${fc * 2}%` }} /></div><span className={cn('text-[12px] num font-medium', fc > 38 && 'text-chili-600')}>{fc.toFixed(0)}%</span></div></td>
                    <td><Toggle size="sm" on={m.online} onChange={(v) => set(m.id, { online: v })} /></td>
                    <td><Toggle size="sm" on={m.available} onChange={(v) => { set(m.id, { available: v }); toast(v ? `${m.name} back on` : `${m.name} 86’d on all channels`, v ? 'ok' : 'hot') }} /></td>
                    <td><button className="btn btn-ghost btn-sm" onClick={() => setEdit(m)}>Edit</button></td>
                  </tr>
                )
              })}</tbody>
            </table>
          </div>
        </Card>
      </>}

      {tab === 'Modifiers & Add-ons' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">{modifiers.map((g) => (
          <Card key={g.group} title={g.group} sub={`${g.type} select · ${g.required ? 'required' : 'optional'} · used by 14 items`} action={<button className="btn btn-ghost btn-sm">Edit</button>}>
            <div className="flex flex-wrap gap-2">{g.options.map((o) => <span key={o} className="chip h-8 px-3 bg-sunken border border-line text-[12.5px]">{o}</span>)}</div>
          </Card>))}
        </div>
      )}

      {tab === 'Combos' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">{[['Bengali Thali Feast', ['Kosha Mangsho', 'Laccha Paratha', 'Jeera Rice', 'Mishti Doi'], 899, 1066], ['Biryani Party Pack (4)', ['Kolkata Mutton Biryani ×2', 'Chicken Dum Biryani ×2', 'Raita'], 1699, 1956], ['Date Night', ['Paneer Tikka', 'Butter Chicken', 'Garlic Naan ×2', 'Gondhoraj Mojito ×2'], 1599, 1893], ['Office Lunch Box', ['Dal Makhani', 'Jeera Rice', 'Butter Naan', 'Gulab Jamun'], 349, 456]].map(([n, it, p, w]) => (
          <Card key={n as string} title={n as string} sub={`Save ${rupee((w as number) - (p as number))} · ${(((w as number) - (p as number)) / (w as number) * 100).toFixed(0)}% off à la carte`}>
            <ul className="text-[13px] text-sub space-y-1 mb-4">{(it as string[]).map((x) => <li key={x}>• {x}</li>)}</ul>
            <div className="flex items-center justify-between"><span className="text-[20px] font-semibold num">{rupee(p as number)} <span className="text-[13px] text-faint line-through font-normal">{rupee(w as number)}</span></span><Badge tone="green">Live</Badge></div>
          </Card>))}
        </div>
      )}

      {tab === 'Channel pricing' && (
        <Card pad={false} title="Price by channel" sub="Aggregator mark-up offsets commission · own app keeps base price">
          <table className="tbl w-full"><thead><tr><th>Item</th><th className="!text-right">Dine-in</th><th className="!text-right">Takeaway</th><th className="!text-right">Swiggy (+12%)</th><th className="!text-right">Zomato (+12%)</th><th className="!text-right">Own app</th></tr></thead>
            <tbody>{seed.slice(0, 14).map((m) => <tr key={m.id}><td className="font-medium">{m.name}</td><td className="text-right num">{rupee(m.price)}</td><td className="text-right num">{rupee(m.price)}</td><td className="text-right num">{rupee(Math.round(m.price * 1.12 / 5) * 5)}</td><td className="text-right num">{rupee(Math.round(m.price * 1.12 / 5) * 5)}</td><td className="text-right num text-brand-700 dark:text-brand-300 font-semibold">{rupee(m.price)}</td></tr>)}</tbody>
          </table>
        </Card>
      )}

      {tab === 'Schedules' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">{[['Breakfast', '08:00–11:30', 'Cafe outlets only'], ['Lunch thali', '12:00–15:30', 'Mon–Fri'], ['Happy hours (Bar)', '17:00–20:00', 'Daily'], ['Late-night menu', '23:00–02:00', 'Delivery only, Fri–Sat'], ['Winter specials', '1 Dec–15 Feb', 'Nolen gur, Shorshe Ilish'], ['Pujo menu', '9–13 Oct', 'Ended']].map(([n, t, d]) => (
          <Card key={n} title={n} sub={d} action={<Toggle on={d !== 'Ended'} />}><div className="flex items-center gap-2 text-[13px] text-sub"><Clock3 size={14} />{t}</div></Card>))}
        </div>
      )}

      <Drawer open={!!edit} onClose={() => setEdit(null)} title={edit?.name ?? 'New item'} sub="Changes publish to all enabled channels" width={560}
        footer={<><button className="btn btn-ghost" onClick={() => setEdit(null)}>Cancel</button><button className="btn btn-primary" onClick={() => { setEdit(null); toast('Item saved & synced') }}>Save & sync</button></>}>
        {edit && <div className="space-y-4">
          <div className="flex items-center gap-4"><DishTile id={edit.id} name={edit.name} hue={edit.hue} size={72} /><button className="btn btn-outline btn-sm"><Upload size={13} />Upload photo</button><button className="btn btn-ghost btn-sm"><Sparkles size={13} />AI description</button></div>
          <div className="grid grid-cols-2 gap-3"><Field label="Name"><input className="input" defaultValue={edit.name} /></Field><Field label="Short code"><input className="input" defaultValue={edit.name.split(' ').map((w) => w[0]).join('')} /></Field></div>
          <Field label="Description (shown online)"><textarea className="input h-16 py-2" defaultValue="Slow-cooked in house masala, finished with cream and kasuri methi." /></Field>
          <div className="grid grid-cols-3 gap-3"><Field label="Base price"><input className="input" defaultValue={edit.price} /></Field><Field label="GST"><select className="input"><option>5% (restaurant)</option><option>18% (bar/hotel)</option></select></Field><Field label="HSN/SAC"><input className="input" defaultValue="996331" /></Field></div>
          <div className="grid grid-cols-3 gap-3"><Field label="Category"><select className="input" defaultValue={edit.cat}>{categories.map((c) => <option key={c}>{c}</option>)}</select></Field><Field label="KOT station"><select className="input" defaultValue={edit.station}>{['Tandoor', 'Curry', 'Wok', 'Grill', 'Cold', 'Bar', 'Pastry'].map((c) => <option key={c}>{c}</option>)}</select></Field><Field label="Prep time"><input className="input" defaultValue={`${edit.prep} min`} /></Field></div>
          <Field label="Dietary & tags"><div className="flex flex-wrap gap-2">{['Veg', 'Non-veg', 'Egg', 'Jain option', 'Gluten-free', 'Contains nuts', 'Spicy', 'Bestseller', 'Chef special'].map((t) => <button key={t} className="h-8 px-3 rounded-lg border border-line text-[12.5px] hover:bg-sunken">{t}</button>)}</div></Field>
          <Field label="Available on"><div className="grid grid-cols-3 gap-2">{['Dine-in', 'Takeaway', 'Swiggy', 'Zomato', 'Own App', 'Website'].map((c) => <label key={c} className="flex items-center gap-2 h-9 px-3 rounded-lg border border-line text-[12.5px]"><input type="checkbox" defaultChecked className="accent-brand-600" />{c}</label>)}</div></Field>
        </div>}
      </Drawer>
    </div>
  )
}

/* ═════════════════════════ Recipes & Costing ═════════════════════════ */
export function Recipes() {
  const withRecipe = seed.filter((m) => recipes[m.id])
  const [sel, setSel] = useState(withRecipe[0])
  const [yieldPct, setYield] = useState(92)
  if (!sel) return <div className="card p-10 text-center text-sub">No recipes yet. Add ingredients to a dish to see its plate cost here.</div>
  const lines = (recipes[sel.id] ?? []).map((l) => {
    const ing = ingredients.find((i) => i.name === l.ing)
    const unitCost = l.unit === 'g' ? (ing?.cost ?? 0) : ing?.cost ?? 0
    return { ...l, unitCost, cost: l.qty * unitCost }
  })
  const raw = lines.reduce((a, l) => a + l.cost, 0)
  const plate = raw / (yieldPct / 100) + 6
  const fc = (plate / sel.price) * 100
  const ideal = Math.ceil(plate / 0.3 / 5) * 5
  return (
    <div>
      <PageHeader eyebrow="Menu" title="Recipes & Costing" sub="Multi-stage recipes (prep → sub-recipe → dish) that auto-deduct stock per sale and keep plate cost live as purchase prices move."
        actions={<><button className="btn btn-outline"><Copy size={15} />Duplicate</button><button className="btn btn-primary"><Plus size={15} />New recipe</button></>} />
      <div className="grid grid-cols-1 xl:grid-cols-[300px_1fr] gap-5">
        <Card pad={false} title="Dishes" sub={`${withRecipe.length} costed · ${seed.length - withRecipe.length} need recipes`}>
          <div className="px-2 pb-2 max-h-[640px] overflow-y-auto">
            {seed.map((m) => (
              <button key={m.id} disabled={!recipes[m.id]} onClick={() => setSel(m)} className={cn('w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left disabled:opacity-45', sel.id === m.id ? 'bg-brand-50 dark:bg-brand-900/40' : 'hover:bg-sunken')}>
                <DishTile id={m.id} name={m.name} hue={m.hue} size={32} /><span className="flex-1 min-w-0 text-[13px] truncate">{m.name}</span>{recipes[m.id] ? <span className="text-[11.5px] num text-sub">{((m.cost / m.price) * 100).toFixed(0)}%</span> : <Badge className="h-5 text-[10px]">add</Badge>}
              </button>
            ))}
          </div>
        </Card>
        <div className="space-y-5">
          <div className="card p-5 flex flex-wrap items-center gap-5">
            <DishTile id={sel.id} name={sel.name} hue={sel.hue} size={64} />
            <div className="flex-1 min-w-[200px]"><div className="font-display text-[22px] font-semibold">{sel.name}</div><div className="text-[12.5px] text-sub">{sel.cat} · {sel.station} station · yields 1 portion · {sel.prep} min</div></div>
            {[['Plate cost', rupee(plate, true)], ['Selling price', rupee(sel.price)], ['Food cost', pct(fc)], ['Margin', rupee(sel.price - plate)]].map(([l, v], i) => (
              <div key={l} className="text-right"><div className="text-[11.5px] text-faint">{l}</div><div className={cn('text-[20px] font-semibold num', i === 2 && (fc > 32 ? 'text-chili-600' : 'text-brand-600'))}>{v}</div></div>
            ))}
          </div>
          <Card title="Bill of materials" sub="Costs pull from the latest GRN price (FIFO)" action={<button className="btn btn-outline btn-sm"><Plus size={13} />Ingredient</button>} pad={false}>
            <table className="tbl w-full">
              <thead><tr><th>Ingredient</th><th>Stage</th><th className="!text-right">Qty</th><th className="!text-right">Unit cost</th><th className="!text-right">Line cost</th><th>Share</th></tr></thead>
              <tbody>{lines.map((l, i) => (
                <tr key={l.ing}><td className="font-medium">{l.ing}</td><td><Badge tone={i === 1 ? 'violet' : 'gray'}>{i === 1 ? 'Sub-recipe' : 'Raw'}</Badge></td><td className="text-right num">{l.qty} {l.unit}</td><td className="text-right num text-sub">{rupee(l.unitCost)}/{l.unit}</td><td className="text-right num font-semibold">{rupee(l.cost, true)}</td>
                  <td><div className="w-28 h-1.5 rounded-full bg-sunken overflow-hidden"><div className="h-full bg-brand-500" style={{ width: `${(l.cost / raw) * 100}%` }} /></div></td></tr>
              ))}
                <tr><td className="text-sub">Garnish, oil & spices (standard)</td><td /><td /><td /><td className="text-right num">₹6.00</td><td /></tr>
              </tbody>
            </table>
          </Card>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <Card title="Yield & waste" sub="Trim loss, cooking loss, portion variance">
              <div className="flex items-center gap-4"><input type="range" min={70} max={100} value={yieldPct} onChange={(e) => setYield(+e.target.value)} className="flex-1 accent-brand-600" /><span className="text-[18px] font-semibold num w-14 text-right">{yieldPct}%</span></div>
              <p className="text-[12.5px] text-sub mt-3">At {yieldPct}% yield the true plate cost is <b className="text-ink">{rupee(plate, true)}</b>. Each 1% of yield is worth ≈ <b className="text-ink">{rupee((raw / 100) * sel.sold * 30 / 9)}</b>/month at current volume.</p>
            </Card>
            <Card title="Price guidance" sub="Target food cost 30%">
              <div className="flex items-end gap-4"><div><div className="text-[11.5px] text-faint">Ideal price</div><div className="text-[26px] font-semibold num">{rupee(ideal)}</div></div><div className="pb-1 text-[12.5px] text-sub">current {rupee(sel.price)} · {ideal > sel.price ? <span className="text-chili-600">under-priced by {rupee(ideal - sel.price)}</span> : <span className="text-brand-600">healthy</span>}</div></div>
              <div className="mt-3 flex gap-2 text-[12px]"><Badge tone="blue"><Info size={11} />Competitor avg ₹{Math.round(sel.price * 1.06)}</Badge><Badge tone="violet"><ChefHat size={11} />Portion 320g</Badge></div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
