import { useEffect, useState, type FormEvent } from 'react';
import { api, type DailyUpdateItem } from '../api';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  Toast,
} from '../components/ui';
import { ImageField } from '../components/ImageField';
import { VideoField } from '../components/VideoField';

type FormState = {
  id?: string;
  title: string;
  description: string;
  contentType: 'IMAGE' | 'VIDEO';
  videoSource: 'YOUTUBE' | 'UPLOAD';
  imageUrl: string;
  youtubeVideoId: string;
  videoFileUrl: string;
  thumbnail: string;
  featured: boolean;
  published: boolean;
  sourceType: string;
  sourceId: string;
};

const emptyForm = (): FormState => ({
  title: '',
  description: '',
  contentType: 'IMAGE',
  videoSource: 'YOUTUBE',
  imageUrl: '',
  youtubeVideoId: '',
  videoFileUrl: '',
  thumbnail: '',
  featured: false,
  published: false,
  sourceType: '',
  sourceId: '',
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
      videoSource: item.videoSource ?? 'YOUTUBE',
      imageUrl: item.imageUrl ?? '',
      youtubeVideoId: item.youtubeVideoId ?? '',
      videoFileUrl: item.videoFileUrl ?? '',
      thumbnail: item.thumbnail,
      featured: item.featured,
      published: item.published,
      sourceType: item.sourceType ?? '',
      sourceId: item.sourceId ?? '',
    });
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    const linkedType = form.sourceType.trim();
    const linkedId = form.sourceId.trim();
    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      contentType: form.contentType,
      videoSource: form.contentType === 'VIDEO' ? form.videoSource : 'YOUTUBE',
      imageUrl: form.contentType === 'IMAGE' ? form.imageUrl.trim() || form.thumbnail.trim() || null : null,
      youtubeVideoId:
        form.contentType === 'VIDEO' && form.videoSource === 'YOUTUBE'
          ? form.youtubeVideoId.trim() || null
          : null,
      videoFileUrl:
        form.contentType === 'VIDEO' && form.videoSource === 'UPLOAD'
          ? form.videoFileUrl.trim() || null
          : null,
      thumbnail: form.thumbnail.trim() || form.imageUrl.trim(),
      featured: form.featured,
      published: form.published,
      sourceType: linkedType && linkedId ? linkedType : null,
      sourceId: linkedType && linkedId ? linkedId : null,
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
        subtitle="Standalone updates for the app All tab. Image-only updates (no link) stay non-clickable in the app. Set Link to original + content ID to open that destination on tap. Videos without a link open the in-app player."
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
          {form.contentType === 'IMAGE' ? (
            <ImageField
              label="Photo"
              value={form.imageUrl || form.thumbnail}
              onChange={(url) => setForm({ ...form, imageUrl: url, thumbnail: url })}
            />
          ) : (
            <>
              <label>
                Video source
                <select
                  value={form.videoSource}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      videoSource: e.target.value as 'YOUTUBE' | 'UPLOAD',
                    })
                  }
                >
                  <option value="YOUTUBE">YouTube</option>
                  <option value="UPLOAD">Choose video file</option>
                </select>
              </label>
              {form.videoSource === 'YOUTUBE' ? (
                <label className="full">
                  YouTube URL or ID
                  <input
                    value={form.youtubeVideoId}
                    onChange={(e) => setForm({ ...form, youtubeVideoId: e.target.value })}
                  />
                </label>
              ) : (
                <VideoField
                  value={form.videoFileUrl}
                  onChange={(videoFileUrl) => setForm({ ...form, videoFileUrl })}
                />
              )}
              <ImageField
                label="Video thumbnail"
                value={form.thumbnail}
                onChange={(thumbnail) => setForm({ ...form, thumbnail })}
              />
            </>
          )}
          <label>
            Link to original (optional)
            <select
              value={form.sourceType}
              onChange={(e) => setForm({ ...form, sourceType: e.target.value })}
            >
              <option value="">None (image/video detail only)</option>
              <option value="TOURNAMENT">Tournament</option>
              <option value="MATCH">Match</option>
              <option value="NEWS">News</option>
              <option value="SHOW">Show / Video</option>
              <option value="PODCAST">Podcast</option>
              <option value="FILMS">Films</option>
              <option value="EVENTS">Events</option>
              <option value="EDUCATION">Education</option>
            </select>
          </label>
          <label>
            Original content ID
            <input
              value={form.sourceId}
              onChange={(e) => setForm({ ...form, sourceId: e.target.value })}
              placeholder={form.sourceType ? 'Paste the content ID' : 'Select a type first'}
              disabled={!form.sourceType}
            />
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={form.featured}
              onChange={(e) => setForm({ ...form, featured: e.target.checked })}
            />
            Featured
          </label>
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
                <th>Source</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((item) => (
                <tr key={item.id}>
                  <td>{item.title}</td>
                  <td>{item.contentType === 'VIDEO' ? 'Video' : 'Image'}</td>
                  <td>{item.sourceType ? `${item.sourceType}` : 'Standalone'}</td>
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
