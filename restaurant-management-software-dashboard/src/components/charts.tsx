import type { ReactNode } from 'react'
import { compact } from '@/lib/utils'

export const C = {
  green: 'rgb(var(--b500))', green2: '#FFC93C', green3: '#8FD0DA', red: '#17110E', red2: '#E5487F', amber: '#E8A33D', gold: '#FFC93C', leaf: '#3E8B3A', plum: '#E5487F', sky: '#2B8FA6', ink: '#17110E',
  grid: 'rgb(var(--line))', axis: 'rgb(var(--faint))',
}
export const axisProps = { tickLine: false, axisLine: false, tick: { fill: 'rgb(var(--faint))', fontSize: 11 } } as const
export const gridProps = { stroke: 'rgb(var(--line))', strokeDasharray: '0', vertical: false } as const
export const palette = ['rgb(var(--b500))', '#E8A33D', '#2B8FA6', '#3E8B3A', '#E5487F', '#6D4AE0', '#FF8A5B']

type P = { active?: boolean; payload?: { name: string; value: number; color?: string; stroke?: string; fill?: string; dataKey?: string }[]; label?: ReactNode; fmt?: (v: number) => string }
export function Tip({ active, payload, label, fmt = compact }: P) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl bg-surface text-ink border-[1.5px] border-edge px-3.5 py-3 shadow-card text-[12px] min-w-[170px]">
      <div className="text-[11px] uppercase tracking-[.08em] font-bold text-faint mb-2">{label}</div>
      {payload.map((p) => (
        <div key={p.dataKey ?? p.name} className="flex items-center gap-2 py-[3px]">
          <span className="w-2.5 h-2.5 rounded-[3px]" style={{ background: p.color ?? p.stroke ?? p.fill }} />
          <span className="flex-1 text-sub">{p.name}</span>
          <span className="font-bold num">{fmt(p.value)}</span>
        </div>
      ))}
    </div>
  )
}

export function Legend({ items }: { items: { label: string; color: string; dash?: boolean }[] }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-sub">
      {items.map((i) => (
        <span key={i.label} className="flex items-center gap-1.5">
          {i.dash ? <span className="w-3.5 border-t-2 border-dashed" style={{ borderColor: i.color }} /> : <span className="w-2.5 h-2.5 rounded-[3px]" style={{ background: i.color }} />}
          {i.label}
        </span>
      ))}
    </div>
  )
}
