import React from 'react'
import ReactDOM from 'react-dom/client'
import './polyfill'
import App from './App'
import { installBrowserStub } from './api'
import './styles.css'

// If we're not running inside Electron (preload didn't set
// `window.skillset`), drop in a no-op stub so the UI still paints.
installBrowserStub()

class RootErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { error: Error | null }
> {
  state = { error: null as Error | null }
  static getDerivedStateFromError(error: Error) {
    return { error }
  }
  componentDidCatch(error: Error) {
    // eslint-disable-next-line no-console
    console.error('[Skillset] render error:', error)
  }
  render() {
    if (this.state.error) {
      return (
        <div style={{ padding: 24, color: '#e4e4e7', background: '#18181b', fontFamily: 'SF Mono, monospace', fontSize: 12, height: '100vh', overflow: 'auto' }}>
          <div style={{ fontWeight: 600, marginBottom: 8 }}>Skillset crashed during render</div>
          <pre style={{ whiteSpace: 'pre-wrap' }}>{String(this.state.error?.stack || this.state.error)}</pre>
        </div>
      )
    }
    return this.props.children
  }
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <RootErrorBoundary>
      <App />
    </RootErrorBoundary>
  </React.StrictMode>
)
