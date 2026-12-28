<script>
  // The white card beside a country on the map
  import { NAMES, CARD, level } from './instability.js';
  let { code, country, x, y, height = $bindable() } = $props();
  const [name, color] = $derived(level(country.score));
  const parts = $derived([['Unrest', 'unrest'], ['Conflict', 'conflict'], ['Security', 'security'], ['Information', 'information']].map(([n, k]) => ({ n, v: country.parts[k] })));
  // Blank until there are 24 hours of history
  const move = $derived(country.change === null ? '' : country.change ? (country.change > 0 ? 'Up ' : 'Down ') + Math.abs(country.change) + ' in 24 hours' : 'No change in 24 hours');
</script>

<div role="status" bind:offsetHeight={height} style="position:absolute;left:{x}px;top:{y}px;width:{CARD}px;box-sizing:border-box;padding:12px 14px 13px;background:#FFFFFF;color:#0D0D0D;pointer-events:none;z-index:6">
  <div style="display:flex;align-items:baseline;justify-content:space-between"><b style="font-size:18px">{NAMES[code]}</b><b style="font-size:30px;line-height:1">{country.score}</b></div>
  <div style="display:flex;justify-content:space-between;margin-bottom:9px"><span>{name}</span><span>{move}</span></div>
  <div style="display:grid;grid-template-columns:78px 1fr 26px;align-items:center;gap:3px 8px">
    {#each parts as p}
      <span>{p.n}</span>
      {#if p.v === null}<span style="grid-column:span 2;text-align:right">No data</span>
      {:else}<span style="height:7px;background:#E2E2E2"><span style="display:block;height:7px;width:{p.v}%;background:#0D0D0D"></span></span><b style="text-align:right">{Math.round(p.v)}</b>{/if}
    {/each}
  </div>
  <div style="display:flex;gap:2px;height:10px;margin:10px 0 5px"><span style="width:{country.usual}%;background:#8C8C8C"></span><span style="width:{country.events}%;background:#0D0D0D"></span><span style="width:{country.extra}%;background:{color}"></span></div>
  <div style="font-size:13px;line-height:1.3">Usual risk {country.usual}, today’s events {country.events}, boosts and minimums {country.extra}</div>
</div>
