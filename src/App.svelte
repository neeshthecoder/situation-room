<script>
  import { onMount } from 'svelte';
  import Player from './Player.svelte';
  import Weather from './Weather.svelte';
  import AddStock from './AddStock.svelte';
  import MapSection from './MapSection.svelte';
  import { PAL, CH, SEC, VIDEO } from './design.js';

  const c = PAL.Black;

  const remember = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
  const recall = k => { try { return localStorage.getItem(k); } catch { return null; } };
  // The channel on the large screen comes first; it is remembered between visits
  let order = $state(CH.map(x => x.id).sort((a, b) => (b === recall('channel')) - (a === recall('channel'))));
  // Headlines by desk, from /api/news. A list that arrives during reading waits until it ends.
  let news = $state(['Washington', 'Middle East', 'Europe', 'Asia', 'AI', 'Deals'].map(name => ({ name, items: [] })));
  let waiting, newsFailed = $state(false), newsAsked = $state(false);
  const flat = $derived(news.flatMap(d => d.items.map(s => ({ desk: d.name, ...s }))));
  const checkNews = async () => {
    try {
      const r = await fetch('/api/news');
      if (!r.ok) throw new Error(r.status);
      const { desks } = await r.json();
      if (i >= 0) waiting = desks; else news = desks;
      newsFailed = false;
      newsAsked = true;
    } catch { newsFailed = true; }
  };
  $effect(() => { if (i < 0 && waiting) { news = waiting; waiting = undefined; } });

  let i = $state(-1); // headline being read, -1 when silent
  let span = $state(0);
  let sort = $state('');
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
      document.removeEventListener('visibilitychange', tick);
      stop();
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
  let prices = $state({ us: [], asia: [], comm: [], week: [], asOf: [] });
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
      ...(pricesFailed || stocksFailed ? ['Prices could not be updated just now.'] : []),
      'Sources: Finnhub, FRED, European Central Bank, Coinbase. Weather: Open-Meteo.com.'
    ].join(' ');
  });
  const known = $derived([...prices.us.slice(0, 4), ...prices.asia.slice(0, 4), ...prices.comm.slice(0, 2), ...prices.comm.slice(4)].filter(r => r[1] && !r[0].includes('yield')));
  const quotes = $derived(mk(known).concat(market.rows.filter(w => w.c).map(w => ({ n: w.n, v: money(w.c), p: pct2(w.dp), c: col(w.dp) }))));
  const tape = $derived([...quotes.map(t => ({ ...t, dup: 'false' })), ...quotes.map(t => ({ ...t, dup: 'true' }))]);

  // Video wall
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
  const tiles = $derived(order.slice(1).map(id => ({
    ...by(id),
    aria: 'Bring ' + by(id).name + ' to the main screen',
    pick: () => show(id)
  })));
  // Swaps a channel with the one on the large screen
  function show(id) { const o = order.slice(); o[o.indexOf(id)] = order[0]; o[0] = id; order = o; remember('channel', id); }
  const turnSound = () => { sound = !sound; remember('sound', sound ? 'on' : 'off'); };

  // Headlines, and reading them aloud
  const desks = $derived(news.map(({ name, items }) => ({
    name,
    note: items.length ? '' : newsFailed || newsAsked ? 'No headlines available right now' : '',
    items: flat.map((s, k) => ({ ...s, m: s.old ? `${s.m}, as of ${clock(s.old)}` : s.m, bg: k === i ? c.btn : 'transparent', fg: k === i ? c.btnInk : c.ink, sc: k === i ? c.btnInk : c.soft })).filter(s => s.desk === name)
  })));
  let run = 0, timer, utterance;
  function stop() { run += 1; clearTimeout(timer); try { window.speechSynthesis.cancel(); } catch {} }
  function say(n) {
    if (n >= flat.length) { stop(); i = -1; return; }
    const mine = run;
    i = n;
    const next = () => { if (run === mine) { clearTimeout(timer); timer = setTimeout(() => run === mine && say(n + 1), 300); } };
    let spoke = false;
    const first = n === 0 || flat[n - 1].desk !== flat[n].desk;
    try {
      utterance = new SpeechSynthesisUtterance((first ? flat[n].desk + '. ' : '') + flat[n].h);
      utterance.lang = 'en-US';
      utterance.onstart = () => { spoke = true; };
      utterance.onend = next;
      window.speechSynthesis.speak(utterance);
    } catch {}
    timer = setTimeout(() => { if (!spoke) next(); }, 4000);
  }
  const playLabel = $derived(i >= 0 ? 'Stop reading' : 'Read the headlines');
  const play = () => { const on = i >= 0; stop(); if (on) i = -1; else say(0); };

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
  const lo = $derived('−' + max + '%');
  const hi = $derived('+' + max + '%');
  const key = $derived([-1, -.35, 0, .35, 1].map(k => ({ c: heat(k * max) })));
  const spans = $derived(['Day', 'Week', 'Month', 'Year'].map((t, k) => ({ t, on: k === span, bg: k === span ? c.btn : 'transparent', fg: k === span ? c.btnInk : c.ink, pick: () => { span = k; } })));
  const sectors = $derived(SEC.map(s => { const v = market.sectors.find(x => x.s === s[6])?.v[span] ?? null; return { n: s[0], x: s[1] + '%', y: s[2] + '%', w: s[3] + '%', h: s[4] + '%', f: s[5] + 'px', p: v !== null ? pct2(v) : market.sectors.length || stocksFailed ? 'unavailable' : '', bg: heat(v) }; }));

  // Tables
  const asia = $derived(mk(prices.asia)), comm = $derived(mk(prices.comm)), us = $derived(mk(prices.us));
</script>

{#snippet dark(x)}
  <div style="box-sizing:border-box;width:100%;aspect-ratio:16/9;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;padding:0 14px;text-align:center;background:{c.bg}">
    {#if x.note}<span>{x.note}</span><a href={x.url} target="_blank" rel="noopener" style="font-weight:700">Check YouTube</a>{/if}
  </div>
{/snippet}

<div style="background:{c.bg};color:{c.ink};font-family:'Schibsted Grotesk',Helvetica,sans-serif;font-size:14px;line-height:1.32;font-variant-numeric:tabular-nums">

<header class="top" style="display:flex;flex-wrap:wrap;gap:0 26px;align-items:center;padding:0 0 0 24px;background:{c.head}">
  <h1 style="margin:0;font-size:20px;font-weight:700;padding:12px 0">{greeting}</h1>
  <span style="font-size:15px">{today}</span>
  <Weather />
  <a href="#markets" aria-label="Stock ticker, go to markets" class="tape" style="flex:1 1 320px;min-width:0;overflow:hidden;align-self:stretch;display:flex;align-items:center">
    <span class="track" style="display:flex;flex:none;width:max-content">
      {#each tape as t}<span aria-hidden={t.dup} style="padding-right:30px;white-space:nowrap;font-size:15px">{t.n} <b>{t.v}</b> <span style="color:{t.c}">{t.p}</span></span>{/each}
    </span>
  </a>
  <button onclick={play} style="align-self:stretch;min-height:50px;padding:0 24px;border:0;background:{c.btn};color:{c.btnInk};font-size:15px;font-weight:700">{playLabel}</button>
</header>

{#if VIDEO === 'map'}
<MapSection channels={CH.map(x => by(x.id))} {main} {news} reading={flat[i]?.u} {sound} onsound={turnSound} onpick={show} onend={ended} onblocked={v => { blocked = [...blocked, v]; }} {smaller} {dark} />
{:else}
<section aria-label="Live channels" class="wall" style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;background:{c.head}">
  <article class="main" style="display:flex;flex-direction:column;background:{c.cap};color:{c.capInk}">
    {#if main.video}
      <Player video={main.video} still={main.img} name={main.name} {sound} onend={ended} onblocked={v => { blocked = [...blocked, v]; }} />
    {:else}
      {@render dark(main)}
    {/if}
    <div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:6px;padding:12px 24px 14px">
      <div style="display:flex;gap:18px;align-items:baseline"><b style="font-size:16px">{main.name}</b><span>{main.city} {main.time}</span><span style="flex:1"></span>{#if main.video}<button data-sound onclick={turnSound} style="padding:0;border:0;background:none;text-align:left;font-weight:700">{sound ? 'Turn sound off' : 'Turn sound on'}</button>{/if}</div>
      <h2 class="cap" style="margin:0;font-size:27px;line-height:1.12;font-weight:700;letter-spacing:-0.012em;text-wrap:balance"><a href={main.u} title={main.h} target="_blank" rel="noopener"><span class="fit">{main.h}</span></a></h2>
    </div>
  </article>
  {#each tiles as t}
    <div style="display:flex;flex-direction:column;background:{c.panel};min-width:0">
      {#if t.note}
        {@render dark(t)}
        <span style="display:flex;justify-content:space-between;gap:8px;padding:8px 14px 0"><b>{t.name}</b><span>{t.city} {t.time}</span></span>
      {:else}
        <button onclick={t.pick} aria-label={t.aria} style="display:block;padding:0;border:0;background:none;text-align:left">
          {#if t.img}<img src={t.img} onerror={smaller} alt="" style="display:block;width:100%;aspect-ratio:16/9;object-fit:cover">{:else}<span style="display:block;width:100%;aspect-ratio:16/9"></span>{/if}
          <span style="display:flex;justify-content:space-between;gap:8px;padding:8px 14px 0"><b>{t.name}</b><span>{t.city} {t.time}</span></span>
        </button>
      {/if}
      <a href={t.u} title={t.h} target="_blank" rel="noopener" style="box-sizing:border-box;padding:2px 14px 10px;min-height:49px;color:{c.soft}"><span class="fit">{t.h}</span></a>
    </div>
  {/each}
</section>
{/if}

<section aria-label="Headlines" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:26px 24px;padding:22px 24px 34px">
  {#each desks as k}
    <div>
      <h2 style="margin:0 0 9px;font-size:19px;font-weight:700">{k.name}</h2>
      {#if k.note}<span style="color:{c.soft}">{k.note}</span>{/if}
      {#each k.items as i}
        <a href={i.u} title={i.h} target="_blank" rel="noopener" style="display:block;margin:0 -8px;padding:5px 8px 6px;background:{i.bg};color:{i.fg};font-size:15px;line-height:1.28;font-weight:500"><span class="fit">{i.h}</span><span style="display:block;margin-top:1px;font-size:13px;font-weight:400;color:{i.sc}">{i.m}</span></a>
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

  <div style="flex:999 1 620px;min-width:0;display:flex;flex-direction:column">
    <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px 18px;min-height:40px;margin-bottom:6px">
      <h2 style="margin:0;font-size:22px;font-weight:700">US sectors</h2>
      <span style="color:{c.soft}">Sized by weight in the S&amp;P 500</span>
      <span style="flex:1"></span>
      <span style="display:flex;align-items:center;gap:3px"><span style="padding-right:5px">{lo}</span>{#each key as q}<span style="width:26px;height:14px;background:{q.c}"></span>{/each}<span style="padding-left:5px">{hi}</span></span>
      <div style="display:flex">{#each spans as s}<button onclick={s.pick} aria-pressed={s.on} style="min-height:36px;min-width:58px;border:0;background:{s.bg};color:{s.fg};font-weight:700">{s.t}</button>{/each}</div>
    </div>
    <div class="map" style="position:relative;flex:1;min-height:560px">
      {#each sectors as s}
        <div style="position:absolute;left:{s.x};top:{s.y};width:{s.w};height:{s.h};box-sizing:border-box;border:2px solid {c.head};background:{s.bg};color:#FFFFFF;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;line-height:1.2"><b class="sec" style="font-size:{s.f}">{s.n}</b><span style="font-size:15px">{s.p}</span></div>
      {/each}
    </div>
  </div>

  <div style="flex:1 1 100%;display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:24px 32px;font-size:15px">
    <div>
      <h2 style="margin:0 0 6px;font-size:19px;font-weight:700">Asia</h2>
      <table class="mk"><tbody>
        {#each asia as r}<tr><th scope="row" style="width:48%;padding:4px 0;border-top:1px solid {c.line}">{r.n}</th><td style="width:30%;border-top:1px solid {c.line}">{r.v}</td><td style="width:22%;border-top:1px solid {c.line};color:{r.c}">{r.p}</td></tr>{/each}
      </tbody></table>
    </div>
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
    <div>
      <h2 style="margin:0 0 6px;font-size:19px;font-weight:700">This week</h2>
      <div style="display:grid;grid-template-columns:44px 1fr">
        {#each prices.week as w}<b style="padding:4px 0;border-top:1px solid {c.line}">{w.d}</b><span style="padding:4px 0;border-top:1px solid {c.line}">{w.t}</span>{/each}
      </div>
    </div>
  </div>
  <p style="flex:1 1 100%;margin:0;font-size:13px;color:{c.soft}">{note}</p>
</section>
</div>
