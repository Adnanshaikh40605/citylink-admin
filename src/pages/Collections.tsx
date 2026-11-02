import { useEffect, useState, type FormEvent } from 'react';
import { api, type CollectionItem } from '../api';
import { EmptyState, ErrorState, LoadingState, PageHeader, Toast } from '../components/ui';
import { ImageField } from '../components/ImageField';

type FormState = {
  id?: string;
  title: string;
  description: string;
  thumbnail: string;
  category: CollectionItem['category'];
  published: boolean;
};

const emptyForm = (): FormState => ({
  title: '',
  description: '',
  thumbnail: '',
  category: 'EVENTS',
  published: false,
});

export function CollectionsPage() {
  const [rows, setRows] = useState<CollectionItem[] | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    setError(null);
    try {
      const body = await api<{ data: CollectionItem[] }>('/admin/collections');
      setRows(body.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load collections.');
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

  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      thumbnail: form.thumbnail.trim(),
      category: form.category,
      published: form.published,
    };
    try {
      if (form.id) {
        await api(`/admin/collections/${form.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        setToast('Collection saved.');
      } else {
        await api('/admin/collections', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setToast('Collection created.');
      }
      setForm(emptyForm());
      await load();
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Could not save collection.');
    } finally {
      setBusy(false);
    }
  }

  async function remove(item: CollectionItem) {
    if (!window.confirm(`Delete collection "${item.title}"? Videos stay in the category.`)) return;
    await api(`/admin/collections/${item.id}`, { method: 'DELETE' });
    if (form.id === item.id) setForm(emptyForm());
    setToast('Collection deleted.');
    await load();
  }

  return (
    <>
      <PageHeader
        title="Collections"
        subtitle="Shows and series inside Events, Podcasts, Films, and Education. Assign videos from Videos and Shows."
      />
      <form className="card card-pad" onSubmit={save}>
        <div className="form-grid">
          <label>
            Title
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </label>
          <label>
            Category
            <select
              value={form.category}
              onChange={(e) =>
                setForm({ ...form, category: e.target.value as FormState['category'] })
              }
            >
              <option value="EVENTS">Events</option>
              <option value="PODCAST">Podcast</option>
              <option value="FILMS">Films</option>
              <option value="EDUCATION">Education</option>
            </select>
          </label>
          <label className="full">
            Description
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </label>
          <ImageField
            label="Collection thumbnail"
            value={form.thumbnail}
            onChange={(thumbnail) => setForm({ ...form, thumbnail })}
          />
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
            {busy ? 'Saving...' : form.id ? 'Save changes' : 'Create collection'}
          </button>
          {form.id ? (
            <button className="btn ghost" type="button" onClick={() => setForm(emptyForm())}>
              Cancel edit
            </button>
          ) : null}
        </div>
      </form>
      {rows === null && !error ? <LoadingState message="Loading collections..." /> : null}
      {error ? <ErrorState message={error} /> : null}
      {rows && rows.length === 0 ? (
        <EmptyState message="No collections yet." />
      ) : null}
      {rows && rows.length > 0 ? (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Title</th>
                <th>Category</th>
                <th>Videos</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((item) => (
                <tr key={item.id}>
                  <td>{item.title}</td>
                  <td>{item.category}</td>
                  <td>{item.videoCount ?? 0}</td>
                  <td>{item.published ? 'Published' : 'Draft'}</td>
                  <td className="row-actions">
                    <button
                      className="btn ghost"
                      type="button"
                      onClick={() =>
                        setForm({
                          id: item.id,
                          title: item.title,
                          description: item.description,
                          thumbnail: item.thumbnail,
                          category: item.category,
                          published: item.published,
                        })
                      }
                    >
                      Edit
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
