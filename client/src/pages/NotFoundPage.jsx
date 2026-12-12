import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div style={{ maxWidth: 560, margin: '80px auto', padding: '0 20px' }}>
      <div className="empty-state-card">
        <h1>404 — Không tìm thấy trang</h1>
        <p>Khóa học hoặc bài học bạn đang mở không tồn tại hoặc chưa được xuất bản.</p>
        <Link to="/" className="btn btn-primary" style={{ marginTop: 12 }}>
          ← Quay về Trung tâm Khóa học
        </Link>
      </div>
    </div>
  );
}
