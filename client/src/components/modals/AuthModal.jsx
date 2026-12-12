import { useState } from 'react';
import { LogIn, X } from 'lucide-react';
import { isCloudEnabled } from '../../config/supabase.js';
import { useAuthStore } from '../../store/useAuthStore.js';

export function AuthModal({ open, onClose }) {
  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const signInWithGoogle = useAuthStore((s) => s.signInWithGoogle);
  const signInWithEmail = useAuthStore((s) => s.signInWithEmail);
  const signUpWithEmail = useAuthStore((s) => s.signUpWithEmail);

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
        setMsg('Đăng ký thành công! Kiểm tra email xác nhận hoặc đăng nhập ngay.');
      }
    } catch (err) {
      setMsg(err.message || 'Lỗi xác thực.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()} role="dialog" aria-modal="true">
      <div className="modal-card" style={{ maxWidth: 440 }}>
        <div className="modal-header">
          <strong>{mode === 'login' ? 'Đăng nhập Dev Learning Hub' : 'Tạo tài khoản mới'}</strong>
          <button type="button" className="icon-btn" aria-label="Đóng" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="modal-body">
          {!isCloudEnabled ? (
            <div className="empty-state-card">
              <h4>Đang chạy ở chế độ Local Guest</h4>
              <p>
                Chưa cấu hình <code>VITE_SUPABASE_URL</code> &amp; <code>VITE_SUPABASE_ANON_KEY</code>. Bạn vẫn học đầy đủ mọi khóa, bài tập và Quiz với dữ liệu lưu trên trình duyệt này.
              </p>
            </div>
          ) : (
            <>
              <button
                type="button"
                className="btn btn-outline"
                style={{ width: '100%', justifyContent: 'center', marginBottom: 14 }}
                onClick={signInWithGoogle}
              >
                <LogIn size={15} /> Tiếp tục với Google
              </button>

              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {mode === 'signup' && (
                  <input
                    className="auth-input"
                    type="text"
                    placeholder="Tên hiển thị"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                )}
                <input
                  className="auth-input"
                  type="email"
                  placeholder="Email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
                <input
                  className="auth-input"
                  type="password"
                  placeholder="Mật khẩu (>= 6 ký tự)"
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                {msg && <div className="badge-muted" style={{ color: 'var(--warning)' }}>{msg}</div>}
                <button type="submit" className="btn btn-primary" style={{ justifyContent: 'center' }} disabled={busy}>
                  {busy ? 'Đang xử lý...' : mode === 'login' ? 'Đăng nhập' : 'Đăng ký'}
                </button>
              </form>

              <div style={{ marginTop: 12, textAlign: 'center', fontSize: '0.84rem' }}>
                {mode === 'login' ? (
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => setMode('signup')}>
                    Chưa có tài khoản? Đăng ký ngay
                  </button>
                ) : (
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => setMode('login')}>
                    Đã có tài khoản? Đăng nhập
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
