import { useState } from 'react';
import { ApiError, api } from '../api';

type Props = {
  label?: string;
  value: string;
  onChange: (url: string) => void;
};

export function VideoField({
  label = 'Video file (MP4, WebM, MOV)',
  value,
  onChange,
}: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<string | null>(null);

  async function onFile(file: File | null) {
    if (!file) return;
    setBusy(true);
    setError(null);
    setProgress(`Uploading ${file.name}...`);
    try {
      const body = new FormData();
      body.append('file', file);
      const res = await api<{ url: string }>('/admin/uploads/video', {
        method: 'POST',
        body,
      });
      onChange(res.url);
      setProgress('Upload saved.');
    } catch (err) {
      setError(
        err instanceof ApiError || err instanceof Error
          ? err.message
          : 'Video upload failed.',
      );
      setProgress(null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <label className="full">
      {label}
      <div className="image-field">
        <input
          type="file"
          accept="video/mp4,video/webm,video/quicktime"
          disabled={busy}
          onChange={(e) => void onFile(e.target.files?.[0] ?? null)}
        />
        <span className="muted">
          {busy
            ? progress || 'Uploading...'
            : value
              ? value
              : 'Choose a video file. Do not paste a URL here.'}
        </span>
        {value ? (
          <button
            type="button"
            className="btn ghost"
            onClick={() => {
              onChange('');
              setProgress(null);
            }}
          >
            Remove uploaded video
          </button>
        ) : null}
        {error ? <div className="error-box">{error}</div> : null}
      </div>
    </label>
  );
}
