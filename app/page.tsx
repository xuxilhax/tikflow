'use client';
import { useEffect, useState } from 'react';

type Tab = 'home' | 'follow' | 'live' | 'compare' | 'saved';
const fmt = (n: number) => n.toLocaleString('en-US');
const clean = (s: string) => s.replace(/^@/, '').trim();

function useLocal<T>(key: string, initial: T): [T, (v: T) => void] {
  const [v, setV] = useState<T>(initial);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) setV(JSON.parse(raw));
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const set = (nv: T) => {
    setV(nv);
    try {
      localStorage.setItem(key, JSON.stringify(nv));
    } catch {}
  };
  return [v, set];
}

async function getJSON(url: string) {
  const res = await fetch(url);
  const data = await res.json();
  if (!res.ok || data.available === false) throw new Error(data.error || 'couldnt_fetch_right_now_try_again');
  return data;
}

function Loading({ label }: { label: string }) {
  return (
    <div>
      <p>{label}</p>
      <div className="bar"><div style={{ width: '70%' }} /></div>
      <div className="skeleton" />
      <div className="skeleton" />
      <div className="skeleton" style={{ width: '60%' }} />
    </div>
  );
}

export default function Home() {
  const [tab, setTab] = useState<Tab>('home');
  const [saved, setSaved] = useLocal<any[]>('tikflow-saved', []);
  const [myName, setMyName] = useLocal<string>('tikflow-my-name', '');
  const [myBefore, setMyBefore] = useLocal<number>('tikflow-my-before', 0);
  const [followed, setFollowed] = useLocal<string[]>('tikflow-followed', []);
  const [history, setHistory] = useLocal<any[]>('tikflow-history', []);

  const [user, setUser] = useState('');
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [videoUrl, setVideoUrl] = useState('');
  const [video, setVideo] = useState<any>(null);
  const [videoLoading, setVideoLoading] = useState(false);
  const [videoError, setVideoError] = useState('');

  const [live, setLive] = useState<any>(null);
  const [liveLoading, setLiveLoading] = useState(false);
  const [liveError, setLiveError] = useState('');

  const [aName, setAName] = useState('');
  const [bName, setBName] = useState('');
  const [compare, setCompare] = useState<any>(null);
  const [compareLoading, setCompareLoading] = useState(false);
  const [compareError, setCompareError] = useState('');

  const [followName, setFollowName] = useState('');
  const [board, setBoard] = useState<any>(null);
  const [boardLoading, setBoardLoading] = useState(false);
  const [boardError, setBoardError] = useState('');
  const [verify, setVerify] = useState<any>(null);
  const [verifyLoading, setVerifyLoading] = useState(false);

  // Viral Radar — the hero feature: one tap, one detailed report.
  const [radarInput, setRadarInput] = useState('');
  const [radar, setRadar] = useState<any>(null);
  const [radarLoading, setRadarLoading] = useState(false);
  const [radarError, setRadarError] = useState('');
  const [copied, setCopied] = useState('');

  async function runRadar(raw?: string) {
    const input = (raw ?? radarInput).trim();
    if (!input) return;
    setRadarInput(input);
    setRadarLoading(true); setRadarError(''); setRadar(null); setCopied('');
    try {
      const isVideo = /tiktok\.com\//.test(input);
      const qs = isVideo
        ? `url=${encodeURIComponent(input)}`
        : `username=${encodeURIComponent(clean(input))}`;
      const data = await getJSON(`/api/radar?${qs}`);
      setRadar(data);
      const entry = { username: data.profile.username, followers: data.profile.followers, score: data.score, at: data.profile.fetchedAt };
      const prev = history.filter((h: any) => h.username !== data.profile.username);
      setHistory([entry, ...prev].slice(0, 20));
    } catch {
      setRadarError('Report aayena. Naam/link check garnus, feri try garnus. Kunai number banaiyeko chhaina.');
    } finally {
      setRadarLoading(false);
    }
  }

  async function copyText(label: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(label);
    } catch {
      setCopied('');
    }
  }

  async function analyse(u?: string) {
    const name = clean(u || user);
    if (!name) return;
    setLoading(true); setError(''); setReport(null);
    try {
      const data = await getJSON(`/api/profile?username=${encodeURIComponent(name)}`);
      setReport(data);
      const entry = { username: data.profile.username, followers: data.profile.followers, score: data.score, at: data.profile.fetchedAt };
      const prev = history.filter((h: any) => h.username !== data.profile.username);
      setHistory([entry, ...prev].slice(0, 20));
    } catch (e: any) {
      setError('Couldn’t fetch right now. TikTok may be blocking the check — try again in a minute. No numbers were invented.');
    } finally {
      setLoading(false);
    }
  }

  async function checkVideo() {
    if (!videoUrl.trim()) return;
    setVideoLoading(true); setVideoError(''); setVideo(null);
    try {
      setVideo(await getJSON(`/api/video?url=${encodeURIComponent(videoUrl.trim())}`));
    } catch {
      setVideoError('Couldn’t fetch that video right now. Check the link is a public TikTok video and try again.');
    } finally {
      setVideoLoading(false);
    }
  }

  async function loadLive() {
    setLiveLoading(true); setLiveError('');
    try {
      setLive(await getJSON('/api/nepal-live'));
    } catch {
      setLiveError('Couldn’t fetch the Nepal board right now. Try again in a minute.');
    } finally {
      setLiveLoading(false);
    }
  }

  async function loadBoard() {
    setBoardLoading(true); setBoardError('');
    try {
      setBoard(await getJSON('/api/follow-board'));
    } catch {
      setBoardError('Couldn’t fetch the Follow board right now. Try again in a minute.');
    } finally {
      setBoardLoading(false);
    }
  }

  async function joinFollow() {
    const name = clean(followName || myName);
    if (!name) return;
    setBoardLoading(true); setBoardError('');
    try {
      const data = await getJSON('/api/follow-board');
      setBoard(data);
      const res = await fetch('/api/follow-board', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: name }) });
      const joined = await res.json();
      if (!res.ok || joined.available === false) throw new Error('join_failed');
      setMyName(joined.joined.username);
      setMyBefore(joined.joined.followersAtJoin);
      alert(`You joined as @${joined.joined.username} with ${fmt(joined.joined.followersAtJoin)} followers. Follow people on the board, then tap “Check my followers now”.`);
    } catch {
      setBoardError('That TikTok account could not be verified. Check the name and try again.');
    } finally {
      setBoardLoading(false);
    }
  }

  async function verifyFollowers() {
    if (!myName) return;
    setVerifyLoading(true);
    try {
      setVerify(await getJSON(`/api/verify?username=${encodeURIComponent(myName)}&before=${myBefore}`));
    } catch {
      setVerify({ error: 'Couldn’t check right now. Try again in a minute.' });
    } finally {
      setVerifyLoading(false);
    }
  }

  async function doCompare() {
    if (!clean(aName) || !clean(bName)) return;
    setCompareLoading(true); setCompareError(''); setCompare(null);
    try {
      setCompare(await getJSON(`/api/compare?a=${encodeURIComponent(clean(aName))}&b=${encodeURIComponent(clean(bName))}`));
    } catch {
      setCompareError('Couldn’t fetch one or both accounts right now. Try again in a minute.');
    } finally {
      setCompareLoading(false);
    }
  }

  useEffect(() => { if (tab === 'live' && !live) loadLive(); if (tab === 'follow' && !board) loadBoard(); }, [tab]); // eslint-disable-line

  // Home tap-chips use today's real Nepal board, so ranks never go stale.
  useEffect(() => {
    fetch('/api/nepal-live')
      .then((r) => r.json())
      .then((d) => { if (d.available !== false && d.daily?.length) setLive(d); })
      .catch(() => {});
  }, []);

  const prevCheck = report ? history.filter((h: any) => h.username === report.profile.username)[1] : null;
  const measured = report && prevCheck ? report.profile.followers - prevCheck.followers : null;

  return (
    <div>
      <div className="topbar">
        <div className="logo">Tik<span>Flow</span></div>
        <div><span className="live-dot" />LIVE in Nepal</div>
      </div>
      <div className="wrap">
        {tab === 'home' && (
          <div className="fadein">
            <div className="hero">
              <h1>🔥 Viral Radar Nepal</h1>
              <p>1 tap garnus. Full report paunus.<br />Tap once. Get your full TikTok report.</p>
              <div className="chips"><span className="chip">Real numbers only</span><span className="chip">No password</span><span className="chip">Free</span><span className="chip">🇳🇵 Nepal</span></div>
            </div>
            <div className="card radar-card">
              <h2>Tap garnus — Report paunus</h2>
              <p>Afno TikTok @ lekhnus, wa video link paste garnus. Score, Nepal LIVE rank, best post time, copy caption — sabai eutai report ma.</p>
              <input type="text" placeholder="@yourname  wa  video link" value={radarInput} onChange={(e) => setRadarInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && runRadar()} />
              <button className="btn radar-btn" onClick={() => runRadar()} disabled={radarLoading}>{radarLoading ? 'Report bandai chha…' : '🔥 Report paunus — Free'}</button>
              <p className="small">Type nagari tap garnus — Nepal top creators{live?.daily?.length ? ` (aaja ko board, ${live.liveNow} LIVE now)` : ''}:</p>
              <div className="chips">
                {live?.daily?.length ? live.daily.slice(0, 3).map((c: any) => (
                  <button key={c.username} className="chip tap" onClick={() => runRadar(c.username)}>🇳🇵 #{c.rank} @{c.username}{c.live ? ' 🔴 LIVE' : ''}</button>
                )) : (<>
                  <button className="chip tap" onClick={() => runRadar('sajinatamang.1')}>🇳🇵 @sajinatamang.1</button>
                  <button className="chip tap" onClick={() => runRadar('ravichandthakuri42')}>🇳🇵 @ravichandthakuri42</button>
                </>)}
                <button className="chip tap" onClick={() => runRadar('tiktok')}>@tiktok — big example</button>
                <button className="chip tap" onClick={() => runRadar('https://www.tiktok.com/@davidteathercodes/video/7106686413101468970')}>▶ Video example</button>
              </div>
              {radarLoading && <Loading label="TikTok, Nepal LIVE, Instagram, YouTube — sabai check hudai chha…" />}
              {radarError && <div className="err">{radarError}</div>}
              {radar && (
                <div className="fadein">
                  <div className="row">
                    <div className="avatar">{radar.profile.avatar ? <img src={radar.profile.avatar} alt="" referrerPolicy="no-referrer" /> : radar.profile.username[0].toUpperCase()}</div>
                    <div><b style={{ fontSize: 22 }}>@{radar.profile.username}</b>{radar.profile.verified ? ' ✓' : ''}{radar.profile.isLiveNow ? ' 🔴 LIVE' : ''}<br /><span className="small">{radar.profile.nickname} — {radar.profile.bio}</span><br /><span className="small">{radar.insights.level} · {radar.insights.levelNp} · Account age {fmt(radar.profile.accountAgeDays)} days{radar.profile.isSeller ? ' · 🛍 TikTok Shop seller' : ''}{radar.profile.privateAccount ? ' · Private' : ''}</span></div>
                  </div>
                  <div className="stats">
                    <div className="stat"><b>{fmt(radar.profile.followers)}</b><span>Followers</span></div>
                    <div className="stat"><b>{fmt(radar.profile.following)}</b><span>Following</span></div>
                    <div className="stat"><b>{fmt(radar.profile.likes)}</b><span>Likes</span></div>
                    <div className="stat"><b>{fmt(radar.profile.videos)}</b><span>Videos</span></div>
                  </div>
                  <div className="stats">
                    <div className="stat"><b>{fmt(radar.insights.avgLikes)}</b><span>Avg likes/video</span></div>
                    <div className="stat"><b>{radar.insights.engagementPct}%</b><span>Engagement</span></div>
                    <div className="stat"><b>{radar.insights.videosPerMonth}</b><span>Videos/month</span></div>
                    <div className="stat"><b>{fmt(radar.profile.diggCount)}</b><span>Videos liked</span></div>
                  </div>
                  <div className="score">
                    <div className="ring">{radar.score}</div>
                    <div><b style={{ fontSize: 22 }}>Viral Score {radar.score} / 100 — Grade {radar.grade}</b><br /><span className="small">Real numbers bata estimate. Official TikTok score hoina.</span></div>
                  </div>
                  {radar.breakdown.map((b: any) => (
                    <div key={b.label}><div style={{ display: 'flex', justifyContent: 'space-between' }}><span>{b.label}</span><span>{b.points} / {b.max}</span></div><div className="bar"><div style={{ width: `${(b.points / b.max) * 100}%` }} /></div><div className="small">{b.why}</div></div>
                  ))}
                  <p><b>30 din estimate:</b> karib {fmt(radar.estimate30d.followers)} followers. <span className="small">{radar.estimate30d.basis}</span></p>
                  <h3>Ke garnus — fix list</h3>
                  <ul>{radar.suggestions.map((s: string, i: number) => <li key={i}>{s}</li>)}</ul>

                  {radar.video && radar.videoAnalysis && (
                    <div>
                      <h3>🎬 Video deep-check</h3>
                      {radar.video.cover && <img className="cover" src={radar.video.cover} alt="" referrerPolicy="no-referrer" />}
                      <p><b>@{radar.video.author}</b> — {radar.video.caption}</p>
                      <div className="stats">
                        <div className="stat"><b>{fmt(radar.video.plays)}</b><span>Views</span></div>
                        <div className="stat"><b>{fmt(radar.video.likes)}</b><span>Likes</span></div>
                        <div className="stat"><b>{fmt(radar.video.comments)}</b><span>Comments</span></div>
                        <div className="stat"><b>{fmt(radar.video.shares)}</b><span>Shares</span></div>
                        <div className="stat"><b>{fmt(radar.video.saves)}</b><span>Saves</span></div>
                        <div className="stat"><b>{fmt(radar.video.reposts)}</b><span>Reposts</span></div>
                      </div>
                      <div className="score">
                        <div className="ring">{radar.videoAnalysis.viralScore}</div>
                        <div><b style={{ fontSize: 20 }}>{radar.videoAnalysis.viralLabel}</b><br /><span className="small">Engagement {radar.videoAnalysis.engagementPct}% · Like {radar.videoAnalysis.likePct}% · Save {radar.videoAnalysis.savePct}% · Share {radar.videoAnalysis.sharePct}% · {fmt(radar.videoAnalysis.viewsPerDay)} views/day · {radar.videoAnalysis.ageDays} days old</span></div>
                      </div>
                      <p className="small">🎵 {radar.video.sound}{radar.video.musicAuthor ? ` — ${radar.video.musicAuthor}` : ''} · {radar.video.durationSec}s · {radar.video.width}×{radar.video.height} {radar.video.ratio}{radar.video.locationCreated ? ` · 📍 ${radar.video.locationCreated}` : ''}{radar.video.categories?.length ? ` · ${radar.video.categories.join(', ')}` : ''}{radar.video.isAigc ? ' · AI content' : ''}{radar.video.isAd ? ' · Ad' : ''} · Duet {radar.video.duetEnabled ? 'open' : 'closed'} · Stitch {radar.video.stitchEnabled ? 'open' : 'closed'}</p>
                      <ul>{radar.videoAnalysis.fixes.map((s: string, i: number) => <li key={i}>{s}</li>)}</ul>
                      <p className="small">{radar.videoAnalysis.basis}</p>
                    </div>
                  )}
                  {radar.videoStatus && !radar.videoStatus.ok && radar.videoStatus.error !== 'no_video_link' && <div className="err">Video check bhayena ({radar.videoStatus.error}). Profile report mathi chha.</div>}

                  <h3>🇳🇵 Nepal LIVE — aaja</h3>
                  {radar.nepal?.ok ? (
                    <div>
                      <p>{radar.nepal.rank ? <>Tapai <b>#{radar.nepal.rank}</b> Nepal LIVE board ma — {fmt(radar.nepal.points)} points{radar.nepal.live ? ' · 🔴 LIVE now' : ''}</> : <>Yo creator aaja ko visible Nepal top board ma chhaina ({fmt(radar.nepal.boardTotal)} creators board ma, {radar.nepal.boardLiveNow} LIVE now).</>}</p>
                      {radar.nepal.top.slice(0, 5).map((c: any) => (
                        <div className="row" key={c.username}><div className="avatar">{c.rank}</div><div style={{ flex: 1 }}><b>{c.name}</b><br /><span className="small">@{c.username} · {c.pointsText} points</span></div>{c.live && <b style={{ color: '#fe2c55' }}>🔴 LIVE</b>}<button className="btn small secondary" onClick={() => runRadar(c.username)}>Report</button></div>
                      ))}
                      <p className="small">Source: {radar.nepal.source}</p>
                    </div>
                  ) : <p className="small">Nepal board ahile aayena. Feri try garnus.</p>}

                  <h3>📸 Instagram — same @ name</h3>
                  {radar.instagram?.ok ? (
                    <div>
                      <div className="row"><div className="avatar">{radar.instagram.profilePic ? <img src={radar.instagram.profilePic} alt="" referrerPolicy="no-referrer" /> : 'IG'}</div><div><b>@{radar.instagram.username}</b>{radar.instagram.verified ? ' ✓' : ''}<br /><span className="small">{radar.instagram.fullName} — {radar.instagram.bio}</span></div></div>
                      <div className="stats"><div className="stat"><b>{fmt(radar.instagram.followers)}</b><span>IG Followers</span></div><div className="stat"><b>{fmt(radar.instagram.following)}</b><span>IG Following</span></div></div>
                      <a className="btn small secondary" href={radar.instagram.url} target="_blank" rel="noreferrer">Instagram hernus ↗</a>
                      <p className="small">Same @ name matra — eutai manchhe ho bhanne guarantee chhaina. Source: {radar.instagram.source}</p>
                    </div>
                  ) : <p className="small">Yo @ name ko public Instagram profile bhettiyena wa block bhayo.</p>}

                  <h3>▶ YouTube — Nepal viral songs ahile</h3>
                  {radar.youtube?.ok ? (
                    <div>
                      {radar.youtube.videos.map((v: any) => (
                        <div className="row" key={v.videoId}><div style={{ flex: 1 }}><a href={v.url} target="_blank" rel="noreferrer"><b>{v.title}</b></a><br /><span className="small">{v.channel} · {v.viewsText} · {v.publishedText} · {v.durationText}</span></div></div>
                      ))}
                      <p className="small">Source: {radar.youtube.source} · “{radar.youtube.query}”</p>
                    </div>
                  ) : <p className="small">YouTube ahile aayena. Feri try garnus.</p>}

                  <h3>🕐 Post garnus — best time (Nepal)</h3>
                  <div className="ok"><b>{radar.postPlan.nextText}</b><br /><span className="small">Ahile: {radar.postPlan.nowText}</span></div>
                  <div className="chips">{radar.postPlan.windows.map((w: any) => <span className="chip" key={w.label}>{w.startHour}:00–{w.endHour}:00 · {w.labelNp}</span>)}</div>

                  <h3>✍ Copy garnus — caption + hashtags</h3>
                  <div className="copybox">{radar.pack.caption}</div>
                  <button className="btn small" onClick={() => copyText('caption', radar.pack.caption)}>{copied === 'caption' ? 'Copied ✓' : 'Caption copy garnus'}</button>
                  <button className="btn small secondary" onClick={() => copyText('tags', radar.pack.hashtags)}>{copied === 'tags' ? 'Copied ✓' : 'Hashtags copy garnus'}</button>
                  <p className="small">{radar.pack.note}</p>
                  <h3>🎣 Hook ideas — first 2 seconds</h3>
                  <ul>{radar.pack.hooks.map((h: string, i: number) => <li key={i}>{h}</li>)}</ul>

                  <h3>📣 Share garnus — sathilai challenge</h3>
                  <button className="btn small" onClick={() => copyText('share', radar.shareText)}>{copied === 'share' ? 'Copied ✓' : 'Score copy garnus'}</button>
                  <a className="btn small secondary" href={`https://wa.me/?text=${encodeURIComponent(radar.shareText)}`} target="_blank" rel="noreferrer">WhatsApp share</a>
                  <button className="btn small secondary" onClick={() => { setAName(radar.profile.username); setTab('compare'); }}>Sathilai challenge — Compare</button>
                  <button className="btn small secondary" onClick={() => { if (!saved.find((s: any) => s.username === radar.profile.username)) setSaved([...saved, { username: radar.profile.username, followers: radar.profile.followers, score: radar.score, at: radar.profile.fetchedAt }]); }}>Save garnus</button>
                  <a className="btn ghost" style={{ textAlign: 'center', textDecoration: 'none', display: 'block', marginTop: 8 }} href={`https://www.tiktok.com/@${radar.profile.username}`} target="_blank" rel="noreferrer">Follow on TikTok ↗</a>
                  <p className="small">Checked {new Date(radar.fetchedAt).toLocaleString()} · Sources: {radar.sources.join(' · ')}</p>
                </div>
              )}
            </div>
            <div className="card">
              <h2>Step 1 — Check your TikTok</h2>
              <p>Paste your @ name. We read your real public stats from TikTok.</p>
              <input type="text" placeholder="@yourname" value={user} onChange={(e) => setUser(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && analyse()} />
              <button className="btn" onClick={() => analyse()} disabled={loading}>{loading ? 'Checking…' : 'Check now — free'}</button>
              {loading && <Loading label="Fetching your profile from TikTok…" />}
              {error && <div className="err">{error}</div>}
              {report && (
                <div className="fadein">
                  <div className="row">
                    <div className="avatar">{report.profile.avatar ? <img src={report.profile.avatar} alt="" referrerPolicy="no-referrer" /> : report.profile.username[0].toUpperCase()}</div>
                    <div><b style={{ fontSize: 22 }}>@{report.profile.username}</b>{report.profile.verified ? ' ✓' : ''}<br /><span className="small">{report.profile.nickname} — {report.profile.bio}</span></div>
                  </div>
                  <div className="stats">
                    <div className="stat"><b>{fmt(report.profile.followers)}</b><span>Followers</span></div>
                    <div className="stat"><b>{fmt(report.profile.following)}</b><span>Following</span></div>
                    <div className="stat"><b>{fmt(report.profile.likes)}</b><span>Likes</span></div>
                    <div className="stat"><b>{fmt(report.profile.videos)}</b><span>Videos</span></div>
                  </div>
                  <div className="score">
                    <div className="ring">{report.score}</div>
                    <div><b style={{ fontSize: 22 }}>TikFlow Score {report.score} / 100 — Grade {report.grade}</b><br /><span className="small">Free estimate from your real numbers only. Not an official TikTok score.</span></div>
                  </div>
                  {report.breakdown.map((b: any) => (
                    <div key={b.label}><div style={{ display: 'flex', justifyContent: 'space-between' }}><span>{b.label}</span><span>{b.points} / {b.max}</span></div><div className="bar"><div style={{ width: `${(b.points / b.max) * 100}%` }} /></div><div className="small">{b.why}</div></div>
                  ))}
                  {measured !== null && <div className="ok">Since your earlier check here: {measured >= 0 ? '+' : ''}{fmt(measured)} followers (measured from real checks, not a forecast).</div>}
                  <p><b>30-day estimate:</b> about {fmt(report.estimate30d.followers)} followers. <span className="small">{report.estimate30d.basis}</span></p>
                  <h3>Suggestions — from your real numbers</h3>
                  <ul>{report.suggestions.map((s: string, i: number) => <li key={i}>{s}</li>)}</ul>
                  <button className="btn secondary" onClick={() => { if (!saved.find((s: any) => s.username === report.profile.username)) setSaved([...saved, { username: report.profile.username, followers: report.profile.followers, score: report.score, at: report.profile.fetchedAt }]); }}>Save this account</button>
                  <p className="small">Checked {new Date(report.profile.fetchedAt).toLocaleString()} · Source: {report.profile.source}</p>
                  <a className="btn ghost" style={{ textAlign: 'center', textDecoration: 'none', display: 'block' }} href={`https://www.tiktok.com/@${report.profile.username}`} target="_blank" rel="noreferrer">Follow on TikTok ↗</a>
                </div>
              )}
            </div>
            <div className="card">
              <h2>Check one video — real numbers</h2>
              <p>Paste any TikTok video link. We read that video’s own public page.</p>
              <input type="url" placeholder="https://www.tiktok.com/@name/video/…" value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} />
              <button className="btn secondary" onClick={checkVideo} disabled={videoLoading}>{videoLoading ? 'Checking…' : 'Check video'}</button>
              {videoLoading && <Loading label="Fetching the video from TikTok…" />}
              {videoError && <div className="err">{videoError}</div>}
              {video && (
                <div className="fadein">
                  <p><b>@{video.video.author}</b> — {video.video.caption}</p>
                  <div className="stats">
                    <div className="stat"><b>{fmt(video.video.plays)}</b><span>Views</span></div>
                    <div className="stat"><b>{fmt(video.video.likes)}</b><span>Likes</span></div>
                    <div className="stat"><b>{fmt(video.video.comments)}</b><span>Comments</span></div>
                    <div className="stat"><b>{fmt(video.video.shares)}</b><span>Shares</span></div>
                    <div className="stat"><b>{fmt(video.video.saves)}</b><span>Saves</span></div>
                  </div>
                  <p className="small">Engagement {video.engagementPct}% · {video.video.durationSec}s · Sound: {video.video.sound} · Hashtags: {video.video.hashtags.map((h: string) => `#${h}`).join(' ') || '—'}</p>
                </div>
              )}
            </div>
            <div className="steps">
              <div className="step"><b>Step 2 — Follow</b><p>Follow real creators and get followed back. Tap Follow below.</p><button className="btn small" onClick={() => setTab('follow')}>Go to Follow →</button></div>
              <div className="step"><b>Step 3 — Join LIVE</b><p>See who is LIVE in Nepal right now and join them.</p><button className="btn small" onClick={() => setTab('live')}>See who is LIVE →</button></div>
            </div>
            <div className="card"><h2>Everything here works</h2><p>Analyse · Check one video · Compare · Follow board with verify · Nepal LIVE rankings · Saved accounts. Nothing here is fake. If TikTok blocks a check, we say so — we never invent a number.</p><p className="small">TikFlow is not affiliated with TikTok or ByteDance.</p></div>
          </div>
        )}

        {tab === 'follow' && (
          <div className="fadein">
            <div className="card">
              <h2>Follow to get followers</h2>
              <p>Add your TikTok name once. Follow people on today’s board on TikTok. They may follow you back — TikFlow never promises followers.</p>
              <input type="text" placeholder="@yourname" value={followName} onChange={(e) => setFollowName(e.target.value)} />
              <button className="btn" onClick={joinFollow} disabled={boardLoading}>{boardLoading ? 'Verifying…' : 'Join today’s board — free'}</button>
              {boardError && <div className="err">{boardError}</div>}
              {myName && <div className="ok">You joined as <b>@{myName}</b> with {fmt(myBefore)} followers saved. <button className="btn small" onClick={verifyFollowers} disabled={verifyLoading}>{verifyLoading ? 'Checking…' : 'Check my followers now'}</button></div>}
              {verify && !verify.error && <div className="ok">Now: <b>{fmt(verify.followersNow)}</b> followers{verify.change !== null ? <> — change since you joined: <b>{verify.change >= 0 ? '+' : ''}{fmt(verify.change)}</b></> : ' — join the board first to save a before-count.'}<br /><span className="small">{verify.note}</span></div>}
              {verify?.error && <div className="err">{verify.error}</div>}
            </div>
            {boardLoading && <Loading label="Loading today’s board…" />}
            {board && (
              <div className="fadein">
                {board.suggested.map((c: any) => (
                  <div className="card" key={c.username}>
                    <div className="row"><div className="avatar">{c.username[0].toUpperCase()}</div><div style={{ flex: 1 }}><b>#{c.rank} {c.name}</b><br /><span className="small">@{c.username} · {c.pointsText} points {c.live ? '· 🔴 LIVE now' : ''}</span></div></div>
                    <a className="btn small" href={`https://www.tiktok.com/@${c.username}`} target="_blank" rel="noreferrer">Follow on TikTok ↗</a>
                    <button className="btn small secondary" onClick={() => { if (!followed.includes(c.username)) setFollowed([...followed, c.username]); }}>I followed ✓</button>
                    {followed.includes(c.username) && <span className="small"> You followed @{c.username} today.</span>}
                  </div>
                ))}
                <p className="small">Source: {board.source} · Observed {new Date(board.observedAt).toLocaleString()}</p>
              </div>
            )}
          </div>
        )}

        {tab === 'live' && (
          <div className="fadein">
            <div className="card"><h2>Who is LIVE in Nepal now</h2><p>Top creators from TikTok’s own LIVE daily ranking in Nepal, updated every 15 minutes.</p><button className="btn secondary" onClick={loadLive} disabled={liveLoading}>{liveLoading ? 'Loading…' : 'Refresh LIVE board'}</button></div>
            {liveLoading && <Loading label="Fetching the Nepal LIVE board…" />}
            {liveError && <div className="err">{liveError}</div>}
            {live && (
              <div className="fadein">
                <p><b>{live.liveNow} of {live.totalCreators} creators LIVE now</b> · Observed {new Date(live.observedAt).toLocaleString()}</p>
                {live.daily.map((c: any) => (
                  <div className="card" key={c.username}>
                    <div className="row"><div className="avatar">{c.rank}</div><div style={{ flex: 1 }}><b>{c.name}</b><br /><span className="small">@{c.username} · {c.pointsText} points</span></div>{c.live && <b style={{ color: '#fe2c55' }}>🔴 LIVE</b>}</div>
                    <a className="btn small" href={`https://www.tiktok.com/@${c.username}/live`} target="_blank" rel="noreferrer">Join LIVE ↗</a>
                  </div>
                ))}
                <p className="small">Source: {live.source} · <a href={live.sourceUrl} target="_blank" rel="noreferrer">See the full board on toktokdata.live ↗</a></p>
              </div>
            )}
          </div>
        )}

        {tab === 'compare' && (
          <div className="fadein">
            <div className="card">
              <h2>Compare two creators</h2>
              <p>Both are read live from TikTok. The higher TikFlow Score wins — an estimate, not an official rank.</p>
              <input type="text" placeholder="@first" value={aName} onChange={(e) => setAName(e.target.value)} />
              <input type="text" placeholder="@second" value={bName} onChange={(e) => setBName(e.target.value)} />
              <button className="btn" onClick={doCompare} disabled={compareLoading}>{compareLoading ? 'Comparing…' : 'Compare'}</button>
              {compareLoading && <Loading label="Fetching both profiles…" />}
              {compareError && <div className="err">{compareError}</div>}
              {compare && (
                <div className="fadein">
                  {[compare.a, compare.b].map((x: any) => (
                    <div className="card" key={x.profile.username}><b>@{x.profile.username}</b> — Score {x.score} / 100, Grade {x.grade}<br /><span className="small">{fmt(x.profile.followers)} followers · {fmt(x.profile.likes)} likes · {fmt(x.profile.videos)} videos</span></div>
                  ))}
                  <p><b>{compare.winner ? `Winner: @${compare.winner}` : 'It is a tie.'}</b></p>
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'saved' && (
          <div className="fadein">
            <div className="card"><h2>Saved accounts</h2><p>Saved on your device only. No account needed. Tap an account to check it again and see the measured change.</p></div>
            {!saved.length && <p>No saved accounts yet. Check an account on Home and tap “Save this account”.</p>}
            {saved.map((s: any) => (
              <div className="card" key={s.username}>
                <b>@{s.username}</b> — Score {s.score} · {fmt(s.followers)} followers<br /><span className="small">Saved {new Date(s.at).toLocaleString()}</span><br />
                <button className="btn small" onClick={() => { setUser(s.username); setTab('home'); analyse(s.username); }}>Check again</button>
                <button className="btn small secondary" onClick={() => setSaved(saved.filter((x: any) => x.username !== s.username))}>Remove</button>
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="bottombar">
        {(['home', 'follow', 'live', 'compare', 'saved'] as Tab[]).map((t) => (
          <button key={t} className={tab === t ? 'active' : ''} onClick={() => setTab(t)}>{t === 'home' ? 'Home' : t === 'follow' ? 'Follow' : t === 'live' ? 'LIVE' : t === 'compare' ? 'Compare' : 'Saved'}</button>
        ))}
      </div>
    </div>
  );
}
