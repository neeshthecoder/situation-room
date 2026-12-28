<script>
  import { onMount } from 'svelte';
  import Player from './Player.svelte';
  import Weather from './Weather.svelte';
  import AddStock from './AddStock.svelte';
  import Odds from './Odds.svelte';
  import MapSection from './MapSection.svelte';
  import { PAL, CH, SEC } from './design.js';
  import { NAMES, level, three } from './instability.js';

  const c = PAL.Black;

  const remember = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
  const recall = k => { try { return localStorage.getItem(k); } catch { return null; } };
  // The channel on the large screen comes first; it is remembered between visits
  let order = $state(CH.map(x => x.id).sort((a, b) => (b === recall('channel')) - (a === recall('channel'))));
  // Headlines by desk, from /api/news.
  let news = $state(['Washington', 'Middle East', 'Europe', 'Asia', 'AI', 'Deals'].map(name => ({ name, items: [] })));
  let newsFailed = $state(false), newsAsked = $state(false);
  const checkNews = async () => {
    try {
      const r = await fetch('/api/news');
      if (!r.ok) throw new Error(r.status);
      const { desks } = await r.json();
      news = desks;
      newsFailed = false;
      newsAsked = true;
    } catch { newsFailed = true; }
  };

  let span = $state(0);
  let sort = $state('');
  let barHeight = $state(160);
  let now = $state(Date.now());

  // Formatting
  const clock = (t, zone) => new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: zone }).toLowerCase();
  const pct = v => v === null ? 'flat' : (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(2).replace(/0$/, '') + '%';
  const pct2 = v => (v < 0 ? '−' : '+') + Math.abs(v).toFixed(2) + '%';
  const col = v => v === null || v === 0 ? c.soft : v > 0 ? c.up : c.down;
  const mk = l => l.map(r => ({ n: r[0], v: r[1], p: r[3] ?? pct(r[2]), c: col(r[2]) }));

  // Header: greeting, date and time follow the device's clock
  onMount(() => {
    const tick = () => {
      const n = Date.now();
      if (Math.floor(n / 60000) !== Math.floor(now / 60000)) now = n;
    };
    const timer = setInterval(tick, 1000);
    // Browsers allow sound only after a click, so a remembered "on" waits for the first one
    const wake = e => { window.removeEventListener('click', wake); if (recall('sound') === 'on' && !e.target.closest?.('[data-sound]')) sound = true; };
    window.addEventListener('click', wake);
    checkLive();
    checkNews();
    checkPrices();
    checkStocks();
    checkOdds();
    checkScores();
    const scoresPoll = setInterval(checkScores, 2 * 60000);
    const oddsPoll = setInterval(checkOdds, 2 * 60000);
    const stocksPoll = setInterval(checkStocks, 30000);
    const pricesPoll = setInterval(checkPrices, 60000);
    const newsPoll = setInterval(checkNews, 2 * 60000);
    const poll = setInterval(checkLive, 5 * 60000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(timer);
      window.removeEventListener('click', wake);
      clearInterval(poll);
      clearInterval(newsPoll);
      clearInterval(pricesPoll);
      clearInterval(stocksPoll);
      clearInterval(oddsPoll);
      clearInterval(scoresPoll);
      document.removeEventListener('visibilitychange', tick);
    };
  });
  const greeting = $derived.by(() => {
    const hr = new Date(now).getHours();
    return 'Good ' + (hr >= 5 && hr < 12 ? 'morning' : hr >= 12 && hr < 17 ? 'afternoon' : hr >= 17 && hr < 21 ? 'evening' : 'night') + ', Avaneesh';
  });
  const today = $derived.by(() => {
    const d = new Date(now);
    return d.toLocaleDateString('en-US', { weekday: 'long' }) + ' ' + d.getDate() + ' ' + d.toLocaleDateString('en-US', { month: 'long' }) + ', ' + clock(now);
  });
  // Indexes, oil, currencies, bitcoin and the calendar, from /api/markets
  let prices = $state({ us: [], comm: [], week: [], asOf: [] });
  let market = $state({ open: false, rows: [], sectors: [] }); // from /api/stocks
  let pricesFailed = $state(false), stocksFailed = $state(false);
  const money = v => v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: v < 1 ? 4 : 2 });
  const checkStocks = async () => {
    const mine = edits;
    try {
      const r = await fetch('/api/stocks');
      if (!r.ok) throw new Error(r.status);
      const m = await r.json();
      if (mine === edits) market = m; // an answer from before an edit would undo it on screen
      stocksFailed = false;
    } catch { stocksFailed = true; }
  };
  let edits = 0;
  const edit = async (what, x) => {
    const mine = ++edits;
    try {
      const r = await fetch('/api/stocks/' + what, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(x) }), m = await r.json();
      if (!r.ok) return m.error;
      if (mine === edits) market = m;
    } catch { return 'Could not save'; }
  };
  const checkPrices = async () => {
    try {
      const r = await fetch('/api/markets');
      if (!r.ok) throw new Error(r.status);
      prices = await r.json();
      pricesFailed = false;
    } catch { pricesFailed = true; }
  };
  // Polymarket's questions, from /api/odds
  let odds = $state({ list: [] }), oddsFailed = $state(false);
  const checkOdds = async () => {
    try {
      const r = await fetch('/api/odds');
      if (!r.ok) throw new Error(r.status);
      odds = await r.json();
      oddsFailed = false;
    } catch { oddsFailed = true; }
  };
  // Instability scores, from /api/instability
  let scores = $state({ at: 0, countries: {} });
  const checkScores = async () => { try { const r = await fetch('/api/instability'); if (r.ok) scores = await r.json(); } catch {} };
  // The country whose card is open. A click keeps it open after the pointer leaves
  let hot = $state(null), held = false, map;
  const point = (code, hold = false) => { hot = code; held = hold; };
  const leave = () => { if (!held) hot = null; };
  const and = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l.at(-1) : l[0];
  const stockTime = $derived(Math.max(0, ...[...market.rows, ...market.sectors].map(x => x.t || 0)));
  const note = $derived.by(() => {
    if (prices.note) return prices.note;
    const days = Map.groupBy(prices.asOf, x => x[1]);
    const when = d => new Date(d + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
    return [
      ...(stockTime ? [market.open ? `Watchlist and sectors: ${clock(stockTime)}.` : `Watchlist and sectors: ${new Date(stockTime).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'America/New_York' })} close.`] : []),
      ...[...days].sort((a, b) => b[0].localeCompare(a[0])).map(([d, l]) => { const t = and(l.map(x => x[0])); return `${t[0].toUpperCase() + t.slice(1)}: ${when(d)}.`; }),
      ...(prices.bitcoinAt ? [`Bitcoin: ${clock(prices.bitcoinAt)}, change over 24 hours.`] : []),
      ...(odds.at ? [`Polymarket: ${clock(odds.at)}.`] : []),
      ...(pricesFailed || stocksFailed ? ['Prices could not be updated just now.'] : []),
      'Sources: Finnhub, FRED, European Central Bank, Coinbase, Polymarket. Weather: Open-Meteo.com.'
    ].join(' ');
  });
  const known = $derived([...prices.us.slice(0, 4), ...prices.comm.slice(0, 2), ...prices.comm.slice(4)].filter(r => r[1] && !r[0].includes('yield')));
  const quotes = $derived(mk(known).concat(market.rows.filter(w => w.c).map(w => ({ n: w.n, v: money(w.c), p: pct2(w.dp), c: col(w.dp) }))));
  const tape = $derived([...quotes.map(t => ({ ...t, dup: 'false' })), ...quotes.map(t => ({ ...t, dup: 'true' }))]);

  // Live channels
  let live = $state({}); // which stream each channel is showing, from /api/live
  let blocked = $state([]); // streams YouTube refused to play here
  let sound = $state(false);
  let asked = 0;
  const NOTES = { offline: 'is not live right now', blocked: 'can only be watched on YouTube', unknown: 'could not be reached' };
  const by = id => {
    const x = CH.find(y => y.id === id), l = live[id];
    const status = l && (blocked.includes(l.video) ? 'blocked' : l.status);
    return {
      ...x, ...lead(x), time: clock(now, x.zone), video: status === 'live' ? l.video : null, note: status && status !== 'live' ? x.name + ' ' + NOTES[status] : '',
      // YouTube replaces this frame every few minutes, so the address changes with the time
      img: status === 'live' ? `https://i.ytimg.com/vi/${l.video}/maxresdefault_live.jpg?t=${Math.floor(now / 300000)}` : ''
    };
  };
  // Under each channel: a headline from its desk
  const lead = x => { const l = news.find(d => d.name === x.desk)?.items ?? []; return l[x.n] ?? l[0] ?? { h: '', u: x.url }; };
  const checkLive = async () => {
    asked = Date.now();
    try {
      const r = await fetch('/api/live');
      if (r.ok) live = await r.json();
    } catch {}
    // Nothing known yet: say so, and keep trying
    if (!Object.keys(live).length) live = Object.fromEntries(CH.map(x => [x.id, { status: 'unknown' }]));
  };
  // A stream that ends may have been replaced already; ask at most every 30 seconds
  const ended = () => setTimeout(checkLive, Math.max(0, asked + 30000 - Date.now()));
  const smaller = e => { const s = e.target.src; if (s.includes('maxresdefault')) e.target.src = s.replace('maxresdefault', 'hqdefault'); };
  const main = $derived(by(order[0]));
  // Swaps a channel with the one on the large screen
  function show(id) { const o = order.slice(); o[o.indexOf(id)] = order[0]; o[0] = id; order = o; remember('channel', id); }
  const turnSound = () => { sound = !sound; remember('sound', sound ? 'on' : 'off'); };

  // Headlines
  const desks = $derived(news.map(({ name, items }) => ({
    name,
    scores: three(name, scores.countries).map(k => {
      const m = k.change;
      return { code: k.code, name: NAMES[k.code], score: k.score, move: m ? (m > 0 ? '+' : '−') + Math.abs(m) : '', mc: m > 0 ? c.down : c.up, color: level(k.score)[1], aria: `${NAMES[k.code]}, instability ${k.score}, show on map` };
    }),
    note: items.length ? '' : newsFailed || newsAsked ? 'No headlines available right now' : '',
    items: items.map(s => ({ ...s, m: s.old ? `${s.m}, as of ${clock(s.old)}` : s.m }))
  })));
  // Watchlist
  const rows = $derived.by(() => {
    const l = [...market.rows];
    if (sort === 'n') l.sort((a, b) => a.n.localeCompare(b.n));
    if (sort === 'p') l.sort((a, b) => (b.dp ?? -Infinity) - (a.dp ?? -Infinity));
    return l.map(w => ({
      s: w.s, n: w.n, l: w.c ? money(w.c) : 'unavailable', d: w.c ? (w.d < 0 ? '−' : '+') + Math.abs(w.d).toFixed(2) : '', p: w.c ? pct2(w.dp) : '', c: col(w.dp ?? null), aria: 'Remove ' + w.n,
      drop: () => { market.rows = market.rows.filter(x => x.s !== w.s); edit('remove', { s: w.s }).then(e => e && checkStocks()); }
    }));
  });
  const sortN = () => { sort = sort === 'n' ? '' : 'n'; };
  const sortP = () => { sort = sort === 'p' ? '' : 'p'; };

  // Sectors
  const G = [22, 116, 68], R = [176, 52, 44];
  const max = $derived([2, 4, 8, 20][span]);
  const heat = v => { if (v == null) return 'rgb(' + c.mid + ')'; const t = Math.min(1, Math.abs(v) / max), z = v < 0 ? R : G; return 'rgb(' + c.mid.map((m, k) => Math.round(m + (z[k] - m) * Math.sqrt(t))).join(',') + ')'; };
  const spans = $derived(['Day', 'Week', 'Month', 'Year'].map((t, k) => ({ t, on: k === span, bg: k === span ? c.btn : 'transparent', fg: k === span ? c.btnInk : c.ink, pick: () => { span = k; } })));
  const sectors = $derived(SEC.map(([n, fund], k) => { const v = market.sectors.find(x => x.s === fund)?.v[span] ?? null; return { n, span: k ? 'auto' : 'span 2', p: v !== null ? pct2(v) : market.sectors.length || stocksFailed ? 'unavailable' : '', bg: heat(v) }; }));

  // Tables
  const comm = $derived(mk(prices.comm)), us = $derived(mk(prices.us));
</script>

{#snippet dark(x)}
  <div style="box-sizing:border-box;width:100%;aspect-ratio:16/9;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;padding:0 14px;text-align:center;background:{c.bg}">
    {#if x.note}<span>{x.note}</span><a href={x.url} target="_blank" rel="noopener" style="font-weight:700">Check YouTube</a>{/if}
  </div>
{/snippet}

<div style="background:{c.bg};color:{c.ink};font-family:'Schibsted Grotesk',Helvetica,sans-serif;font-size:14px;line-height:1.32;font-variant-numeric:tabular-nums">

<header class="top" bind:offsetHeight={barHeight} style="--bar:{barHeight}px;display:flex;flex-wrap:wrap;gap:0 26px;align-items:center;padding:0 0 0 24px;background:{c.head}">
  <h1 style="margin:0;font-size:20px;font-weight:700;padding:12px 0">{greeting}</h1>
  <span style="font-size:15px">{today}</span>
  <Weather />
  <a href="#markets" aria-label="Stock ticker, go to markets" class="tape" style="flex:1 1 320px;min-width:0;overflow:hidden;align-self:stretch;display:flex;align-items:center">
    <span class="track" style="display:flex;flex:none;width:max-content">
      {#each tape as t}<span aria-hidden={t.dup} style="padding-right:30px;white-space:nowrap;font-size:15px">{t.n} <b>{t.v}</b> <span style="color:{t.c}">{t.p}</span></span>{/each}
    </span>
  </a>
</header>

<MapSection bind:this={map} scores={scores.countries} {hot} onpoint={point} channels={CH.map(x => by(x.id))} {main} {news} {sound} onsound={turnSound} onpick={show} onend={ended} onblocked={v => { blocked = [...blocked, v]; }} {smaller} {dark} />

<section aria-label="Headlines" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:26px 24px;padding:22px 24px 34px">
  {#each desks as k}
    <div>
      <h2 style="margin:0 0 9px;font-size:19px;font-weight:700">{k.name}</h2>
      {#if k.scores.length}
        <div style="display:flex;flex-direction:column;gap:3px;margin:0 0 13px">
          {#each k.scores as q (q.code)}
            <button onclick={() => { point(q.code, true); map.reveal(); }} onmouseenter={() => point(q.code)} onfocus={() => point(q.code)} onmouseleave={leave} onblur={() => point(null)} aria-label={q.aria} style="display:block;width:100%;padding:3px 0 4px;border:0;background:none;text-align:left">
              <span style="display:flex;align-items:baseline;gap:8px;font-size:15px;line-height:1.3"><span style="flex:1">{q.name}</span><span style="font-size:13px;color:{q.mc}">{q.move}</span><b style="width:22px;text-align:right">{q.score}</b></span>
              <span style="display:block;height:4px;margin-top:2px;background:#2A2A2A"><span style="display:block;height:4px;width:{q.score}%;background:{q.color}"></span></span>
            </button>
          {/each}
        </div>
      {/if}
      {#if k.note}<span style="color:{c.soft}">{k.note}</span>{/if}
      {#each k.items as i}
        <a href={i.u} title={i.h} target="_blank" rel="noopener" style="display:block;margin:0 -8px;padding:5px 8px 6px;color:{c.ink};font-size:15px;line-height:1.28;font-weight:500"><span class="fit">{i.h}</span><span style="display:block;margin-top:1px;font-size:13px;font-weight:400;color:{c.soft}">{i.m}</span></a>
      {/each}
    </div>
  {/each}
</section>

<section id="markets" aria-label="Markets" style="background:{c.head};padding:24px 24px 30px;display:flex;flex-wrap:wrap;gap:28px 32px">
  <div style="flex:1 1 400px;min-width:0">
    <div style="display:flex;align-items:center;justify-content:space-between;min-height:40px;margin-bottom:6px">
      <h2 style="margin:0;font-size:22px;font-weight:700">My watchlist</h2>
      <AddStock onadd={x => edit('add', x)} />
    </div>
    <table class="wl" style="font-size:15px">
      <thead><tr>
        <th scope="col" style="width:37%;padding:0"><button onclick={sortN} style="padding:4px 0;border:0;background:none;color:{c.soft}">Name</button></th>
        <th scope="col" style="width:20%;color:{c.soft}">Last</th>
        <th scope="col" style="width:19%;color:{c.soft}">Change</th>
        <th scope="col" style="width:18%"><button onclick={sortP} style="padding:4px 0;border:0;background:none;color:{c.soft}">Percent</button></th>
        <th scope="col" style="width:6%"><br></th>
      </tr></thead>
      <tbody>
        {#each rows as r (r.s)}
          <tr>
            <td style="padding:3px 0;border-top:1px solid {c.line};font-weight:500">{r.n}</td>
            <td style="border-top:1px solid {c.line}">{r.l}</td>
            <td style="border-top:1px solid {c.line};color:{r.c}">{r.d}</td>
            <td style="border-top:1px solid {c.line};color:{r.c}">{r.p}</td>
            <td style="border-top:1px solid {c.line}"><button onclick={r.drop} aria-label={r.aria} style="width:24px;height:24px;padding:0;border:0;background:none;color:{c.soft}">×</button></td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>

  <Odds {odds} failed={oddsFailed} />

  <div style="flex:1 1 360px;min-width:0;display:flex;flex-direction:column;gap:22px">
    <div>
      <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;min-height:40px;margin-bottom:6px">
        <h2 style="margin:0;font-size:22px;font-weight:700">US sectors</h2>
        <div style="display:flex">{#each spans as s}<button onclick={s.pick} aria-pressed={s.on} style="min-height:36px;min-width:52px;padding:0 8px;border:0;background:{s.bg};color:{s.fg};font-weight:700">{s.t}</button>{/each}</div>
      </div>
      <div class="tiles" style="display:grid;grid-auto-rows:minmax(79px,auto);gap:2px">
        {#each sectors as s}
          <div style="grid-column:{s.span};box-sizing:border-box;padding:8px 10px;background:{s.bg};color:#FFFFFF;display:flex;flex-direction:column;justify-content:space-between;gap:4px"><span style="font-size:15px;line-height:1.15;font-weight:500">{s.n}</span><b style="font-size:19px;line-height:1">{s.p}</b></div>
        {/each}
      </div>
    </div>
    <div>
      <h2 style="margin:0 0 6px;font-size:19px;font-weight:700">This week</h2>
      <div style="display:grid;grid-template-columns:44px 1fr;font-size:15px">
        {#each prices.week as w}<b style="padding:4px 0;border-top:1px solid {c.line}">{w.d}</b><span style="padding:4px 0;border-top:1px solid {c.line}">{w.t}</span>{/each}
      </div>
    </div>
  </div>

  <div style="flex:1 1 100%;display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:24px 32px;font-size:15px">
    <div>
      <h2 style="margin:0 0 6px;font-size:19px;font-weight:700">Oil, currencies, crypto</h2>
      <table class="mk"><tbody>
        {#each comm as r}<tr><th scope="row" style="width:48%;padding:4px 0;border-top:1px solid {c.line}">{r.n}</th><td style="width:30%;border-top:1px solid {c.line}">{r.v}</td><td style="width:22%;border-top:1px solid {c.line};color:{r.c}">{r.p}</td></tr>{/each}
      </tbody></table>
    </div>
    <div>
      <h2 style="margin:0 0 6px;font-size:19px;font-weight:700">US indexes and rates</h2>
      <table class="mk"><tbody>
        {#each us as r}<tr><th scope="row" style="width:48%;padding:4px 0;border-top:1px solid {c.line}">{r.n}</th><td style="width:30%;border-top:1px solid {c.line}">{r.v}</td><td style="width:22%;border-top:1px solid {c.line};color:{r.c}">{r.p}</td></tr>{/each}
      </tbody></table>
    </div>
  </div>
  <p style="flex:1 1 100%;margin:0;font-size:13px;color:{c.soft}">{note}{#if scores.at}{' '}Instability: {clock(scores.at)}, a guide to where to look, not a forecast. Method adapted from <a href="https://www.worldmonitor.app/docs/methodology/cii-risk-scores" target="_blank" rel="noopener" style="text-decoration:underline">World Monitor</a>; data from <a href="https://www.gdeltproject.org/" target="_blank" rel="noopener" style="text-decoration:underline">GDELT</a>, <a href="https://www.adsb.lol/" target="_blank" rel="noopener" style="text-decoration:underline">adsb.lol</a>, <a href="https://ucdp.uu.se/" target="_blank" rel="noopener" style="text-decoration:underline">UCDP</a> and the US State Department.{/if}</p>
</section>
</div>
