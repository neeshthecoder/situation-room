import { recall, save } from './memory.js';

// Finds each channel's current live stream. Channel IDs are permanent; handles and video IDs are not.
export const CHANNELS = {
  aje: 'UCNye-wNBqNL5ZzHSJj3l8Bg',
  nbc: 'UCeY0bbntWzzVIaj2z3QigXg',
  dw: 'UCknLrEdhRCp1aegoMqRaCZg',
  bbc: 'UC16niRr50-MSBwiO3YDb3RA',
  bbg: 'UCIALMKvObZNtJ6AmdCLP7Lg',
  f24: 'UCQfwfsi5VrQ8yKZ-UWmAEFg',
  sky: 'UCoMdktPbSTixAyNGwb-UYkQ',
  eur: 'UCSrZ3UV4jOidv8ppoVuvW9Q',
  cna: 'UC83jt4dlz1Gjl58fzQrrKZg'
};

// status: 'live', 'offline' (nothing on air) or 'blocked' (on air, but not allowed outside YouTube)
export async function findLive(channel) {
  const r = await fetch(`https://www.youtube.com/channel/${channel}/live`, {
    headers: { 'accept-language': 'en-US' },
    signal: AbortSignal.timeout(10000)
  });
  if (!r.ok) throw new Error(`YouTube answered ${r.status}`);
  const t = await r.text();
  // A consent or robot check page has neither of these, and says nothing about the channel
  const canonical = t.match(/<link rel="canonical" href="([^"]*)"/)?.[1];
  if (!canonical) throw new Error('YouTube sent an unexpected page');
  const video = canonical.match(/watch\?v=([\w-]{11})$/)?.[1];
  if (!video || !t.includes('"isLive":true')) return { status: 'offline' };
  return { status: t.includes('"playableInEmbed":false') ? 'blocked' : 'live', video };
}

const KEEP = 5 * 60000;
let last = {}, checked = 0, pending;

// All channels, checked at most every five minutes. If a check fails, the last good answer stays.
export function liveChannels() {
  if (!checked) ({ last, checked } = recall('live') ?? { last, checked });
  if (Date.now() - checked < KEEP) return Promise.resolve(last);
  return pending ??= Promise.all(Object.entries(CHANNELS).map(async ([id, channel]) => {
    try { return [id, await findLive(channel)]; }
    catch (e) { console.warn(`live check failed for ${id}: ${e.message}`); return [id, last[id] ?? { status: 'unknown' }]; }
  })).then(l => {
    last = Object.fromEntries(l);
    // If any channel has no answer at all, try again after 30 seconds
    checked = Date.now() - (l.some(([, v]) => v.status === 'unknown') ? KEEP - 30000 : 0);
    save('live', { last, checked });
    return last;
  }).finally(() => { pending = undefined; });
}
