import { Component } from 'react';
import { Link } from 'react-router-dom';

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'An unexpected rendering error occurred.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ maxWidth: 620, margin: '64px auto', padding: '0 20px' }}>
          <div className="empty-state-card">
            <h2>Something went wrong</h2>
            <p>{this.state.message}</p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 16 }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => this.setState({ hasError: false, message: '' })}
              >
                Try Again
              </button>
              <Link to="/" className="btn btn-outline" onClick={() => this.setState({ hasError: false, message: '' })}>
                Back to Hub
              </Link>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
