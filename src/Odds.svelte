<script>
  // Ten questions from Polymarket, in its own words, with the chance of yes
  import { PAL } from './design.js';
  const c = PAL.Black;
  let { odds, failed } = $props();
  const amount = v => '$' + (v >= 999500 ? Math.round(v / 1e6) + 'M' : Math.round(v / 1e3) + 'K');
  const chance = v => v > 0 && v < 1 ? '<1%' : v > 99 && v < 100 ? '>99%' : Math.round(v) + '%';
</script>

<div style="flex:1.35 1 440px;min-width:0">
  <div style="display:flex;align-items:center;justify-content:space-between;min-height:40px;margin-bottom:6px">
    <h2 style="margin:0;font-size:22px;font-weight:700">Polymarket odds</h2>
    <span style="color:{c.soft}">Chance of yes</span>
  </div>
  {#each odds.list as q (q.u)}
    <a href={q.u} target="_blank" rel="noopener" style="display:block;padding:9px 0 9px">
      <span style="display:flex;align-items:baseline;gap:16px"><span style="flex:1;min-width:0;font-size:15px;line-height:1.25;font-weight:500">{q.q}</span><span style="font-size:13px;color:{c.soft};white-space:nowrap">{amount(q.traded)} traded</span><b style="width:50px;text-align:right;font-size:20px;line-height:1.2">{chance(q.chance)}</b></span>
      <span style="display:block;height:5px;margin-top:7px;background:#2A2A2A"><span style="display:block;height:5px;width:{q.chance}%;background:#FFFFFF"></span></span>
    </a>
  {:else}
    {#if failed || odds.at === 0}<span style="color:{c.soft}">No odds available right now</span>{/if}
  {/each}
</div>
