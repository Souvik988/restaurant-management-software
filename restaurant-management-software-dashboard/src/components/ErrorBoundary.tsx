import { Component, type ReactNode } from 'react'
import { RotateCw } from 'lucide-react'

/** A crash on one screen must never blank the whole app. Shows a plain message with a retry. */
export default class ErrorBoundary extends Component<{ children: ReactNode; resetKey?: string }, { error: Error | null }> {
  state = { error: null as Error | null }
  static getDerivedStateFromError(error: Error) { return { error } }
  componentDidUpdate(prev: { resetKey?: string }) { if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null }) }
  componentDidCatch(error: Error) { console.error('Screen crashed:', error) }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="card p-10 text-center max-w-lg mx-auto mt-16" role="alert">
        <h2 className="font-display font-bold text-[22px]">This screen hit a problem</h2>
        <p className="text-sub text-[14px] mt-2">Nothing was lost. Your other screens still work. Try again, or open a different page from the menu.</p>
        <button className="btn btn-primary mt-5" onClick={() => this.setState({ error: null })}><RotateCw size={15} />Try again</button>
      </div>
    )
  }
}
