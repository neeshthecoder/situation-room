import { recall, save } from './memory.js';

// Headlines by desk from publishers' RSS feeds. Source list approved 28 December 2026.
const FEEDS = {
  'Washington': [
    ['NPR', 'https://feeds.npr.org/1014/rss.xml'],
    ['NPR', 'https://feeds.npr.org/1001/rss.xml'], // general news, so big stories show up sooner
    ['PBS NewsHour', 'https://www.pbs.org/newshour/feeds/rss/politics'],
    ['CBS News', 'https://www.cbsnews.com/latest/rss/politics'],
    ['CBS News', 'https://www.cbsnews.com/latest/rss/main'],
    ['New York Times', 'https://rss.nytimes.com/services/xml/rss/nyt/Politics.xml'],
    ['Washington Post', 'https://feeds.washingtonpost.com/rss/politics']],
  'Middle East': [
    ['BBC News', 'https://feeds.bbci.co.uk/news/world/middle_east/rss.xml'],
    ['France 24', 'https://www.france24.com/en/middle-east/rss'],
    ['New York Times', 'https://rss.nytimes.com/services/xml/rss/nyt/MiddleEast.xml'],
    ['The National', 'https://www.thenationalnews.com/arc/outboundfeeds/rss/category/news/mena/?outputType=xml']],
  'Europe': [
    ['BBC News', 'https://feeds.bbci.co.uk/news/world/europe/rss.xml'],
    ['DW', 'https://rss.dw.com/rdf/rss-en-eu'],
    ['France 24', 'https://www.france24.com/en/europe/rss'],
    ['Kyiv Independent', 'https://kyivindependent.com/news-archive/rss/'],
    ['New York Times', 'https://rss.nytimes.com/services/xml/rss/nyt/Europe.xml']],
  'Asia': [
    ['BBC News', 'https://feeds.bbci.co.uk/news/world/asia/rss.xml'],
    ['CNA', 'https://www.channelnewsasia.com/api/v1/rss-outbound-feed?_format=xml&category=6511'],
    ['Japan Times', 'https://www.japantimes.co.jp/feed/'],
    ['Focus Taiwan', 'https://feeds.feedburner.com/rsscna/engnews'],
    ['DW', 'https://rss.dw.com/rdf/rss-en-asia']],
  'AI': [
    ['CNBC', 'https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=19854910'],
    ['TechCrunch', 'https://techcrunch.com/category/artificial-intelligence/feed/'],
    ['New York Times', 'https://rss.nytimes.com/services/xml/rss/nyt/Technology.xml'],
    ['BBC News', 'https://feeds.bbci.co.uk/news/technology/rss.xml']],
  'Deals': [
    ['Financial Times', 'https://www.ft.com/mergers-acquisitions?format=rss'],
    ['Wall Street Journal', 'https://feeds.content.dowjones.io/public/rss/WSJcomUSBusiness'],
    ['CNBC', 'https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=10000664'],
    ['BBC News', 'https://feeds.bbci.co.uk/news/business/rss.xml']]
};
const HOUR = 36e5;
const MAX_AGE = { AI: 96 * HOUR, Deals: 240 * HOUR }; // the rest: two days

// Not news stories: opinion, bulletins, quizzes, investing tips, first-person features
const SKIP = /\?$|: how |[a-z]\. [A-Z].*\.$|^\d+\/\d+\/\d{4}|^(why|what|how|who|where|when|inside|meet) |^(live|[\w ]+ (news|latest|live)): |^(opinion|watch|video|podcast|quiz|letters?|analysis: watch|the papers|in pictures|photos?)\b|\b(news bulletin|week in (politics|pictures)|cartoonists?|crossword|our portfolio|portfolio|cramer|stocks? to (buy|watch)|top picks|how to|newsletter|general staff: russia has lost)\b|(shares|market) close (up|down)/i;
// These feeds also carry foreign and local stories, so Washington needs a sign of US government
const US = /\b(Trump|Vance|Congress\w*|Senat\w+|House|Republicans?|Democrat\w*|GOP|White House|Supreme Court|Pentagon|Justice Department|State Department|Treasury|Homeland|FBI|CIA|ICE|DOJ|EPA|FDA|CDC|Fed|federal|Lawmakers?|Capitol|administration|cabinet|governors?|Medicaid|Medicare|midterms?|shutdown|tariffs?|Bessent|Rubio|Hegseth|Leavitt|U\.?S\.?|America\w*)\b/;
const AI = /\b(AI|A\.I\.|artificial intelligence|Nvidia|OpenAI|Anthropic|DeepMind|xAI|Mistral|TSMC|AMD|SK Hynix|Super Micro|chatbots?|chips?|chipmakers?|data cent(er|re)s?|semiconductors?|Megaspeed)\b/i;
const MODEL_RELEASE = /\b(launch(es|ed)?|releas(es|ed)|unveil(s|ed)|introduc(es|ed)|debuts?|rolls? out)\b.*\b(model|GPT|Gemini|Claude|Llama|Grok|app|feature|assistant)\b/i;
const DEALS = /\b(acqui(res?|red|ring|sitions?)|merg(es?|ed|er|ers|ing)|takeovers?|buyouts?|(to|will|agrees to|set to) buy|buys\b|buying\b|bids? (to|for)|(final|rival|hostile) (bid|offer)|sells? .*(stake|unit|business|arm|division)|(selling|to sell) .*(stake|unit|business|arm|division)|stake (in|to|sale))\b/i;
const NOT_DEALS = /\b(trade deal|peace deal|buy now|home ?buy|write-?downs?|writes? down|shoppers|holiday)\b/i;

const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', ndash: '–', mdash: '—', hellip: '…', pound: '£', euro: '€' };
const decode = s => s.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (all, x, d, n) => x ? String.fromCodePoint(parseInt(x, 16)) : d ? String.fromCodePoint(+d) : NAMED[n] ?? all);
const text = s => decode((s ?? '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')).replace(/<\/?[a-z][^>]*>/gi, '').replace(/\s+/g, ' ').trim();

export function parse(xml) {
  return (xml.match(/<item[\s>][\s\S]*?<\/item>/g) ?? []).map(i => ({
    h: text(i.match(/<title[^>]*>([\s\S]*?)<\/title>/)?.[1]),
    u: text(i.match(/<link[^>]*>([\s\S]*?)<\/link>/)?.[1]),
    s: text(i.match(/<description[^>]*>([\s\S]*?)<\/description>/)?.[1]).slice(0, 400),
    t: Date.parse(text(i.match(/<(pubDate|dc:date)[^>]*>([\s\S]*?)<\/\1>/)?.[2]))
  })).filter(s => s.h && /^https?:\/\//.test(s.u) && s.t);
}

// Two headlines are the same story when they share enough of their distinctive words
const COMMON = new Set('a an the and or but of to in on at for from by with as is are was be been it its his her their he she they who what how why when after over amid into not no new says say said will would could may can has have had that this than more most out up down off about against us u.s year years day first'.split(' '));
export const words = h => new Set(h.toLowerCase().replace(/[’']s\b/g, '').replace(/a\.i\./g, 'ai').split(/[^\p{L}\p{N}.]+/u).map(w => w.replace(/^\.+|\.+$/g, '')).filter(w => w.length > 1 && !COMMON.has(w)).map(w => w.length > 4 ? w.replace(/(ing|ed|es|e|s|ian|ians|ia|i)$/, '') : w));
export const same = (a, b) => {
  let n = 0;
  for (const w of a) if (b.has(w)) n++;
  return n >= 3 && n / Math.min(a.size, b.size) >= .45;
};
// Outlets word headlines differently, so also look for one headline's words in the other's summary
const within = (a, b) => { let n = 0; for (const w of a.w) if (b.all.has(w)) n++; return n >= 4 && n / a.w.size >= .55; };
export const sameStory = (a, b) => same(a.w, b.w) || within(a, b) || within(b, a);

export function choose(byDesk, now) {
  const taken = [];
  const out = {};
  // The filtered desks pick first, so their stories are not used up by the general ones
  for (const desk of ['Deals', 'AI', 'Washington', 'Middle East', 'Europe', 'Asia']) {
    const stories = (byDesk[desk] ?? []).filter(s => now - s.t < (MAX_AGE[desk] ?? 48 * HOUR) && s.t < now + HOUR && !SKIP.test(s.h)
      && (desk !== 'Washington' || US.test(s.h))
      && (desk !== 'AI' || (AI.test(s.h) && !MODEL_RELEASE.test(s.h)))
      && (desk !== 'Deals' || (DEALS.test(s.h) && !NOT_DEALS.test(s.h))))
      .map(s => ({ ...s, w: words(s.h), all: words(s.h + ' ' + (s.s ?? '')) })).sort((a, b) => b.t - a.t);
    // Two words that are rare on this desk, such as a company and a place, also mark the same story
    const seen = {};
    for (const s of stories) for (const w of s.w) seen[w] = (seen[w] ?? 0) + 1;
    const rare = (a, b) => [...a.w].filter(w => b.w.has(w) && seen[w] <= 4 && !/^[\d.]+$/.test(w)).length >= 2;
    const groups = [];
    for (const s of stories) {
      const g = groups.find(g => g.some(x => sameStory(x, s) || rare(x, s)));
      if (g) g.push(s); else groups.push([s]);
    }
    // Newer is better, and each further outlet covering a story counts like six hours
    const slow = desk === 'Deals' ? 4 : 1;
    const rank = g => (now - g[0].t) / HOUR / slow - 6 * (new Set(g.map(s => s.m)).size - 1);
    groups.sort((a, b) => rank(a) - rank(b));
    const picks = [], count = {};
    for (const g of groups) {
      if (picks.length === 5) break;
      if (taken.some(x => g.some(s => sameStory(x, s)))) continue;
      const s = g.find(s => (count[s.m] ?? 0) < 2);
      if (!s) continue;
      count[s.m] = (count[s.m] ?? 0) + 1;
      picks.push(s);
      taken.push(...g);
    }
    out[desk] = picks;
  }
  return Object.keys(FEEDS).map(name => ({ name, items: out[name].map(({ h, m, u, old }) => ({ h, m, u, ...(old && { old }) })) }));
}

const EVERY = 10 * 60000;
const good = new Map(); // address -> { stories, at }: the last good copy of each feed
let checked = 0, pending, answer;

export async function refresh(now = Date.now()) {
  const byDesk = {};
  await Promise.all(Object.entries(FEEDS).flatMap(([desk, feeds]) => feeds.map(async ([m, url]) => {
    const load = async () => { try {
      const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; personal RSS reader)' }, signal: AbortSignal.timeout(12000) });
      if (!r.ok) throw new Error(`answered ${r.status}`);
      const stories = parse(await r.text());
      if (!stories.length) throw new Error('had no stories');
      good.set(url, { stories, at: now });
      save('feed ' + url, good.get(url));
    } catch (e) { console.warn(`${desk}, ${m}: ${e.message}`); } };
    // A slow feed does not hold up the others; when it does arrive, it is used next time
    await Promise.race([load(), new Promise(r => setTimeout(r, 4000))]);
    const last = good.get(url) ?? recall('feed ' + url);
    // After an hour of failures, say how old the copy is
    if (last) (byDesk[desk] ??= []).push(...last.stories.map(s => ({ ...s, m, ...(now - last.at > HOUR && { old: last.at }) })));
  })));
  answer = { at: now, desks: choose(byDesk, now) };
  checked = Date.now();
  save('news', answer);
  return answer;
}

// Every story in the last good copy of each feed, once, for the instability scores
export const stories = () => [...new Map(Object.values(FEEDS).flat().flatMap(([, url]) => (good.get(url) ?? recall('feed ' + url))?.stories ?? []).map(s => [s.h, { h: s.h, t: s.t }])).values()];

// Answers at once with what it has, refreshing in the background when that is over ten minutes old.
// After a long sleep it waits for the new list instead.
export function headlines() {
  if (!answer && (answer = recall('news'))) checked = answer.at;
  if (answer && Date.now() - checked < EVERY) return Promise.resolve(answer);
  pending ??= refresh().finally(() => { pending = undefined; });
  return answer && Date.now() - checked < 3 * EVERY ? Promise.resolve(answer) : pending;
}
export const keepFresh = () => { headlines(); setInterval(headlines, 60000).unref(); };
