import { Component } from 'react';
import { Link } from 'react-router-dom';
import { tr } from '../../config/i18n.js';
import { useLearningStore } from '../../store/useLearningStore.js';

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'An unexpected rendering error occurred.' };
  }

  componentDidUpdate(prevProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, message: '' });
    }
  }

  render() {
    if (this.state.hasError) {
      const lang = useLearningStore.getState().uiLang || 'en';
      const t = (key) => tr(lang, key);
      return (
        <div style={{ maxWidth: 620, margin: '64px auto', padding: '0 20px' }}>
          <div className="empty-state-card">
            <h2>{t('errorTitle')}</h2>
            <p>{this.state.message}</p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 16 }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => this.setState({ hasError: false, message: '' })}
              >
                {t('retry')}
              </button>
              <Link to="/" className="btn btn-outline" onClick={() => this.setState({ hasError: false, message: '' })}>
                {t('backToHub')}
              </Link>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
