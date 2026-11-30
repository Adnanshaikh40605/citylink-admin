import { useEffect, useState } from 'react';
import { api, type AdminUser, type PageResult } from '../api';
import { useAuth } from '../auth';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  Pagination,
  StatusBadge,
  Toast,
} from '../components/ui';

type Diagnostics = {
  user: {
    id: string;
    name: string;
    nickname: string;
    username: string | null;
    status: string;
    isPublic: boolean;
    role: string;
    createdAt: string;
    hasPhoto: boolean;
  };
  diagnostics: {
    inDatabase: boolean;
    searchableInApp: boolean;
    profileReachable: boolean;
    notes: string[];
  };
};

export function UsersPage() {
  const { user: me } = useAuth();
  const [q, setQ] = useState('');
  const [status, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<PageResult<AdminUser> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [diag, setDiag] = useState<Diagnostics | null>(null);

  async function load() {
    setError(null);
    try {
      const query = new URLSearchParams({
        page: String(page),
        limit: '20',
      });
      if (q.trim()) query.set('q', q.trim());
      if (status) query.set('status', status);
      const res = await api<PageResult<AdminUser>>(`/admin/users?${query}`);
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load users.');
    }
  }

  useEffect(() => {
    void load();
  }, [page, status]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2500);
    return () => window.clearTimeout(t);
  }, [toast]);

  async function setStatus(user: AdminUser, status: 'active' | 'disabled') {
    if (user.id === me?.id) {
      setToast('You cannot change your own account status here.');
      return;
    }
    const label = status === 'disabled' ? 'disable' : 're-enable';
    if (
      !window.confirm(
        `Confirm ${label} for ${user.username ? `@${user.username}` : user.name}? This is recorded in the audit log.`,
      )
    ) {
      return;
    }
    try {
      await api(`/admin/users/${user.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setToast(status === 'disabled' ? 'Account suspended.' : 'Account restored.');
      await load();
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Update failed.');
    }
  }

  async function inspect(user: AdminUser) {
    try {
      const body = await api<Diagnostics>(`/admin/users/${user.id}/diagnostics`);
      setDiag(body);
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Could not load diagnostics.');
    }
  }

  return (
    <>
      <PageHeader
        title="Users"
        subtitle="Search by username or display name (partial match). Shows account ID, status and registration only — passwords, OTPs, emails, phones and chat contents are never shown."
      />

      <div className="toolbar">
        <input
          style={{ maxWidth: 320 }}
          type="text"
          placeholder="Search username or display name..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <select
          value={status}
          onChange={(e) => {
            setPage(1);
            setStatusFilter(e.target.value);
          }}
          style={{ maxWidth: 160 }}
        >
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="disabled">Suspended</option>
        </select>
        <button
          type="button"
          className="btn secondary"
          onClick={() => {
            setPage(1);
            void load();
          }}
        >
          Search
        </button>
      </div>

      {error ? <ErrorState message={error} /> : null}
      {!error && !result ? <LoadingState /> : null}
      {result && result.data.length === 0 ? (
        <EmptyState message="No users match this search." />
      ) : null}

      {result && result.data.length > 0 ? (
        <div className="card">
          <table>
            <thead>
              <tr>
                <th>Display name</th>
                <th>Account ID</th>
                <th>Username</th>
                <th>Visibility</th>
                <th>Role</th>
                <th>Status</th>
                <th>Joined</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {result.data.map((user) => (
                <tr key={user.id}>
                  <td>
                    <strong>{user.nickname || user.name}</strong>
                  </td>
                  <td
                    className="muted"
                    style={{ fontSize: 12, maxWidth: 140, wordBreak: 'break-all' }}
                  >
                    {user.id}
                  </td>
                  <td className="muted">
                    {user.username ? `@${user.username}` : '—'}
                  </td>
                  <td className="muted">
                    {user.isPublic === false ? 'Private' : 'Public'}
                  </td>
                  <td>
                    {user.role === 'ADMIN' ? (
                      <StatusBadge status="admin" />
                    ) : (
                      <span className="muted">User</span>
                    )}
                  </td>
                  <td>
                    <StatusBadge
                      status={user.status === 'active' ? 'published' : 'disabled'}
                    />
                  </td>
                  <td>{new Date(user.createdAt).toLocaleDateString()}</td>
                  <td>
                    <div className="row-actions">
                      <button
                        type="button"
                        className="btn ghost"
                        onClick={() => void inspect(user)}
                      >
                        Diagnose
                      </button>
                      {user.status === 'active' ? (
                        <button
                          type="button"
                          className="btn danger"
                          disabled={user.id === me?.id}
                          onClick={() => void setStatus(user, 'disabled')}
                        >
                          Suspend
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn secondary"
                          onClick={() => void setStatus(user, 'active')}
                        >
                          Restore
                        </button>
                      )}
                    </div>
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
      ) : null}

      {diag ? (
        <div className="card card-pad" style={{ marginTop: 16 }}>
          <div className="toolbar" style={{ justifyContent: 'space-between' }}>
            <h3 style={{ margin: 0 }}>
              Diagnostics — {diag.user.nickname || diag.user.name}
            </h3>
            <button type="button" className="btn secondary" onClick={() => setDiag(null)}>
              Close
            </button>
          </div>
          <p className="muted">
            ID {diag.user.id} · status {diag.user.status} ·{' '}
            {diag.user.username ? `@${diag.user.username}` : 'no username'} ·{' '}
            {diag.user.isPublic ? 'public' : 'private'} · photo{' '}
            {diag.user.hasPhoto ? 'yes' : 'default avatar'}
          </p>
          <ul>
            <li>
              Searchable in app:{' '}
              <strong>{diag.diagnostics.searchableInApp ? 'Yes' : 'No'}</strong>
            </li>
            <li>
              Profile reachable:{' '}
              <strong>{diag.diagnostics.profileReachable ? 'Yes' : 'No'}</strong>
            </li>
          </ul>
          <ul className="muted">
            {diag.diagnostics.notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <Toast message={toast} />
    </>
  );
}
