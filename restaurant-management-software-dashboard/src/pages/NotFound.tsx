import { Link } from 'react-router-dom'
import { Compass } from 'lucide-react'
import { Empty } from '@/components/ui'

export default function NotFound() {
  return <div className="card"><Empty icon={<Compass />} title="This page isn’t on the menu" sub="Use ⌘K / Ctrl+K to jump anywhere." action={<Link to="/" className="btn btn-primary">Back to dashboard</Link>} /></div>
}
