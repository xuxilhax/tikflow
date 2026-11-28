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
              <h1>Check your TikTok.<br />Grow your TikTok.</h1>
              <p>Free. No sign-up. No password. Only real public TikTok numbers.</p>
              <div className="chips"><span className="chip">Real TikTok numbers</span><span className="chip">No password, ever</span><span className="chip">Free</span></div>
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
