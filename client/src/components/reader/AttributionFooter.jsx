export function AttributionFooter({ attribution }) {
  if (!attribution) return null;
  return (
    <footer className="attribution-footer">
      <span>
        Nguồn học liệu: <strong>{attribution.sourceName}</strong> — Tác giả:{' '}
        <strong>{attribution.author}</strong> ({attribution.license} License)
      </span>
      {attribution.sourceUrl && (
        <a href={attribution.sourceUrl} target="_blank" rel="noopener noreferrer">
          Xem kho tài liệu gốc →
        </a>
      )}
    </footer>
  );
}
