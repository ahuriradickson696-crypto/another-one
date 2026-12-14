import { Component, type ErrorInfo, type ReactNode } from 'react';

type Props = { children: ReactNode; resetKey?: string };
type State = { error: Error | null };

/**
 * Stops one broken page from blanking the whole site: the header, footer and menus keep
 * working and the visitor gets a way back. Resets itself when the route (resetKey) changes.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Page error:', error, info.componentStack);
  }

  componentDidUpdate(prev: Props) {
    if (this.state.error && prev.resetKey !== this.props.resetKey) this.setState({ error: null });
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <section className="section-pad" role="alert" style={{ textAlign: 'center', padding: '96px 24px' }}>
        <h1 style={{ color: '#2b0e46', marginBottom: 12 }}>Something went wrong on this page</h1>
        <p style={{ color: '#5a4b6b', maxWidth: 560, margin: '0 auto 28px', lineHeight: 1.6 }}>
          Please try again. If the problem continues, contact us at{' '}
          <a href="mailto:info@aviu.ac.ug">info@aviu.ac.ug</a>.
        </p>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
          <button type="button" className="button button-primary" onClick={() => window.location.reload()}>
            Reload page
          </button>
          <a className="button button-secondary" href="/">
            Go to the home page
          </a>
        </div>
      </section>
    );
  }
}
