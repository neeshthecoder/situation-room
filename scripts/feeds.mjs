// Tests candidate news feeds. Usage: npm run feeds
const F = `Washington|NPR Politics|https://feeds.npr.org/1014/rss.xml
Washington|PBS NewsHour Politics|https://www.pbs.org/newshour/feeds/rss/politics
Washington|NBC News Politics|https://feeds.nbcnews.com/nbcnews/public/politics
Washington|CBS News Politics|https://www.cbsnews.com/latest/rss/politics
Washington|ABC News Politics|https://abcnews.go.com/abcnews/politicsheadlines
Washington|Politico|https://rss.politico.com/politics-news.xml
Washington|The Hill|https://thehill.com/homenews/feed/
Washington|New York Times Politics|https://rss.nytimes.com/services/xml/rss/nyt/Politics.xml
Washington|Washington Post Politics|https://feeds.washingtonpost.com/rss/politics
Washington|Roll Call|https://rollcall.com/feed/
Middle East|BBC Middle East|https://feeds.bbci.co.uk/news/world/middle_east/rss.xml
Middle East|Al Jazeera|https://www.aljazeera.com/xml/rss/all.xml
Middle East|France 24 Middle East|https://www.france24.com/en/middle-east/rss
Middle East|New York Times Middle East|https://rss.nytimes.com/services/xml/rss/nyt/MiddleEast.xml
Middle East|Guardian Middle East|https://www.theguardian.com/world/middleeast/rss
Middle East|Times of Israel|https://www.timesofisrael.com/feed/
Middle East|The National|https://www.thenationalnews.com/arc/outboundfeeds/rss/category/news/mena/?outputType=xml
Middle East|Arab News|https://www.arabnews.com/cat/2/rss.xml
Europe|BBC Europe|https://feeds.bbci.co.uk/news/world/europe/rss.xml
Europe|Guardian Europe|https://www.theguardian.com/world/europe-news/rss
Europe|DW Europe|https://rss.dw.com/rdf/rss-en-eu
Europe|France 24 Europe|https://www.france24.com/en/europe/rss
Europe|Euronews|https://www.euronews.com/rss?level=theme&name=news
Europe|New York Times Europe|https://rss.nytimes.com/services/xml/rss/nyt/Europe.xml
Europe|Kyiv Independent|https://kyivindependent.com/news-archive/rss/
Europe|Politico Europe|https://www.politico.eu/feed/
Asia|BBC Asia|https://feeds.bbci.co.uk/news/world/asia/rss.xml
Asia|CNA Asia|https://www.channelnewsasia.com/api/v1/rss-outbound-feed?_format=xml&category=6511
Asia|Nikkei Asia|https://asia.nikkei.com/rss/feed/nar
Asia|Japan Times|https://www.japantimes.co.jp/feed/
Asia|Focus Taiwan|https://feeds.feedburner.com/rsscna/engnews
Asia|DW Asia|https://rss.dw.com/rdf/rss-en-asia
Asia|New York Times Asia|https://rss.nytimes.com/services/xml/rss/nyt/AsiaPacific.xml
Asia|France 24 Asia|https://www.france24.com/en/asia-pacific/rss
Asia|Guardian Asia|https://www.theguardian.com/world/asia-pacific/rss
Asia|Yonhap|https://en.yna.co.kr/RSS/news.xml
AI|CNBC Technology|https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=19854910
AI|TechCrunch AI|https://techcrunch.com/category/artificial-intelligence/feed/
AI|The Verge AI|https://www.theverge.com/rss/ai-artificial-intelligence/index.xml
AI|Ars Technica AI|https://arstechnica.com/ai/feed/
AI|Guardian AI|https://www.theguardian.com/technology/artificialintelligenceai/rss
AI|New York Times Technology|https://rss.nytimes.com/services/xml/rss/nyt/Technology.xml
AI|BBC Technology|https://feeds.bbci.co.uk/news/technology/rss.xml
AI|Bloomberg Technology|https://feeds.bloomberg.com/technology/news.rss
AI|The Register|https://www.theregister.com/headlines.atom
AI|Wired AI|https://www.wired.com/feed/tag/ai/latest/rss
AI|MIT Technology Review|https://www.technologyreview.com/feed/
Deals|New York Times DealBook|https://rss.nytimes.com/services/xml/rss/nyt/Dealbook.xml
Deals|CNBC Finance|https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=10000664
Deals|CNBC Deals|https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=10000108
Deals|Bloomberg Markets|https://feeds.bloomberg.com/markets/news.rss
Deals|Bloomberg Deals|https://feeds.bloomberg.com/deals/news.rss
Deals|Financial Times M&A|https://www.ft.com/mergers-acquisitions?format=rss
Deals|Guardian M&A|https://www.theguardian.com/business/mergers-and-acquisitions/rss
Deals|WSJ Markets|https://feeds.content.dowjones.io/public/rss/RSSMarketsMain
Deals|WSJ US Business|https://feeds.content.dowjones.io/public/rss/WSJcomUSBusiness
Deals|BBC Business|https://feeds.bbci.co.uk/news/business/rss.xml
Deals|New York Times Business|https://rss.nytimes.com/services/xml/rss/nyt/Business.xml`.split('\n').map(l => l.split('|'));
const DEAL = /\b(acqui\w*|merg\w*|takeover|buyout|buys?|to buy|bid|deal|stake|sell(s|ing)? .*(unit|business|arm))\b/i;
const AI = /\b(AI|A\.I\.|artificial intelligence|Nvidia|OpenAI|Anthropic|chips?|chipmaker|data cent(er|re)s?|semiconductors?)\b/i;
const clean = s => (s ?? '').replace(/<!\[CDATA\[|\]\]>/g, '').replace(/<[^>]+>/g, '').replace(/&#x([\da-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(d)).replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&').trim();
const out = await Promise.all(F.map(async ([desk, name, url]) => {
  try {
    const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; personal RSS reader)' }, signal: AbortSignal.timeout(12000) });
    const t = await r.text();
    const items = (t.match(/<(item|entry)[\s>][\s\S]*?<\/\1>/g) ?? []).map(i => ({
      h: clean(i.match(/<title[^>]*>([\s\S]*?)<\/title>/)?.[1]),
      u: clean(i.match(/<link[^>]*>([^<\s][\s\S]*?)<\/link>/)?.[1] || i.match(/<link[^>]*href="([^"]+)"/)?.[1]),
      d: Date.parse(clean(i.match(/<(pubDate|dc:date|published|updated)[^>]*>([\s\S]*?)<\/\1>/)?.[2]))
    }));
    if (!items.length) return [desk, name, `FAILS: status ${r.status}, no stories`];
    const now = Date.now(), dates = items.map(i => i.d).filter(Boolean), age = ((now - Math.max(...dates)) / 36e5).toFixed(1);
    const day = dates.filter(d => now - d < 864e5).length, want = desk === 'Deals' ? DEAL : desk === 'AI' ? AI : null;
    const hits = want ? items.filter(i => want.test(i.h)) : items;
    return [desk, name, `${items.length} stories, newest ${age} h, ${day} in 24 h${want ? `, ${hits.length} on topic` : ''}, ${(() => { try { return new URL(items[0].u).hostname; } catch { return 'NO LINK'; } })()}`, hits.slice(0, desk === 'Deals' ? 5 : 2).map(i => i.h)];
  } catch (e) { return [desk, name, 'FAILS: ' + e.message]; }
}));
for (const [d, n, s, h] of out) { console.log(`${d} | ${n} | ${s}`); h?.forEach(x => console.log('     ' + x)); }
