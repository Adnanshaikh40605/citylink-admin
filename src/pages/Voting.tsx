import { useEffect, useState, type FormEvent } from 'react';
import { api, type PollItem } from '../api';
import { EmptyState, ErrorState, LoadingState, PageHeader, Toast } from '../components/ui';

type OptionDraft = { label: string; imageUrl: string };
type FormState = {
  id?: string;
  question: string;
  description: string;
  category: 'EVENTS' | 'PODCAST' | 'FILMS' | 'EDUCATION';
  banner: string;
  status: 'DRAFT' | 'SCHEDULED' | 'ACTIVE' | 'CLOSED';
  showResultsDuring: boolean;
  startsAt: string;
  endsAt: string;
  matchId: string;
  options: OptionDraft[];
};

function localInput(date: Date) {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function emptyForm(): FormState {
  const start = new Date();
  const end = new Date(start.getTime() + 7 * 24 * 60 * 60 * 1000);
  return {
    question: '',
    description: '',
    category: 'EVENTS',
    banner: '',
    status: 'DRAFT',
    showResultsDuring: false,
    startsAt: localInput(start),
    endsAt: localInput(end),
    matchId: '',
    options: [
      { label: '', imageUrl: '' },
      { label: '', imageUrl: '' },
    ],
  };
}

export function VotingPage() {
  const [rows, setRows] = useState<PollItem[] | null>(null);
  const [summary, setSummary] = useState({ total: 0, draft: 0, scheduled: 0, active: 0, closed: 0, votes: 0 });
  const [form, setForm] = useState<FormState>(emptyForm());
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    setError(null);
    try {
      const body = await api<{ summary: typeof summary; data: PollItem[] }>('/admin/polls');
      setRows(body.data);
      setSummary(body.summary);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load polls.');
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

  function edit(item: PollItem) {
    setForm({
      id: item.id,
      question: item.question,
      description: item.description,
      category: item.category,
      banner: item.banner,
      status: item.status,
      showResultsDuring: item.showResultsDuring,
      startsAt: localInput(new Date(item.startsAt)),
      endsAt: localInput(new Date(item.endsAt)),
      matchId: item.matchId ?? '',
      options: item.options.map((option) => ({ label: option.label, imageUrl: option.imageUrl })),
    });
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    const options = form.options.map((option) => ({
      label: option.label.trim(),
      imageUrl: option.imageUrl.trim(),
    })).filter((option) => option.label);
    if (options.length < 2) {
      setToast('Add at least two options.');
      return;
    }
    setBusy(true);
    const payload = {
      question: form.question.trim(),
      description: form.description.trim(),
      category: form.category,
      banner: form.banner.trim(),
      status: form.status,
      showResultsDuring: form.showResultsDuring,
      startsAt: new Date(form.startsAt).toISOString(),
      endsAt: new Date(form.endsAt).toISOString(),
      matchId: form.matchId.trim() || null,
      options,
    };
    try {
      if (form.id) {
        await api(`/admin/polls/${form.id}`, { method: 'PATCH', body: JSON.stringify(payload) });
        setToast('Poll saved.');
      } else {
        await api('/admin/polls', { method: 'POST', body: JSON.stringify(payload) });
        setToast('Poll created.');
      }
      setForm(emptyForm());
      await load();
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Could not save poll.');
    } finally {
      setBusy(false);
    }
  }

  async function remove(item: PollItem) {
    if (!window.confirm(`Delete poll "${item.question}"?`)) return;
    await api(`/admin/polls/${item.id}`, { method: 'DELETE' });
    if (form.id === item.id) setForm(emptyForm());
    setToast('Poll deleted.');
    await load();
  }

  if (error && !rows) return <ErrorState message={error} />;

  return (
    <>
      <PageHeader
        title="Voting & Polls"
        subtitle="Polls belong to Events, Podcast, Films, or Education. A match ID shows that poll on the live match screen."
      />
      <div className="stats">
        {[
          ['Total', summary.total],
          ['Draft', summary.draft],
          ['Scheduled', summary.scheduled],
          ['Active', summary.active],
          ['Closed', summary.closed],
          ['Total votes', summary.votes],
        ].map(([label, value]) => (
          <div className="card card-pad stat" key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>
      <form className="card card-pad" onSubmit={save}>
        <div className="form-grid">
          <label className="full">
            Question
            <input value={form.question} onChange={(e) => setForm({ ...form, question: e.target.value })} required />
          </label>
          <label className="full">
            Description
            <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </label>
          <label>
            Category
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as FormState['category'] })}>
              <option value="EVENTS">Events</option>
              <option value="PODCAST">Podcast</option>
              <option value="FILMS">Films</option>
              <option value="EDUCATION">Education</option>
            </select>
          </label>
          <label>
            Status
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as FormState['status'] })}>
              <option value="DRAFT">Draft</option>
              <option value="SCHEDULED">Scheduled</option>
              <option value="ACTIVE">Active</option>
              <option value="CLOSED">Closed</option>
            </select>
          </label>
          <label>
            Starts
            <input type="datetime-local" value={form.startsAt} onChange={(e) => setForm({ ...form, startsAt: e.target.value })} required />
          </label>
          <label>
            Ends
            <input type="datetime-local" value={form.endsAt} onChange={(e) => setForm({ ...form, endsAt: e.target.value })} required />
          </label>
          <label>
            Banner URL
            <input value={form.banner} onChange={(e) => setForm({ ...form, banner: e.target.value })} />
          </label>
          <label>
            Match ID (optional)
            <input value={form.matchId} onChange={(e) => setForm({ ...form, matchId: e.target.value })} placeholder="Shows on that live match" />
          </label>
          <label className="full">
            <input type="checkbox" checked={form.showResultsDuring} onChange={(e) => setForm({ ...form, showResultsDuring: e.target.checked })} /> Show results while voting is open
          </label>
          {form.options.map((option, index) => (
            <label key={index} className="full">
              Option {index + 1}
              <input
                value={option.label}
                onChange={(e) => {
                  const options = [...form.options];
                  options[index] = { ...option, label: e.target.value };
                  setForm({ ...form, options });
                }}
                required={index < 2}
              />
            </label>
          ))}
        </div>
        <div className="row-actions" style={{ marginTop: 12 }}>
          <button
            type="button"
            className="btn secondary"
            onClick={() => setForm({ ...form, options: [...form.options, { label: '', imageUrl: '' }] })}
            disabled={form.options.length >= 8}
          >
            Add option
          </button>
          <button className="btn" disabled={busy}>{form.id ? 'Save poll' : 'Create poll'}</button>
          {form.id ? <button type="button" className="btn secondary" onClick={() => setForm(emptyForm())}>Cancel</button> : null}
        </div>
      </form>
      {!rows ? <LoadingState /> : rows.length === 0 ? <EmptyState message="No polls yet." /> : (
        <div className="card" style={{ marginTop: 16 }}>
          <table>
            <thead>
              <tr>
                <th>Question</th>
                <th>Category</th>
                <th>Status</th>
                <th>Votes</th>
                <th>Result</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((item) => (
                <tr key={item.id}>
                  <td>{item.question}</td>
                  <td>{item.category}</td>
                  <td>{item.status}</td>
                  <td>{item.totalVotes}</td>
                  <td>{item.winner ?? '-'}</td>
                  <td className="row-actions">
                    <button type="button" className="btn secondary" onClick={() => edit(item)}>Edit</button>
                    <button type="button" className="btn secondary" onClick={() => void remove(item)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {toast ? <Toast message={toast} /> : null}
    </>
  );
}
