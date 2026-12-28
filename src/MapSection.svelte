<script>
  // The world map beside a single video. Markup and values from map-update/reference-map.html.
  import Player from './Player.svelte';
  import { PAL } from './design.js';
  import { dots as findDots } from './places.js';
  const c = PAL.Black;
  // channels: every channel with its live state; main: the one playing; reading: address of the headline being read aloud
  let { channels, main, news, reading, sound, onsound, onpick, onend, onblocked, smaller, dark } = $props();

  let story = $state(null);
  const MARKS = [...new Map(channels.map(x => [x.dot.join(), x.dot])).values()];
  const placed = $derived(findDots(news, channels.map(x => [...x.box, 104, 84]), MARKS));
  const dots = $derived(placed.map(d => {
    const on = d.story.u === story?.u || d.story.u === reading;
    return {
      h: d.story.h, on, x: d.x / 8.4 + '%', y: d.y / 5.175 + '%', z: on ? 4 : 3, size: on ? '18px' : '11px', ring: on ? '3px solid #FFFFFF' : '0', fill: on ? '#E5372C' : '#FFD23F',
      // The best channel for the region that is on the air
      pick: () => { story = d.story; onpick(d.channels.find(id => channels.find(x => x.id === id)?.video) ?? main.id); }
    };
  }));
  const tiles = $derived(channels.map(x => {
    const on = x.id === main.id;
    return { ...x, on, x: x.box[0] / 8.4 + '%', y: x.box[1] / 5.175 + '%', edge: on ? '#E5372C' : '#0D0D0D', bg: on ? '#C8281E' : '#1C1C1C', aria: 'Show ' + x.name, pick: () => { story = null; onpick(x.id); } };
  }));
  const top = $derived(story ?? { h: main.h, u: main.u, desk: main.desk });
  const more = $derived((news.find(d => d.name === top.desk)?.items ?? []).filter(a => a.u !== top.u).slice(0, 2));
</script>

<section aria-label="Live channels" style="display:flex;flex-wrap:wrap;gap:4px;background:#000000">
  <div style="flex:840 1 520px;min-width:0;overflow-x:auto;background:#0D0D0D">
    <div style="position:relative;min-width:760px;aspect-ratio:840/517.5">
      <img src="/assets/world.svg" alt="World map" style="position:absolute;inset:0;width:100%;height:100%">
      <svg viewBox="0 0 840 517.5" aria-hidden="true" style="position:absolute;inset:0;width:100%;height:100%" fill="none">
        {#each channels as x}<path d="M{x.line[0]} {x.line[1]}L{x.dot[0]} {x.dot[1]}" stroke={x.id === main.id ? '#FF5A4E' : '#8A8A8A'} stroke-width="1.5"></path>{/each}
        {#each MARKS as m}<circle cx={m[0]} cy={m[1]} r="3.5" fill="#FFFFFF"></circle>{/each}
      </svg>
      {#each tiles as t (t.id)}
        <button onclick={t.pick} aria-label={t.aria} aria-pressed={t.on} style="position:absolute;left:{t.x};top:{t.y};width:12.38%;padding:0;border:2px solid {t.edge};box-sizing:border-box;background:{t.bg};color:#FFFFFF;text-align:left">
          {#if t.img}<img src={t.img} onerror={smaller} alt="" style="display:block;width:100%;aspect-ratio:16/9;object-fit:cover">{:else}<span style="display:block;width:100%;aspect-ratio:16/9;background:{c.bg}"></span>{/if}
          <b style="display:block;padding:3px 6px 4px;font-size:13px;line-height:1.2;white-space:nowrap">{t.short}</b>
        </button>
      {/each}
      {#each dots as d}
        <button onclick={d.pick} class="dot" title={d.h} aria-label={d.h} aria-pressed={d.on} style="position:absolute;left:{d.x};top:{d.y};width:22px;height:22px;margin:-11px 0 0 -11px;padding:0;border:0;background:none;display:grid;place-items:center;z-index:{d.z}"><span style="display:block;box-sizing:border-box;width:{d.size};height:{d.size};border-radius:50%;border:{d.ring};background:{d.fill}"></span></button>
      {/each}
      {#if dots.length}<div style="position:absolute;left:24px;bottom:16px;display:flex;align-items:center;gap:8px"><span style="width:11px;height:11px;border-radius:50%;background:#FFD23F"></span>Today’s stories</div>{/if}
    </div>
  </div>
  <article style="flex:600 1 340px;min-width:0;display:flex;flex-direction:column;background:{c.cap};color:{c.capInk}">
    {#if main.video}
      <Player video={main.video} still={main.img} name={main.name} {sound} {onend} {onblocked} />
    {:else}
      {@render dark(main)}
    {/if}
    <div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:5px;padding:12px 24px 14px">
      <div style="display:flex;gap:18px;align-items:baseline"><b style="font-size:16px">{main.name}</b><span>{main.city} {main.time}</span><span style="flex:1"></span>{#if main.video}<button data-sound onclick={onsound} style="padding:0;border:0;background:none;text-align:left;font-weight:700">{sound ? 'Turn sound off' : 'Turn sound on'}</button>{/if}</div>
      <h2 style="margin:0;font-size:25px;line-height:1.12;font-weight:700;letter-spacing:-0.012em"><a href={top.u} title={top.h} target="_blank" rel="noopener"><span class="fit two">{top.h}</span></a></h2>
      {#each more as m}<a href={m.u} title={m.h} target="_blank" rel="noopener" style="font-size:15px;color:{c.soft}"><span class="fit one">{m.h}</span></a>{/each}
    </div>
  </article>
</section>

<style>
  /* Long headlines stop here, so the video side never grows taller than the map */
  .two { -webkit-line-clamp: 2; }
  .one { -webkit-line-clamp: 1; }
  @media (max-width: 760px) { .two { -webkit-line-clamp: 3; } .one { -webkit-line-clamp: 2; } }
</style>
