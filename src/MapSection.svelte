<script>
  // A large video on the left; the world map and the headlines on the right.
  // Started from map-update/reference-map.html, then rearranged and flattened at Avaneesh's request.
  import Player from './Player.svelte';
  import { PAL } from './design.js';
  import CountryCard from './CountryCard.svelte';
  import { COUNTRIES, KEY, beside, level } from './instability.js';
  import { dots as findDots } from './places.js';
  const c = PAL.Black;
  // channels: every channel with its live state; main: the one playing; scores: by country; hot: the country whose card is open
  let { channels, main, news, sound, onsound, onpick, onend, onblocked, smaller, dark, scores, hot, onpoint } = $props();

  let story = $state(null);
  const MARKS = [...new Map(channels.map(x => [x.dot.join(), x.dot])).values()];
  const placed = $derived(findDots(news, channels.map(x => [...x.box, 114, 97]), MARKS));
  const dots = $derived(placed.map(d => {
    const on = d.story.u === story?.u;
    return {
      h: d.story.h, on, x: d.x / 8.4 + '%', y: d.y / 4.14 + '%', z: on ? 4 : 3, size: on ? '18px' : '11px', ring: on ? '3px solid #FFFFFF' : '0', fill: on ? '#E5372C' : '#FFD23F',
      // The best channel for the region that is on the air
      pick: () => { story = d.story; onpick(d.channels.find(id => channels.find(x => x.id === id)?.video) ?? main.id); }
    };
  }));
  const tiles = $derived(channels.map(x => {
    const on = x.id === main.id;
    return { ...x, on, x: x.box[0] / 8.4 + '%', y: x.box[1] / 4.14 + '%', edge: on ? '#E5372C' : '#0D0D0D', bg: on ? '#C8281E' : '#1C1C1C', aria: 'Show ' + x.name, pick: () => { story = null; onpick(x.id); } };
  }));
  // Country cards
  let scroller, W = $state(0), H = $state(0), cardHeight = $state(232);
  const at = $derived(hot && scores[hot] && W ? beside(hot, W, H, cardHeight) : null);
  // On a phone the map is wider than the screen, so it moves to show the country and its card
  $effect(() => {
    if (!at || scroller.scrollWidth <= scroller.clientWidth) return;
    const c = COUNTRIES.find(x => x.code === hot), l = Math.min(c.left * W / 840, at.x), r = Math.max(c.right * W / 840, at.x + 268);
    // Both if they fit, or else the card
    scroller.scrollTo({ left: r - l <= scroller.clientWidth ? (l + r - scroller.clientWidth) / 2 : at.x + 134 - scroller.clientWidth / 2 });
  });
  // Brings the map into view after a tap on a score further down
  export function reveal() {
    const b = scroller.getBoundingClientRect();
    if (b.top < 40 || b.bottom > innerHeight) scroller.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  const top = $derived(story ?? { h: main.h, u: main.u, desk: main.desk });
  const more = $derived((news.find(d => d.name === top.desk)?.items ?? []).filter(a => a.u !== top.u).slice(0, 2));
</script>

<section aria-label="Live channels" class="split" style="display:grid;gap:4px;background:#000000">
  <div class="screen" style="min-width:0;display:flex;flex-direction:column;background:{c.cap};color:{c.capInk}">
    {#if main.video}
      <Player video={main.video} still={main.img} name={main.name} {sound} {onend} {onblocked} />
    {:else}
      {@render dark(main)}
    {/if}
    <div style="flex:1;display:flex;gap:18px;align-items:center;padding:11px 24px 12px"><b style="font-size:16px">{main.name}</b><span>{main.city} {main.time}</span><span style="flex:1"></span>{#if main.video}<button data-sound onclick={onsound} style="padding:0;border:0;background:none;text-align:left;font-weight:700">{sound ? 'Turn sound off' : 'Turn sound on'}</button>{/if}</div>
  </div>
  <div style="min-width:0;display:flex;flex-direction:column;gap:4px">
    <div bind:this={scroller} class="scroller" style="overflow-x:auto;background:#0D0D0D">
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <div class="map-area" onmouseleave={() => onpoint(null)} bind:clientWidth={W} bind:clientHeight={H} style="position:relative;overflow:hidden;aspect-ratio:840/414">
        <!-- The drawing is 25% taller than its scale across, so it is flattened to fit -->
        <img src="/assets/world.svg" alt="World map" style="position:absolute;left:0;top:0;width:100%;height:125%;transform:scaleY(.8);transform-origin:top">
        <!-- The same can be reached with the keyboard from the scores above the headlines -->
        <!-- svelte-ignore a11y_no_static_element_interactions, a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
        <svg viewBox="0 0 840 517.5" preserveAspectRatio="none" role="img" aria-label="Countries shaded by instability score" style="position:absolute;inset:0;width:100%;height:100%" stroke-linejoin="round">
          <rect width="840" height="517.5" fill="transparent" onmouseenter={() => onpoint(null)}></rect>
          {#each COUNTRIES as k (k.code)}{#if scores[k.code]}<path data-code={k.code} d={k.path} fill={level(scores[k.code].score)[2]} stroke="#0D0D0D" stroke-width=".8" vector-effect="non-scaling-stroke" onmouseenter={() => onpoint(k.code)} onclick={() => onpoint(k.code)}></path>{/if}{/each}
          <!-- Drawn last, so no neighbour covers the outline -->
          {#if at}<path d={COUNTRIES.find(k => k.code === hot).path} fill="none" stroke="#FFFFFF" stroke-width="1.8" vector-effect="non-scaling-stroke" style="pointer-events:none"></path>{/if}
        </svg>
        <svg viewBox="0 0 840 414" aria-hidden="true" style="pointer-events:none;position:absolute;inset:0;width:100%;height:100%" fill="none">
          {#each channels as x}<path d="M{x.line[0]} {x.line[1]}L{x.dot[0]} {x.dot[1]}" stroke={x.id === main.id ? '#FF5A4E' : '#8A8A8A'} stroke-width="1.5"></path>{/each}
          {#each MARKS as m}<circle cx={m[0]} cy={m[1]} r="3.5" fill="#FFFFFF"></circle>{/each}
        </svg>
        {#each tiles as t (t.id)}
          <button onclick={t.pick} aria-label={t.aria} aria-pressed={t.on} style="position:absolute;left:{t.x};top:{t.y};width:13.57%;padding:0;border:2px solid {t.edge};box-sizing:border-box;background:{t.bg};color:#FFFFFF;text-align:left">
            {#if t.img}<img src={t.img} onerror={smaller} alt="" style="display:block;width:100%;aspect-ratio:16/9;object-fit:cover">{:else}<span style="display:block;width:100%;aspect-ratio:16/9;background:{c.bg}"></span>{/if}
            <b class="tag" style="display:block;padding:3px 5px 4px;line-height:1.2;white-space:nowrap">{t.short}</b>
          </button>
        {/each}
        {#each dots as d}
          <button onclick={d.pick} class="dot" title={d.h} aria-label={d.h} aria-pressed={d.on} style="position:absolute;left:{d.x};top:{d.y};width:22px;height:22px;margin:-11px 0 0 -11px;padding:0;border:0;background:none;display:grid;place-items:center;z-index:{d.z}"><span style="display:block;box-sizing:border-box;width:{d.size};height:{d.size};border-radius:50%;border:{d.ring};background:{d.fill}"></span></button>
        {/each}
        <div style="pointer-events:none;position:absolute;left:14px;bottom:10px;display:flex;flex-direction:column;gap:7px">
          {#if dots.length}<div style="display:flex;align-items:center;gap:8px"><span style="width:11px;height:11px;border-radius:50%;background:#FFD23F"></span>Today’s stories</div>{/if}
          {#if Object.keys(scores).length}<div style="display:flex;align-items:center;gap:3px"><span style="padding-right:5px">Stable</span>{#each KEY as k}<span style="width:22px;height:11px;background:{k}"></span>{/each}<span style="padding-left:5px">Critical</span></div>{/if}
        </div>
        {#if at}<CountryCard code={hot} country={scores[hot]} x={at.x} y={at.y} bind:height={cardHeight} />{/if}
      </div>
    </div>
    <article style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:5px;padding:12px 24px 14px;background:{c.cap};color:{c.capInk}">
      <h2 style="margin:0;font-size:25px;line-height:1.12;font-weight:700;letter-spacing:-0.012em"><a href={top.u} title={top.h} target="_blank" rel="noopener"><span class="fit two">{top.h}</span></a></h2>
      {#each more as m}<a href={m.u} title={m.h} target="_blank" rel="noopener" style="font-size:15px;color:{c.soft}"><span class="fit one">{m.h}</span></a>{/each}
    </article>
  </div>
</section>

<style>
  .split { grid-template-columns: minmax(0, 780fr) minmax(0, 656fr); }
  .scroller { scroll-margin-top: 50px; }
  .tag { font-size: clamp(11px, .9vw, 13px); }
  /* Long headlines stop here, so the right side never grows taller than the video */
  .two { -webkit-line-clamp: 2; }
  .one { -webkit-line-clamp: 1; }
  /* Too narrow for both: video, then map, then headlines */
  @media (max-width: 1179px) { .split { grid-template-columns: minmax(0, 1fr); } .tag { font-size: 13px; } }
  @media (max-width: 760px) { .map-area { min-width: 700px; } .two { -webkit-line-clamp: 3; } .one { -webkit-line-clamp: 2; } }
</style>
