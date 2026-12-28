// Everything that can be tuned in the instability score. The method follows the one World Monitor publishes at
// https://www.worldmonitor.app/docs/methodology/cii-risk-scores, with fewer sources, and is written from scratch.
export default {
  everyMinutes: 15,
  weights: { baseline: .4, events: .6, unrest: .25, conflict: .3, security: .2, information: .25 },

  // Different articles in 24 hours reporting protests or fighting, multiplied by the country's multiplier
  unrest: { perArticle: 1, most: 70 },
  conflict: { full: 1000, most: 70 }, // log scale: this many articles gives the most
  security: { perAircraft: 6, most: 50 },
  information: { critical: 4, high: 2, medium: 1, low: .5, most: 100, hours: 24 },

  boosts: {
    advice: { 4: 15, 3: 10, 2: 5 }, // State Department levels
    news: { hours: 3, perStory: 1, most: 5 }, // critical and high stories in the last few hours
    hotspot: 5
  },
  minimums: { war: 70, conflict: 50, advice: { 4: 60, 3: 50 } },
  // Deaths over 12 months in fighting that involves a government
  deaths: { war: 1000, conflict: 25 },

  // Story dots this close to a flashpoint count for the countries around it
  flashpoints: [
    { name: 'Strait of Hormuz', lat: 26.6, lon: 56.3, km: 300, countries: ['IR', 'AE'] },
    { name: 'Bab el-Mandeb', lat: 12.6, lon: 43.3, km: 300, countries: ['YE'] },
    { name: 'Taiwan Strait', lat: 24.5, lon: 119.5, km: 300, countries: ['TW', 'CN'] },
    { name: 'Suez Canal', lat: 30.5, lon: 32.3, km: 300, countries: ['EG'] },
    { name: 'Korean border', lat: 38, lon: 127, km: 300, countries: ['KP', 'KR'] },
    { name: 'Kashmir', lat: 34.1, lon: 74.8, km: 300, countries: ['IN', 'PK'] },
    { name: 'Black Sea', lat: 43.5, lon: 34.5, km: 600, countries: ['UA', 'RU', 'TR'] } // 300 km past its shores
  ],

  // How serious a headline is, from its words. The first match counts; anything else is low
  severity: [
    ['critical', /\b(war|invasion|invad\w+|air ?strikes?|missiles?|bomb(s|ed|ing|ings)|massacre|genocide|coup|nuclear (test|strike|weapons?)|assassinat\w+|offensive|state of emergency|martial law|mass (shooting|casualt\w+))\b/i],
    ['high', /\b(attack\w*|strikes?|struck|kill(s|ed|ing)?|dead|deaths?|dies|explosions?|blasts?|drones?|troops|clash\w*|hostages?|shooting|gunm[ae]n|shot down|shelling|fighting|militants?|terror\w*|blockade|riots?|crackdown)\b/i],
    ['medium', /\b(protest\w*|crisis|threat\w*|warn(s|ed|ing)?|arrest\w*|detain\w*|military|army|navy|tensions?|ceasefire|truce|sanctions?|opposition|unrest|evacuat\w+|border|security|spy|spies|espionage)\b/i]
  ],

  // Names to look for in headlines, the code GDELT uses, and the first address of each country's own aircraft (hexadecimal, from ICAO)
  countries: {
    AE: { names: /\b(UAE|U\.A\.E(?=\.)|United Arab Emirates|Emirati|Dubai|Abu Dhabi)\b/, gdelt: ['AE'], aircraft: ['896000', '896FFF'] },
    AF: { names: /\b(Afghan\w*|Kabul|Taliban)\b/, gdelt: ['AF'], aircraft: ['700000', '700FFF'] },
    BR: { names: /\b(Brazil\w*|Brasilia|Lula|Bolsonaro)\b/, gdelt: ['BR'], aircraft: ['E40000', 'E7FFFF'] },
    CN: { names: /\b(China|Chinese|Beijing|Xi Jinping)\b/, gdelt: ['CH'], aircraft: ['780000', '7BFFFF'] },
    CU: { names: /\b(Cuban?s?|Havana)\b/, gdelt: ['CU'], aircraft: ['0B0000', '0B0FFF'] },
    DE: { names: /\b(German\w*|Berlin)\b/, gdelt: ['GM'], aircraft: ['3C0000', '3FFFFF'] },
    EG: { names: /\b(Egypt\w*|Cairo)\b/, gdelt: ['EG'], aircraft: ['010000', '017FFF'] },
    FR: { names: /\b(France|French|Paris|Macron)\b/, gdelt: ['FR'], aircraft: ['380000', '3BFFFF'] },
    GB: { names: /\b(UK|U\.K(?=\.)|Britain|British|United Kingdom|England|Scotland|London)\b/, gdelt: ['UK'], aircraft: ['400000', '43FFFF'] },
    IL: { names: /\b(Israel\w*|Gaza\w*|West Bank|Netanyahu|Tel Aviv|Jerusalem)\b/, gdelt: ['IS', 'GZ', 'WE'], aircraft: ['738000', '73FFFF'] },
    IN: { names: /\b(India|Indians?|New Delhi|Modi)\b/, gdelt: ['IN'], aircraft: ['800000', '83FFFF'] },
    IQ: { names: /\b(Iraq\w*|Baghdad)\b/, gdelt: ['IZ'], aircraft: ['728000', '72FFFF'] },
    IR: { names: /\b(Iran\w*|Tehran|Khamenei)\b/, gdelt: ['IR'], aircraft: ['730000', '737FFF'] },
    JP: { names: /\b(Japan\w*|Tokyo)\b(?! Times)/, gdelt: ['JA'], aircraft: ['840000', '87FFFF'] },
    KP: { names: /\b(North Korea\w*|Pyongyang|Kim Jong Un)\b/, gdelt: ['KN'], aircraft: ['720000', '727FFF'] },
    KR: { names: /\b(South Korea\w*|Seoul)\b/, gdelt: ['KS'], aircraft: ['718000', '71FFFF'] },
    LB: { names: /\b(Lebanon|Lebanese|Beirut|Hezbollah)\b/, gdelt: ['LE'], aircraft: ['748000', '74FFFF'] },
    MM: { names: /\b(Myanmar\w*|Burm\w+|Yangon)\b/, gdelt: ['BM'], aircraft: ['704000', '704FFF'], advice: 'Burma' },
    MX: { names: /\b((?<!New )Mexic\w+)\b/, gdelt: ['MX'], aircraft: ['0D0000', '0D7FFF'] },
    PK: { names: /\b(Pakistan\w*|Islamabad|Karachi)\b/, gdelt: ['PK'], aircraft: ['760000', '767FFF'] },
    PL: { names: /\b(Poland|Polish|Warsaw|Poles)\b/, gdelt: ['PL'], aircraft: ['488000', '48FFFF'] },
    QA: { names: /\b(Qatar\w*|Doha)\b/, gdelt: ['QA'], aircraft: ['06A000', '06AFFF'] },
    RU: { names: /\b(Russia\w*|Moscow|Kremlin|Putin)\b/, gdelt: ['RS'], aircraft: ['100000', '1FFFFF'] },
    SA: { names: /\b(Saudi\w*|Riyadh|Jeddah)\b/, gdelt: ['SA'], aircraft: ['710000', '717FFF'] },
    SY: { names: /\b(Syria\w*|Damascus)\b/, gdelt: ['SY'], aircraft: ['778000', '77FFFF'] },
    TR: { names: /\b(Turkey|Turkish|Türkiye|Ankara|Istanbul|Erdo[gğ]an)\b/, gdelt: ['TU'], aircraft: ['4B8000', '4BFFFF'], advice: 'T[uü]rkiye' },
    TW: { names: /\b(Taiwan\w*|Taipei)\b/, gdelt: ['TW'], aircraft: ['899000', '8993FF'] },
    UA: { names: /\b(Ukrain\w+|Kyiv|Kiev|Zelensk\w+)\b(?! Independent)/, gdelt: ['UP'], aircraft: ['508000', '50FFFF'] },
    US: { names: /\b(US|U\.S(?=\.)|United States|America|Americans?|Washington)\b/, gdelt: ['US'], aircraft: ['A00000', 'AFFFFF'] },
    VE: { names: /\b(Venezuela\w*|Caracas|Maduro)\b/, gdelt: ['VE'], aircraft: ['0D8000', '0DFFFF'] },
    YE: { names: /\b(Yemen\w*|Houthis?|Sanaa|Taiz)\b/, gdelt: ['YM'], aircraft: ['890000', '890FFF'] }
  }
};
