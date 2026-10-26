import { useEffect, useState, type FormEvent } from 'react';
import { api, type DailyUpdateItem } from '../api';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  Toast,
} from '../components/ui';

type FormState = {
  id?: string;
  title: string;
  description: string;
  contentType: 'IMAGE' | 'VIDEO';
  imageUrl: string;
  youtubeVideoId: string;
  thumbnail: string;
  published: boolean;
};

const emptyForm = (): FormState => ({
  title: '',
  description: '',
  contentType: 'IMAGE',
  imageUrl: '',
  youtubeVideoId: '',
  thumbnail: '',
  published: false,
});

export function DailyUpdatesPage() {
  const [rows, setRows] = useState<DailyUpdateItem[] | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    setError(null);
    try {
      const body = await api<{ data: DailyUpdateItem[] }>('/admin/daily-updates');
      setRows(body.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load daily updates.');
    }
  }

  useEffect(() => {
    void load();
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  function edit(item: DailyUpdateItem) {
    setForm({
      id: item.id,
      title: item.title,
      description: item.description,
      contentType: item.contentType,
      imageUrl: item.imageUrl ?? '',
      youtubeVideoId: item.youtubeVideoId ?? '',
      thumbnail: item.thumbnail,
      published: item.published,
    });
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      contentType: form.contentType,
      imageUrl: form.imageUrl.trim() || null,
      youtubeVideoId: form.youtubeVideoId.trim() || null,
      thumbnail: form.thumbnail.trim(),
      published: form.published,
    };
    try {
      if (form.id) {
        await api(`/admin/daily-updates/${form.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        setToast('Daily update saved.');
      } else {
        await api('/admin/daily-updates', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setToast('Daily update created.');
      }
      setForm(emptyForm());
      await load();
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Could not save daily update.');
    } finally {
      setBusy(false);
    }
  }

  async function remove(item: DailyUpdateItem) {
    if (!window.confirm(`Delete daily update "${item.title}"?`)) return;
    await api(`/admin/daily-updates/${item.id}`, { method: 'DELETE' });
    if (form.id === item.id) setForm(emptyForm());
    setToast('Daily update deleted.');
    await load();
  }

  async function togglePublished(item: DailyUpdateItem) {
    await api(`/admin/daily-updates/${item.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ published: !item.published }),
    });
    setToast(item.published ? 'Unpublished.' : 'Published.');
    await load();
  }

  return (
    <>
      <PageHeader
        title="Daily Updates"
        subtitle="Published items appear on the app homepage All tab. Image posts do not open a video player."
      />
      <form className="card card-pad" onSubmit={save}>
        <div className="form-grid">
          <label className="full">
            Title
            <input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
          </label>
          <label className="full">
            Description
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </label>
          <label>
            Type
            <select
              value={form.contentType}
              onChange={(e) =>
                setForm({
                  ...form,
                  contentType: e.target.value as 'IMAGE' | 'VIDEO',
                })
              }
            >
              <option value="IMAGE">Image</option>
              <option value="VIDEO">Video</option>
            </select>
          </label>
          <label>
            Thumbnail or image URL
            <input
              value={form.contentType === 'IMAGE' ? form.imageUrl : form.thumbnail}
              onChange={(e) =>
                setForm(
                  form.contentType === 'IMAGE'
                    ? { ...form, imageUrl: e.target.value, thumbnail: e.target.value }
                    : { ...form, thumbnail: e.target.value },
                )
              }
            />
          </label>
          {form.contentType === 'VIDEO' ? (
            <label className="full">
              YouTube URL or ID
              <input
                value={form.youtubeVideoId}
                onChange={(e) => setForm({ ...form, youtubeVideoId: e.target.value })}
              />
            </label>
          ) : null}
          <label className="check">
            <input
              type="checkbox"
              checked={form.published}
              onChange={(e) => setForm({ ...form, published: e.target.checked })}
            />
            Published
          </label>
        </div>
        <div className="row-actions">
          <button className="btn" type="submit" disabled={busy}>
            {busy ? 'Saving...' : form.id ? 'Save changes' : 'Create update'}
          </button>
          {form.id ? (
            <button className="btn ghost" type="button" onClick={() => setForm(emptyForm())}>
              Cancel edit
            </button>
          ) : null}
        </div>
      </form>
      {rows === null && !error ? <LoadingState message="Loading daily updates..." /> : null}
      {error ? <ErrorState message={error} /> : null}
      {rows && rows.length === 0 ? (
        <EmptyState message="No daily updates yet. Create one to show it on the All tab." />
      ) : null}
      {rows && rows.length > 0 ? (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Title</th>
                <th>Type</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((item) => (
                <tr key={item.id}>
                  <td>{item.title}</td>
                  <td>{item.contentType === 'VIDEO' ? 'Video' : 'Image'}</td>
                  <td>{item.published ? 'Published' : 'Draft'}</td>
                  <td className="row-actions">
                    <button className="btn ghost" type="button" onClick={() => edit(item)}>
                      Edit
                    </button>
                    <button className="btn ghost" type="button" onClick={() => void togglePublished(item)}>
                      {item.published ? 'Unpublish' : 'Publish'}
                    </button>
                    <button className="btn ghost" type="button" onClick={() => void remove(item)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      {toast ? <Toast message={toast} /> : null}
    </>
  );
}
