<script>
  // Search box for adding any US stock or fund
  import { PAL } from './design.js';
  const c = PAL.Black;
  let { onadd } = $props(); // adds a stock and returns an error message, or nothing
  let q = $state(''), found = $state([]), at = $state(0), note = $state(''), shown = $state(false);
  let timer, turn = 0;

  const look = () => {
    clearTimeout(timer); note = ''; shown = true;
    const mine = ++turn, text = q.trim();
    if (!text) { found = []; return; }
    timer = setTimeout(async () => {
      try {
        const r = await fetch('/api/stocks/search?q=' + encodeURIComponent(text));
        if (!r.ok) throw new Error(r.status);
        const l = await r.json();
        if (mine === turn) { found = l; at = 0; note = l.length ? '' : 'Nothing found'; }
      } catch { if (mine === turn) { found = []; note = 'Search unavailable'; } }
    }, 300);
  };
  const add = async x => { clearTimeout(timer); turn++; q = ''; found = []; note = (await onadd(x)) || ''; };
  const keys = e => {
    if (e.key === 'Escape') { q = ''; found = []; note = ''; }
    else if (e.key === 'Enter' && found[at]) add(found[at]);
    else if (e.key === 'ArrowDown' && found.length) { e.preventDefault(); at = (at + 1) % found.length; }
    else if (e.key === 'ArrowUp' && found.length) { e.preventDefault(); at = (at + found.length - 1) % found.length; }
  };
</script>

<div style="position:relative">
  <input bind:value={q} oninput={look} onkeydown={keys} onfocus={() => { shown = true; }} onblur={() => { shown = false; }} type="text" role="combobox" aria-label="Add a stock" aria-expanded={found.length > 0} aria-controls="found" aria-activedescendant={found[at] ? 'found-' + at : undefined} autocomplete="off" spellcheck="false" placeholder="Add stock" style="box-sizing:border-box;min-height:36px;width:132px;padding:0 10px;border:1px solid {c.soft};background:{c.head};color:{c.ink};border-radius:0;font:inherit">
  {#if shown && (found.length || note)}
    <!-- mousedown keeps the box focused, so the list is still there for the click -->
    <div id="found" role="listbox" tabindex="-1" onmousedown={e => e.preventDefault()} style="position:absolute;z-index:5;top:35px;right:0;width:280px;max-width:calc(100vw - 48px);box-sizing:border-box;border:1px solid {c.soft};background:{c.head}">
      {#each found as x, k}
        <button role="option" id="found-{k}" tabindex="-1" aria-selected={k === at} onclick={() => add(x)} onmouseenter={() => { at = k; }} style="display:flex;gap:10px;width:100%;padding:7px 10px;border:0;text-align:left;background:{k === at ? c.line : 'none'}"><b style="flex:none;min-width:52px">{x.s}</b><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">{x.n}</span></button>
      {/each}
      {#if note}<div role="status" style="padding:7px 10px">{note}</div>{/if}
    </div>
  {/if}
</div>
