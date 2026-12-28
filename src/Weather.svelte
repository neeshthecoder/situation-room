<script>
  // City, temperature and conditions. Asks for the location once, remembers it, and takes a typed city instead.
  import { onMount, tick } from 'svelte';
  import { PAL } from './design.js';
  const c = PAL.Black;
  const WORDS = [[0, 'clear'], [2, 'partly cloudy'], [3, 'cloudy'], [48, 'fog'], [57, 'drizzle'], [67, 'rain'], [77, 'snow'], [82, 'showers'], [86, 'snow showers'], [99, 'thunderstorms']];
  const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

  let place = $state(read('place'));
  let sky = $state(null); // { temp, code, at }
  let editing = $state(false), typed = $state(''), problem = $state(''), box = $state();

  const ask = async url => { const r = await fetch(url, { signal: AbortSignal.timeout(10000) }); if (!r.ok) throw new Error(r.status); return r.json(); };
  const load = async () => {
    if (!place) return;
    const p = place;
    try {
      const { current } = await ask(`https://api.open-meteo.com/v1/forecast?latitude=${p.lat}&longitude=${p.lon}&current=temperature_2m,weather_code&temperature_unit=${p.f ? 'fahrenheit' : 'celsius'}`);
      if (p === place) sky = { temp: Math.round(current.temperature_2m), code: current.weather_code, at: Date.now() };
    } catch {}
  };
  const set = p => { place = p; sky = null; save('place', p); load(); };

  onMount(() => {
    load();
    if (!place && !read('asked') && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(async ({ coords }) => {
        save('asked', true);
        // Two decimals is about a kilometre: enough for weather
        const lat = +coords.latitude.toFixed(2), lon = +coords.longitude.toFixed(2);
        let name = 'Here', f = true;
        try {
          const r = await ask(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`);
          name = r.locality || r.city || name; f = r.countryCode === 'US';
        } catch {}
        if (!place) set({ name, lat, lon, f });
      }, () => save('asked', true), { timeout: 15000, maximumAge: 36e5 });
    }
    const t = setInterval(load, 15 * 60000);
    return () => clearInterval(t);
  });

  const edit = async () => { typed = ''; problem = ''; editing = true; await tick(); box.focus(); };
  const find = async e => {
    e.preventDefault();
    const [city, ...rest] = typed.split(',').map(s => s.trim()), area = rest.join(' ').toLowerCase();
    if (!city) { editing = false; return; }
    try {
      const { results = [] } = await ask(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=20&language=en`);
      const has = r => [r.admin1, r.country, r.country_code].some(x => x?.toLowerCase().startsWith(area));
      const best = (area ? results.filter(has) : results).sort((a, b) => (b.population ?? 0) - (a.population ?? 0))[0];
      if (!best) { problem = 'City not found'; return; }
      set({ name: best.name, lat: +best.latitude.toFixed(2), lon: +best.longitude.toFixed(2), f: best.country_code === 'US' });
      editing = false;
    } catch { problem = 'Search unavailable'; }
  };
  const old = $derived(sky && Date.now() - sky.at > 36e5);
  const label = $derived(!place ? 'Set your city' : !sky ? place.name : `${place.name} ${sky.temp}°, ${WORDS.find(([n]) => sky.code <= n)?.[1] ?? ''}`);
</script>

{#if editing}
  <form onsubmit={find} style="display:flex;gap:8px;align-items:center;font-size:15px">
    <input bind:this={box} bind:value={typed} aria-label="City" placeholder="City, state or country" onkeydown={e => e.key === 'Escape' && (editing = false)} style="box-sizing:border-box;width:170px;height:20px;padding:0 6px;border:1px solid {c.soft};border-radius:0;background:{c.head};color:{c.ink};font:inherit">
    {#if problem}<span role="alert">{problem}</span>{/if}
  </form>
{:else}
  <button onclick={edit} title="Change city" style="padding:0;border:0;background:none;text-align:left;font-size:15px">{label}</button>
{/if}
