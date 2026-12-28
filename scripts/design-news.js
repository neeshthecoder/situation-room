// The headlines in design/reference.html, used only to compare the app with the design
const KI='https://kyivindependent.com/',KT='https://www.khaleejtimes.com/world/mena/us-israel-iran-saudi-arabia-yemen-war-live-updates-december-27-2026',FT='https://focustaiwan.tw/',TT='https://www.taipeitimes.com/News/';
export const H = {
 'Washington': [
  ['Trump will let the AI chip export bill become law unsigned','UPI','https://www.upi.com/Top_News/US/2026/12/27/artificial-intelligence-microchips-china/8291798417474/'],
  ['Lawmakers warn Trump against military action in Cuba','NBC News','https://www.nbcnews.com/world/cuba/lawmakers-warn-trump-military-action-cuba-warship-planes-florida-rcna616569'],
  ['At least 22 Air Force tankers have flown to Florida','AFP data, via Yahoo','https://www.yahoo.com/news/politics/article/lawmakers-from-both-parties-warn-trump-against-attacking-cuba-as-us-military-aircraft-mass-in-florida-183824576.html'],
  ['Critics say Trump gave in to China on chips','Benzinga','https://www.benzinga.com/markets/tech/26/12/64443360/trump-lets-chip-export-bill-become-law-unsigned-lawmakers-analysts-react'],
  ['Havana promises no surrender as US forces gather','ABC Australia','https://www.abc.net.au/news/2026-12-28/us-cuba-manoeuvres-prompt-politicians-speak-out-against-invasion/107540014']],
 'Middle East': [
  ['Houthis hit a power substation in Jeddah','Arab News','https://www.arabnews.com/saudi-arabia/houthis-target-power-facility-in-jeddah-coalition-says-3017944'],
  ['Hezbollah confirms its chief of staff was killed','ABC News','https://abcnews.com/International/live-updates/iran-live-updates-bulk-carrier-hit-projectile-strait/?id=139085063'],
  ['Iran’s navy chief counts 112 ships damaged by mines','Dawn','https://www.dawn.com/live/iran-israel-war'],
  ['Houthis report 18 dead in Taiz; government denies role','Khaleej Times',KT],
  ['Two tankers caught fire near Hormuz, Iran says','Gulf News','https://gulfnews.com/world/mena/middle-east-war-10-key-updates-for-uae-residents-this-evening-december-27-1.500797551']],
 'Europe': [
  ['Ukraine reported to hit a military post in Sochi','Kyiv Independent',KI+'ukrainian-forces-strike-russian-military-post-in-sochi-reports-say/'],
  ['Missiles reported to hit a Smolensk aerospace plant','Kyiv Independent',KI+'ukrainian-missiles-reportedly-strike-russian-aerospace-plant-in-smolensk/'],
  ['Serbian student movement claims the presidency','PBS NewsHour','https://www.pbs.org/newshour/world/serbia-votes-in-presidential-election-as-students-remove-parts-of-vucics-power-structure'],
  ['Finland confirms it shot down a Russian cruise missile','Kyiv Independent',KI+'finland-confirms-russian-kh-101-cruise-missile-violated-national-airspace/'],
  ['Slovak government plane lands in Moscow','Kyiv Independent',KI+'slovak-government-plane-lands-in-moscow-amid-reports-that-pm-fico-planning-another-putin-visit/']],
 'Asia': [
  ['US calls China’s patrols east of Taiwan coercive','Focus Taiwan',FT+'politics/202612280006'],
  ['Suspected Chinese sea drone found in Penghu','Taipei Times',TT+'taiwan/archives/2026/12/28/2003870207'],
  ['Asian shares slip on US chip curbs','Associated Press','https://www.clickondetroit.com/business/2026/12/28/asian-shares-and-us-futures-slip-while-oil-prices-rise-as-a-tumultuous-year-winds-down/'],
  ['Taiwan pulls 47 satellite antennas over China fears','Focus Taiwan',FT+'sci-tech/202612270006'],
  ['Japanese minister admits failures in army scandal','Taipei Times',TT+'front/archives/2026/12/27/2003870154']],
 'AI': [
  ['Nvidia heads for its first losing year since 2022','Motley Fool','https://www.fool.com/investing/2026/12/27/nvidia-stock-is-closing-out-a-losing-year-here-s-where-i-think-it-will-be-in-3-years/'],
  ['OpenAI says an employee prompted its “rogue” agents','Business Standard','https://business-standard.com/amp/technology/artificial-intelligence/employee-action-prompted-experimental-ai-agents-to-pursue-own-goals-openai-126122500103_1.html'],
  ['Google and Amazon chips forecast to outship GPUs in 2027','Digitimes','https://digitimes.com/news/a20261228PD203/google-2027-chips-amazon-hbm.html'],
  ['Nvidia reported to give Amazon 364 days to pay','Matrix News','https://web.matrixnews.in/news/eqzoxdg5b6u42/nvidia-shifts-toward-delayed-payments-and-owning-ai-systems'],
  ['SK Hynix puts $10bn into an outside AI fund','Boston Report','https://thebostonreport.com/2026/12/26/sk-hynix-10-billion-ai-semiconductor-fund-2027']],
 'Deals': [
  ['Imperial Brands leans toward £30bn Altria and JT offer','Japan Times','https://www.japantimes.co.jp/business/2026/12/25/companies/imperial-brands-takeover-talks/'],
  ['Capital One to buy Cars.com for $993m in cash','CNBC','https://www.cnbc.com/2026/12/21/capital-one-cars-dot-com-acquisition.html'],
  ['Ares agrees to buy XPLR Infrastructure at $11 a unit','Financial Frontier','https://kellyabbott1.substack.com/p/financial-frontier-daily-2026-12-24'],
  ['Cohere and Aleph Alpha complete their merger','i10X','https://i10x.ai/news/ai-funding-this-week-cohere-aleph-alpha-sk-hynix-sap-dec-27-2026'],
  ['AstraZeneca to buy Rhythm for $10.1bn','StockTitan','https://www.stocktitan.net/articles/biggest-mergers-and-acquisitions-2026-largest-deals-status']]
};

export const news = { at: 0, desks: Object.entries(H).map(([name, l]) => ({ name, items: l.map(a => ({ h: a[0], m: a[1], u: a[2] })) })) };

// The tables in the reference
const US = [['S&P 500','7,430.93',.71],['Nasdaq','25,187.15',.63],['Dow','50,539.15',.86],['10-year yield','5.03%',null]];
const COMM = [['Brent crude','$88.24',.1],['US crude','$80.97',.1],['Yen per dollar','162.24',.2],['Dollars per euro','1.0684',-.1],['Bitcoin','$48,397',-1.76]];
const WEEK = [{"d": "Mon", "t": "Goods trade, 2 and 5-year auctions"}, {"d": "Tue", "t": "Consumer confidence, home prices"}, {"d": "Wed", "t": "Minutes of the Fed’s December meeting"}, {"d": "Thu", "t": "Jobless claims, China factory survey"}, {"d": "Fri", "t": "US markets closed, chip export law begins"}];
export const NOTE = 'US prices are the 24 December close. Oil, currencies and bitcoin are from early Monday.';
export const prices = { us: US, comm: COMM, week: WEEK, asOf: [], note: NOTE };

const W = [['NVIDIA','141.83',1.02,.72],['Tesla','393.52',-.5,-.13],['Palantir','208.16',.33,.16],['AMD','481.10',-6.52,-1.34],['Apple','345.67',3.24,.95],['Microsoft','466.63',6.42,1.4],['Meta','736.89',6.67,.91],['Alphabet','292.91',3.49,1.21],['Amazon','274.21',.97,.35],['Broadcom','398.38',-1.27,-.32],['Strategy','65.90',4.49,7.31],['Coinbase','101.72',3.49,3.55],['JPMorgan Chase','311.50',2.51,.81],['Eli Lilly','1,349.81',20.58,1.55],['Walmart','124.71',1.36,1.1],['ExxonMobil','160.16',.98,.62],['Netflix','65.59',.84,1.3],['Oracle','120.04',2.22,1.88],['Visa','447.41',6.65,1.51]];
const SEC = [['XLK', 0.45, -0.42, 3.53, 16.39], ['XLF', 1.04, 2.17, -1.35, 2.43], ['XLV', 0.96, 1.93, -0.99, 17.24], ['XLY', 0.52, 1.14, -1.06, -0.33], ['XLC', 1.21, 3.54, 8.03, 0.26], ['XLI', 0.65, 2.22, 1.62, 9.37], ['XLP', 0.72, -0.15, -2.41, 14.59], ['XLE', 0.88, 3.38, -0.23, 38.85], ['XLU', 0.78, 1.68, 0.3, 2.34], ['XLRE', 1.19, 1.96, 3.39, 11.95], ['XLB', 0.85, 1.57, -4.07, 9.66]];
export const stocks = { open: false, rows: W.map(w => ({ s: w[0], n: w[0], c: +w[1].replace(',', ''), d: w[2], dp: w[3], t: 0 })), sectors: SEC.map(([s, d, w, m, y]) => ({ s, t: 0, v: [d, w, m, y] })) };

// Polymarket questions in design/reference.html
const BETS = [
  ['Will the Fed raise rates in January?', 90, '$27M', 'fed-decision-in-january-20260729233815502'],
  ['Will Cuba’s government fall by 30 June?', 27, '$4M', 'cuban-regime-falls-in-2026'],
  ['Russia and Ukraine ceasefire by 30 June?', 18, '$7M', 'russia-x-ukraine-ceasefire-by'],
  ['Israel and Iran ceasefire through 31 January?', 80, '$877K', 'israel-x-iran-ceasefire-continues-throughptptpt-20261126'],
  ['Will the Houthis capture Taiz by 31 January?', 72, '$992K', 'houthis-capture-taiz-byptptpt-castle'],
  ['US to end Iran blockade by 31 March?', 28, '$59M', 'us-announces-end-of-iranian-blockade-byptptpt-20260713152715080'],
  ['Will China invade Taiwan by the end of 2027?', 8, '$5M', 'will-china-invade-taiwan-by-december-31-2027'],
  ['Will Hegseth leave the Pentagon by 30 June?', 53, '$5M', 'pete-hegseth-out-as-secretary-of-defense-by-december-31'],
  ['Will Nvidia acquire an AI lab before 2028?', 75, '$383K', 'which-big-tech-companies-will-acquire-or-acquihire-an-ai-lab-before-2028'],
  ['Oracle credit downgrade before 2028?', 68, '$595K', 'which-ai-companies-get-a-credit-downgrade-before-2028']
];
export const odds = { at: 0, list: BETS.map(([q, chance, v, u]) => ({ q, chance, traded: parseFloat(v.slice(1)) * (v.endsWith('M') ? 1e6 : 1e3), ends: 4e12, u: 'https://polymarket.com/event/' + u })) };

// Instability samples in design/reference.html: name, score, change, usual risk before weighting, and the four parts where given
const CII = { UA:['Ukraine',93,2,50,[0,40,35,26]], YE:['Yemen',76,3,50,[0,70,0,10]], RU:['Russia',74,0,35,[0,25,55,17.5]], AF:['Afghanistan',74,0,45,[0,39,6,0]], PK:['Pakistan',70,0,35], SY:['Syria',73,-4,50], IL:['Israel',70,3,45], LB:['Lebanon',70,5,40], MX:['Mexico',70,0,35], MM:['Myanmar',68,0,45], IR:['Iran',66,0,40], IQ:['Iraq',66,-4,40], KP:['North Korea',60,0,45], SA:['Saudi Arabia',60,0,20], VE:['Venezuela',60,0,40], CN:['China',52,6,25], BR:['Brazil',50,0,15], CU:['Cuba',50,0,45], IN:['India',50,0,20], QA:['Qatar',50,0,10], AE:['United Arab Emirates',50,0,10], TR:['Turkey',47,0,25], KR:['South Korea',22,-2,15], DE:['Germany',21,1,5], PL:['Poland',21,0,10], EG:['Egypt',20,0,20], FR:['France',20,-2,10], GB:['United Kingdom',20,0,5], TW:['Taiwan',16,1,30], US:['United States',14,1,5], JP:['Japan',8,2,5] };
export const instability = { at: Date.parse('2026-12-28T02:30:00-05:00'), countries: Object.fromEntries(Object.entries(CII).map(([k, [, score, change, base, p]]) => {
  const [unrest, conflict, security, information] = p ?? [null, null, null, null], usual = Math.min(score, Math.round(base * .4)), events = p ? Math.round((p[0] * .25 + p[1] * .3 + p[2] * .2 + p[3] * .25) * .6) : 0;
  return [k, { score, change, usual, events, extra: score - usual - events, parts: { unrest, conflict, security, information } }];
})) };
