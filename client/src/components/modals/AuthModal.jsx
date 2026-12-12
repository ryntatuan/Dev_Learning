import { useEffect, useState } from 'react';
import { LogIn, X } from 'lucide-react';
import { isCloudEnabled } from '../../config/supabase.js';
import { useAuthStore } from '../../store/useAuthStore.js';
import { useT } from '../../config/i18n.js';

export function AuthModal({ open, onClose }) {
  const { t } = useT();
  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const authError = useAuthStore((s) => s.authError);
  const signInWithGoogle = useAuthStore((s) => s.signInWithGoogle);
  const signInWithEmail = useAuthStore((s) => s.signInWithEmail);
  const signUpWithEmail = useAuthStore((s) => s.signUpWithEmail);

  useEffect(() => {
    if (!open) return;
    setMsg('');
    useAuthStore.setState({ authError: null });
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMsg('');
    try {
      if (mode === 'login') {
        await signInWithEmail(email, password);
        onClose();
      } else {
        await signUpWithEmail(email, password, name);
        setMsg(t('authSignupSuccess'));
      }
    } catch (err) {
      setMsg(err.message || t('authFailed'));
    } finally {
      setBusy(false);
    }
  };

  const displayError = msg || authError;

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => e.target === e.currentTarget && onClose()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="modal-card" style={{ maxWidth: 440 }}>
        <div className="modal-header">
          <strong id="auth-modal-title">{mode === 'login' ? t('authTitleSignIn') : t('authTitleSignUp')}</strong>
          <button type="button" className="icon-btn" aria-label={t('closeLabel')} onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="modal-body">
          {!isCloudEnabled ? (
            <div className="empty-state-card">
              <h4>{t('guestMode')}</h4>
              <p>{t('authNotConfigured')}</p>
            </div>
          ) : (
            <>
              <button
                type="button"
                className="btn btn-outline"
                style={{ width: '100%', justifyContent: 'center', marginBottom: 14 }}
                onClick={signInWithGoogle}
              >
                <LogIn size={15} /> {t('authContinueGoogle')}
              </button>

              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {mode === 'signup' && (
                  <input
                    className="auth-input"
                    type="text"
                    placeholder={t('authDisplayName')}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                )}
                <input
                  className="auth-input"
                  type="email"
                  placeholder={t('authEmail')}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
                <input
                  className="auth-input"
                  type="password"
                  placeholder={t('authPasswordHint')}
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                {displayError && <div className="badge-muted" style={{ color: 'var(--warning)' }}>{displayError}</div>}
                <button type="submit" className="btn btn-primary" style={{ justifyContent: 'center' }} disabled={busy}>
                  {busy ? '...' : mode === 'login' ? t('signIn') : t('authTitleSignUp')}
                </button>
              </form>

              <div style={{ marginTop: 12, textAlign: 'center', fontSize: '0.84rem' }}>
                {mode === 'login' ? (
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => setMode('signup')}>
                    {t('authSwitchToSignUp')}
                  </button>
                ) : (
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => setMode('login')}>
                    {t('authSwitchToSignIn')}
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
