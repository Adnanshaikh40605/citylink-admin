import { useEffect, useState } from 'react';
import { api, type PageResult } from '../api';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  Pagination,
} from '../components/ui';

type AuditRow = {
  id: string;
  actorId: string;
  action: string;
  entityType: string;
  entityId: string | null;
  summary: string;
  createdAt: string;
};

export function AuditLogsPage() {
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<PageResult<AuditRow> | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    setError(null);
    const query = new URLSearchParams({ page: String(page), limit: '30' });
    api<PageResult<AuditRow>>(`/admin/audit-logs?${query}`)
      .then((res) => {
        if (alive) setResult(res);
      })
      .catch((err: Error) => {
        if (alive) setError(err.message);
      });
    return () => {
      alive = false;
    };
  }, [page]);

  if (error) return <ErrorState message={error} />;
  if (!result) return <LoadingState message="Loading audit history…" />;

  return (
    <>
      <PageHeader
        title="Audit history"
        subtitle="Create, edit, publish, pause, unpublish, suspend and delete actions by admin accounts. Passwords, OTPs and message bodies are never logged."
      />
      {result.data.length === 0 ? (
        <EmptyState message="No audited admin actions yet." />
      ) : (
        <div className="card">
          <table>
            <thead>
              <tr>
                <th>When (UTC)</th>
                <th>Action</th>
                <th>Entity</th>
                <th>Summary</th>
                <th>Actor</th>
              </tr>
            </thead>
            <tbody>
              {result.data.map((row) => (
                <tr key={row.id}>
                  <td className="muted">
                    {new Date(row.createdAt).toLocaleString()}
                  </td>
                  <td>
                    <strong>{row.action}</strong>
                  </td>
                  <td className="muted">
                    {row.entityType}
                    {row.entityId ? (
                      <div style={{ fontSize: 12, wordBreak: 'break-all' }}>
                        {row.entityId}
                      </div>
                    ) : null}
                  </td>
                  <td>{row.summary || '—'}</td>
                  <td className="muted" style={{ fontSize: 12, wordBreak: 'break-all' }}>
                    {row.actorId}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pagination
            page={result.page}
            total={result.total}
            limit={result.limit}
            onPage={setPage}
          />
        </div>
      )}
    </>
  );
}
