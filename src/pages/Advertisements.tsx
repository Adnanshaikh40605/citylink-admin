import { useEffect, useState, type FormEvent } from 'react';
import {
  api,
  type AdPlacement,
  type AdStatus,
  type AdvertisementItem,
  type PageResult,
} from '../api';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  Modal,
  PageHeader,
  Pagination,
  StatusBadge,
  Toast,
  fromLocalInput,
  toLocalInput,
} from '../components/ui';
import { ImageField } from '../components/ImageField';

type FormState = {
  id?: string;
  name: string;
  advertiser: string;
  imageUrl: string;
  headline: string;
  description: string;
  destinationUrl: string;
  placement: AdPlacement;
  status: AdStatus;
  priority: number;
  startsAt: string;
  endsAt: string;
};

const emptyForm = (): FormState => ({
  name: '',
  advertiser: '',
  imageUrl: '',
  headline: '',
  description: '',
  destinationUrl: '',
  placement: 'home',
  status: 'DRAFT',
  priority: 0,
  startsAt: '',
  endsAt: '',
});

export function AdvertisementsPage() {
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<PageResult<AdvertisementItem> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [form, setForm] = useState<FormState | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    setError(null);
    try {
      const query = new URLSearchParams({
        page: String(page),
        limit: '20',
      });
      const res = await api<PageResult<AdvertisementItem>>(`/admin/ads?${query}`);
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load advertisements.');
    }
  }

  useEffect(() => {
    void load();
  }, [page]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2500);
    return () => window.clearTimeout(t);
  }, [toast]);

  function openEdit(item: AdvertisementItem) {
    setForm({
      id: item.id,
      name: item.name,
      advertiser: item.advertiser,
      imageUrl: item.imageUrl,
      headline: item.headline,
      description: item.description,
      destinationUrl: item.destinationUrl,
      placement: item.placement,
      status: item.status,
      priority: item.priority,
      startsAt: toLocalInput(item.startsAt),
      endsAt: toLocalInput(item.endsAt),
    });
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!form) return;
    setBusy(true);
    try {
      const body = {
        name: form.name.trim(),
        advertiser: form.advertiser.trim(),
        imageUrl: form.imageUrl.trim(),
        headline: form.headline.trim(),
        description: form.description.trim(),
        destinationUrl: form.destinationUrl.trim(),
        placement: form.placement,
        status: form.status,
        priority: Number(form.priority) || 0,
        startsAt: form.startsAt ? fromLocalInput(form.startsAt) : null,
        endsAt: form.endsAt ? fromLocalInput(form.endsAt) : null,
      };
      if (form.id) {
        await api(`/admin/ads/${form.id}`, {
          method: 'PATCH',
          body: JSON.stringify(body),
        });
        setToast('Advertisement saved.');
      } else {
        await api('/admin/ads', {
          method: 'POST',
          body: JSON.stringify(body),
        });
        setToast('Advertisement created.');
      }
      setForm(null);
      await load();
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Could not save advertisement.');
    } finally {
      setBusy(false);
    }
  }

  async function remove(item: AdvertisementItem) {
    if (!window.confirm(`Delete advertisement "${item.name}"?`)) return;
    await api(`/admin/ads/${item.id}`, { method: 'DELETE' });
    if (form?.id === item.id) setForm(null);
    setToast('Advertisement deleted.');
    await load();
  }

  if (error && !result) return <ErrorState message={error} />;
  if (!result) return <LoadingState message="Loading advertisements…" />;

  return (
    <>
      <PageHeader
        title="Advertisements"
        subtitle="Rectangular creatives that replace the Live Now promo banner on home, live, and news."
        actions={
          <button type="button" className="btn" onClick={() => setForm(emptyForm())}>
            New advertisement
          </button>
        }
      />

      {result.data.length === 0 ? (
        <EmptyState message="No advertisements yet. Create one to show on the app." />
      ) : (
        <div className="card">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Placement</th>
                <th>Status</th>
                <th>Priority</th>
                <th>Stats</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {result.data.map((item) => (
                <tr key={item.id}>
                  <td>
                    <strong>{item.name}</strong>
                    {item.advertiser ? (
                      <div className="muted">{item.advertiser}</div>
                    ) : null}
                    {item.headline ? (
                      <div className="muted">{item.headline}</div>
                    ) : null}
                  </td>
                  <td>{item.placement}</td>
                  <td>
                    <StatusBadge status={item.status} />
                  </td>
                  <td>{item.priority}</td>
                  <td>
                    {item.impressions} imp / {item.clicks} clk
                    {item.impressions > 0 ? (
                      <div className="muted">
                        CTR{' '}
                        {((item.clicks / item.impressions) * 100).toFixed(2)}%
                      </div>
                    ) : (
                      <div className="muted">CTR n/a</div>
                    )}
                  </td>
                  <td>
                    <div className="row-actions">
                      <button
                        type="button"
                        className="btn secondary"
                        onClick={() => openEdit(item)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn ghost"
                        onClick={() => void remove(item)}
                      >
                        Delete
                      </button>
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
      )}

      {form ? (
        <Modal
          title={form.id ? 'Edit advertisement' : 'New advertisement'}
          onClose={() => setForm(null)}
        >
          <form onSubmit={save}>
            <div className="form-grid">
              <label>
                Name
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </label>
              <label>
                Advertiser
                <input
                  value={form.advertiser}
                  onChange={(e) => setForm({ ...form, advertiser: e.target.value })}
                />
              </label>
              <ImageField
                label="Creative image"
                value={form.imageUrl}
                onChange={(imageUrl) => setForm({ ...form, imageUrl })}
              />
              <label className="full">
                Headline
                <input
                  value={form.headline}
                  onChange={(e) => setForm({ ...form, headline: e.target.value })}
                />
              </label>
              <label className="full">
                Description
                <textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </label>
              <label className="full">
                Destination URL
                <input
                  type="url"
                  placeholder="https://"
                  value={form.destinationUrl}
                  onChange={(e) =>
                    setForm({ ...form, destinationUrl: e.target.value })
                  }
                />
              </label>
              <label>
                Placement
                <select
                  value={form.placement}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      placement: e.target.value as AdPlacement,
                    })
                  }
                >
                  <option value="home">Home</option>
                  <option value="live">Live</option>
                  <option value="news">News</option>
                  <option value="match">Match</option>
                  <option value="profile">Profile</option>
                </select>
              </label>
              <label>
                Status
                <select
                  value={form.status}
                  onChange={(e) =>
                    setForm({ ...form, status: e.target.value as AdStatus })
                  }
                >
                  <option value="DRAFT">Draft</option>
                  <option value="SCHEDULED">Scheduled</option>
                  <option value="ACTIVE">Active</option>
                  <option value="PAUSED">Paused</option>
                  <option value="EXPIRED">Expired</option>
                </select>
              </label>
              <label>
                Starts
                <input
                  type="datetime-local"
                  value={form.startsAt}
                  onChange={(e) => setForm({ ...form, startsAt: e.target.value })}
                />
              </label>
              <label>
                Ends
                <input
                  type="datetime-local"
                  value={form.endsAt}
                  onChange={(e) => setForm({ ...form, endsAt: e.target.value })}
                />
              </label>
              <label>
                Priority
                <input
                  type="number"
                  value={form.priority}
                  onChange={(e) =>
                    setForm({ ...form, priority: Number(e.target.value) || 0 })
                  }
                />
              </label>
              {(form.imageUrl || form.headline) && (
                <div className="full">
                  <div className="muted" style={{ marginBottom: 8 }}>
                    Preview
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'stretch',
                      borderRadius: 8,
                      overflow: 'hidden',
                      border: '1px solid var(--border, #ddd)',
                      minHeight: 78,
                      background: '#f4f1ea',
                    }}
                  >
                    {form.imageUrl ? (
                      <img
                        src={form.imageUrl}
                        alt=""
                        style={{
                          width: 120,
                          objectFit: 'cover',
                          display: 'block',
                        }}
                      />
                    ) : null}
                    <div style={{ padding: '10px 12px', flex: 1 }}>
                      {form.headline ? (
                        <strong style={{ display: 'block' }}>{form.headline}</strong>
                      ) : (
                        <span className="muted">No headline</span>
                      )}
                      {form.description ? (
                        <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>
                          {form.description}
                        </div>
                      ) : null}
                    </div>
                  </div>
                </div>
              )}
            </div>
            <div className="modal-actions">
              <button
                type="button"
                className="btn secondary"
                onClick={() => setForm(null)}
              >
                Cancel
              </button>
              <button className="btn" type="submit" disabled={busy || !form.imageUrl.trim()}>
                {busy ? 'Saving...' : 'Save'}
              </button>
            </div>
          </form>
        </Modal>
      ) : null}

      <Toast message={toast} />
    </>
  );
}
