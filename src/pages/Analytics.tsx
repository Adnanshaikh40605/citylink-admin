import { useEffect, useState } from 'react';
import { api } from '../api';
import { ErrorState, LoadingState, PageHeader } from '../components/ui';

type AnalyticsPayload = {
  generatedAt: string;
  timezone: string;
  source: string;
  reportingDelay?: string;
  range?: { key: string; from: string; to: string };
  geography?: { available: boolean; note: string };
  definitions: Record<string, string>;
  totals: {
    registeredUsers: number;
    newRegistrations7d: number;
    newRegistrations30d: number;
    dau?: number;
    wau?: number;
    mau?: number;
    eventsInRange?: number;
    contentViews: number;
    publishedShows: number;
    publishedNews: number;
    publishedDailyUpdates: number;
    adImpressions: number;
    adClicks: number;
    adCtr: number;
    videoStarts?: number;
    dailyUpdateOpens?: number;
    shares?: number;
    appOpens?: number;
    logins?: number;
    signUps?: number;
  };
  events?: Array<{ name: string; count: number }>;
  topContent: Array<{
    id: string;
    title: string;
    category: string;
    views: number;
    youtubeViews: number | null;
  }>;
};

const RANGES = [
  { key: 'today', label: 'Today' },
  { key: '7d', label: 'Last 7 days' },
  { key: '28d', label: 'Last 28 days' },
  { key: '30d', label: 'Last 30 days' },
] as const;

export function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [range, setRange] = useState<(typeof RANGES)[number]['key']>('30d');
  const [category, setCategory] = useState('');

  useEffect(() => {
    let alive = true;
    setData(null);
    setError(null);
    const query = new URLSearchParams({ range });
    if (category) query.set('category', category);
    api<AnalyticsPayload>(`/admin/analytics?${query}`)
      .then((res) => {
        if (alive) setData(res);
      })
      .catch((err: Error) => {
        if (alive) setError(err.message);
      });
    return () => {
      alive = false;
    };
  }, [range, category]);

  if (error) return <ErrorState message={error} />;
  if (!data) return <LoadingState message="Loading analytics…" />;

  const cards = [
    { label: 'Registered users', value: data.totals.registeredUsers },
    { label: 'DAU', value: data.totals.dau ?? 0 },
    { label: 'WAU', value: data.totals.wau ?? 0 },
    { label: 'MAU', value: data.totals.mau ?? 0 },
    { label: 'New (7 days)', value: data.totals.newRegistrations7d },
    { label: 'New (30 days)', value: data.totals.newRegistrations30d },
    { label: 'Events in range', value: data.totals.eventsInRange ?? 0 },
    { label: 'App opens', value: data.totals.appOpens ?? 0 },
    { label: 'Logins', value: data.totals.logins ?? 0 },
    { label: 'Sign ups', value: data.totals.signUps ?? 0 },
    { label: 'Video starts', value: data.totals.videoStarts ?? 0 },
    { label: 'Daily update opens', value: data.totals.dailyUpdateOpens ?? 0 },
    { label: 'Shares', value: data.totals.shares ?? 0 },
    { label: 'Show views (in-app)', value: data.totals.contentViews },
    { label: 'Ad impressions', value: data.totals.adImpressions },
    { label: 'Ad clicks', value: data.totals.adClicks },
    { label: 'Ad CTR %', value: data.totals.adCtr },
  ];

  return (
    <>
      <PageHeader
        title="Analytics"
        subtitle="Live database metrics from City Link API + mobile AnalyticsEvent stream. Firebase/GA4 is not connected — figures are server-side only."
      />
      <div className="toolbar">
        {RANGES.map((item) => (
          <button
            key={item.key}
            type="button"
            className={range === item.key ? 'btn' : 'btn secondary'}
            onClick={() => setRange(item.key)}
          >
            {item.label}
          </button>
        ))}
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          style={{ maxWidth: 180 }}
        >
          <option value="">All categories</option>
          <option value="EVENTS">Events</option>
          <option value="PODCAST">Podcast</option>
          <option value="FILMS">Films</option>
          <option value="EDUCATION">Education</option>
        </select>
      </div>
      <p className="muted" style={{ marginTop: 0 }}>
        Source: {data.source}. Last updated:{' '}
        {new Date(data.generatedAt).toLocaleString()} ({data.timezone}).
        {data.reportingDelay ? ` ${data.reportingDelay}` : ''}
        {data.range
          ? ` Range ${new Date(data.range.from).toLocaleDateString()} – ${new Date(data.range.to).toLocaleDateString()}.`
          : ''}
      </p>
      {data.geography ? (
        <p className="muted">
          Geography: {data.geography.available ? 'available' : 'unavailable'}.{' '}
          {data.geography.note}
        </p>
      ) : null}
      <div className="stats">
        {cards.map((card) => (
          <div className="card card-pad stat" key={card.label}>
            <span>{card.label}</span>
            <strong>{card.value}</strong>
          </div>
        ))}
      </div>
      <div className="card" style={{ marginTop: 16 }}>
        <table>
          <thead>
            <tr>
              <th>Top shows</th>
              <th>Category</th>
              <th>In-app views</th>
              <th>YouTube views</th>
            </tr>
          </thead>
          <tbody>
            {data.topContent.length === 0 ? (
              <tr>
                <td colSpan={4} className="muted">
                  No published shows yet.
                </td>
              </tr>
            ) : (
              data.topContent.map((row) => (
                <tr key={row.id}>
                  <td>
                    <strong>{row.title}</strong>
                    <div className="muted">{row.id}</div>
                  </td>
                  <td>{row.category}</td>
                  <td>{row.views}</td>
                  <td>{row.youtubeViews ?? 'Unavailable'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {data.events && data.events.length > 0 ? (
        <div className="card" style={{ marginTop: 16 }}>
          <table>
            <thead>
              <tr>
                <th>Event (selected range)</th>
                <th>Count</th>
              </tr>
            </thead>
            <tbody>
              {data.events.map((row) => (
                <tr key={row.name}>
                  <td>{row.name}</td>
                  <td>{row.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      <div className="card card-pad" style={{ marginTop: 16 }}>
        <h3 style={{ marginTop: 0 }}>Definitions</h3>
        <ul className="muted">
          {Object.entries(data.definitions).map(([key, value]) => (
            <li key={key}>
              <strong>{key}</strong>: {value}
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
