// Finds where a headline is happening from the place names in it. When unsure, it gives no place.
// Cities win over countries, and "in Kyiv" wins over "Kyiv".
const CITIES = `Washington 38.9 -77|White House 38.9 -77|Capitol Hill 38.9 -77|Pentagon 38.9 -77|Supreme Court 38.9 -77|New York 40.7 -74|Wall Street 40.7 -74|Los Angeles 34 -118.2|San Francisco 37.8 -122.4|Silicon Valley 37.4 -122.1|Seattle 47.6 -122.3|Chicago 41.9 -87.6|Houston 29.8 -95.4|Dallas 32.8 -96.8|Miami 25.8 -80.2|Atlanta 33.7 -84.4|Boston 42.4 -71.1|Philadelphia 40 -75.2|Detroit 42.3 -83|Minneapolis 45 -93.3|Denver 39.7 -105|New Orleans 30 -90.1|Toronto 43.7 -79.4|Ottawa 45.4 -75.7|Montreal 45.5 -73.6|Vancouver 49.3 -123.1|Mexico City 19.4 -99.1|Havana 23.1 -82.4|Guantanamo 20 -75.1|Port-au-Prince 18.5 -72.3|Caracas 10.5 -66.9|Bogota 4.7 -74.1|Bogotá 4.7 -74.1|Lima -12 -77|Quito -.2 -78.5|Santiago -33.4 -70.7|Buenos Aires -34.6 -58.4|Rio de Janeiro -22.9 -43.2|São Paulo -23.6 -46.6|Sao Paulo -23.6 -46.6|Brasilia -15.8 -47.9
London 51.5 -.1|Westminster 51.5 -.1|Downing Street 51.5 -.1|Manchester 53.5 -2.2|Edinburgh 55.95 -3.2|Belfast 54.6 -5.9|Dublin 53.3 -6.3|Paris 48.9 2.4|Marseille 43.3 5.4|Lyon 45.8 4.8|Strasbourg 48.6 7.8|Brussels 50.8 4.4|Amsterdam 52.4 4.9|The Hague 52.1 4.3|Berlin 52.5 13.4|Munich 48.1 11.6|Frankfurt 50.1 8.7|Hamburg 53.6 10|Zurich 47.4 8.5|Geneva 46.2 6.1|Davos 46.8 9.8|Vienna 48.2 16.4|Prague 50.1 14.4|Bratislava 48.1 17.1|Budapest 47.5 19|Warsaw 52.2 21|Gdansk 54.4 18.6|Rome 41.9 12.5|Vatican 41.9 12.5|Milan 45.5 9.2|Naples 40.9 14.3|Venice 45.4 12.3|Madrid 40.4 -3.7|Barcelona 41.4 2.2|Valencia 39.5 -.4|Lisbon 38.7 -9.1|Athens 38 23.7|Belgrade 44.8 20.5|Sarajevo 43.9 18.4|Pristina 42.7 21.2|Skopje 42 21.4|Tirana 41.3 19.8|Sofia 42.7 23.3|Bucharest 44.4 26.1|Chisinau 47 28.8|Tbilisi 41.7 44.8|Yerevan 40.2 44.5|Baku 40.4 49.9|Copenhagen 55.7 12.6|Oslo 59.9 10.8|Stockholm 59.3 18.1|Helsinki 60.2 24.9|Porvoo 60.4 25.7|Tallinn 59.4 24.8|Riga 56.9 24.1|Vilnius 54.7 25.3|Minsk 53.9 27.6
Kyiv 50.5 30.5|Kiev 50.5 30.5|Kharkiv 50 36.2|Odesa 46.5 30.7|Odessa 46.5 30.7|Dnipro 48.5 35|Lviv 49.8 24|Zaporizhzhia 47.8 35.2|Kherson 46.6 32.6|Donetsk 48 37.8|Pokrovsk 48.3 37.2|Mariupol 47.1 37.5|Crimea 45.3 34.4|Moscow 55.8 37.6|Kremlin 55.8 37.6|St. Petersburg 59.9 30.3|Smolensk 54.8 32|Belgorod 50.6 36.6|Kursk 51.7 36.2|Bryansk 53.2 34.4|Sochi 43.6 39.7|Rostov 47.2 39.7|Kaliningrad 54.7 20.5
Istanbul 41 29|Ankara 39.9 32.9|Jerusalem 31.8 35.2|Tel Aviv 32.1 34.8|Haifa 32.8 35|Gaza 31.4 34.4|Rafah 31.3 34.2|Khan Younis 31.3 34.3|West Bank 32 35.3|Ramallah 31.9 35.2|Golan 33 35.8|Beirut 33.9 35.5|Damascus 33.5 36.3|Aleppo 36.2 37.2|Amman 31.9 35.9|Baghdad 33.3 44.4|Erbil 36.2 44|Basra 30.5 47.8|Tehran 35.7 51.4|Isfahan 32.7 51.7|Natanz 33.7 51.7|Strait of Hormuz 26.6 56.3|Hormuz 26.6 56.3|Kuwait City 29.4 48|Doha 25.3 51.5|Abu Dhabi 24.5 54.4|Dubai 25.2 55.3|Muscat 23.6 58.4|Riyadh 24.7 46.7|Jeddah 21.5 39.2|Mecca 21.4 39.8|Sanaa 15.4 44.2|Aden 12.8 45|Hodeidah 14.8 43|Taiz 13.6 44|Red Sea 18 40|Cairo 30 31.2|Suez 30 32.5|Tripoli 32.9 13.2|Tunis 36.8 10.2|Algiers 36.8 3.1|Rabat 34 -6.8|Khartoum 15.5 32.6|Darfur 13.5 24|El Fasher 13.6 25.3|Addis Ababa 9 38.7|Mogadishu 2 45.3|Nairobi -1.3 36.8|Kampala .3 32.6|Kigali -1.9 30.1|Goma -1.7 29.2|Kinshasa -4.3 15.3|Lagos 6.5 3.4|Abuja 9.1 7.4|Accra 5.6 -.2|Dakar 14.7 -17.4|Johannesburg -26.2 28|Pretoria -25.7 28.2|Cape Town -33.9 18.4
Kabul 34.5 69.2|Islamabad 33.7 73|Karachi 24.9 67|Lahore 31.5 74.3|Peshawar 34 71.5|Kashmir 34.1 74.8|New Delhi 28.6 77.2|Delhi 28.6 77.2|Mumbai 19.1 72.9|Bengaluru 13 77.6|Kolkata 22.6 88.4|Kathmandu 27.7 85.3|Dhaka 23.8 90.4|Colombo 6.9 79.9|Yangon 16.8 96.2|Bangkok 13.8 100.5|Phnom Penh 11.6 104.9|Hanoi 21 105.8|Ho Chi Minh City 10.8 106.7|Kuala Lumpur 3.1 101.7|Jakarta -6.2 106.8|Bali -8.4 115.2|Manila 14.6 121|South China Sea 14 114|Taipei 25 121.5|Penghu 23.6 119.6|Kaohsiung 22.6 120.3|Taiwan Strait 24.5 119.5|Hong Kong 22.3 114.2|Macau 22.2 113.5|Shenzhen 22.5 114.1|Guangzhou 23.1 113.3|Shanghai 31.2 121.5|Beijing 39.9 116.4|Wuhan 30.6 114.3|Xinjiang 41 85|Tibet 30 91|Ulaanbaatar 47.9 106.9|Pyongyang 39 125.8|Seoul 37.6 127|Busan 35.2 129.1|Tokyo 35.7 139.7|Osaka 34.7 135.5|Hiroshima 34.4 132.5|Fukushima 37.8 140.5|Hokkaido 43.1 141.3|Okinawa 26.5 128|Sydney -33.9 151.2|Melbourne -37.8 145|Canberra -35.3 149.1|Perth -31.9 115.9|Bondi -33.9 151.3`;
// Country, its adjective, and a point inside it. Left out on purpose: Georgia and Jordan, which are also a US state and a surname.
const COUNTRIES = `Canada,Canadian 50 -100|Mexico,Mexican 23.6 -102|Cuba,Cuban 21.8 -79|Haiti,Haitian 19 -72.5|Guatemala,Guatemalan 15.5 -90.3|Honduras,Honduran 14.8 -86.5|El Salvador,Salvadoran 13.7 -89|Nicaragua,Nicaraguan 12.9 -85|Panama,Panamanian 8.6 -80|Venezuela,Venezuelan 7.5 -66|Colombia,Colombian 4 -73|Ecuador,Ecuadorian -1.5 -78.5|Peru,Peruvian -9.5 -75|Bolivia,Bolivian -16.5 -64.5|Brazil,Brazilian -10 -52|Paraguay,Paraguayan -23.4 -58|Uruguay,Uruguayan -32.8 -56|Argentina,Argentine -35 -65|Chile,Chilean -32 -71|Greenland,Greenlandic 65 -48
UK,British 52.8 -1.5|Britain,British 52.8 -1.5|England,English 52.5 -1.5|Scotland,Scottish 56.8 -4.2|Ireland,Irish 53.2 -8|France,French 46.6 2.5|Germany,German 51 10|Italy,Italian 42.8 12.8|Spain,Spanish 40 -3.7|Portugal,Portuguese 39.6 -8|Belgium,Belgian 50.6 4.6|Netherlands,Dutch 52.2 5.5|Switzerland,Swiss 46.8 8.2|Austria,Austrian 47.6 14|Poland,Polish 52 19.3|Czech Republic,Czech 49.8 15.5|Slovakia,Slovak 48.7 19.5|Hungary,Hungarian 47.2 19.4|Romania,Romanian 45.9 25|Bulgaria,Bulgarian 42.7 25.3|Serbia,Serbian 44.2 20.8|Kosovo,Kosovar 42.6 20.9|Croatia,Croatian 45.3 16|Slovenia,Slovenian 46.1 14.8|Bosnia,Bosnian 44.2 17.8|Albania,Albanian 41.1 20|Greece,Greek 39 22|Cyprus,Cypriot 35 33.2|Moldova,Moldovan 47.2 28.5|Ukraine,Ukrainian 49 32|Russia,Russian 56 44|Belarus,Belarusian 53.5 28|Finland,Finnish 62.5 26|Sweden,Swedish 61 15|Norway,Norwegian 61 9|Denmark,Danish 56 9.5|Estonia,Estonian 58.7 25.5|Latvia,Latvian 56.9 25|Lithuania,Lithuanian 55.3 23.9|Iceland,Icelandic 65 -18.5
Turkey,Turkish 39 35|Türkiye,Turkish 39 35|Israel,Israeli 31.5 34.9|Lebanon,Lebanese 33.9 35.9|Syria,Syrian 35 38.5|Iraq,Iraqi 33 43.7|Iran,Iranian 32.5 54|Kuwait,Kuwaiti 29.3 47.7|Qatar,Qatari 25.3 51.2|Bahrain,Bahraini 26 50.5|UAE,Emirati 24 54|Oman,Omani 21 57|Saudi Arabia,Saudi 24 45|Yemen,Yemeni 15.5 47.5|Armenia,Armenian 40.2 45|Azerbaijan,Azerbaijani 40.3 47.7|Egypt,Egyptian 27 30|Libya,Libyan 27 17|Tunisia,Tunisian 34 9.5|Algeria,Algerian 28 2.6|Morocco,Moroccan 32 -6|Sudan,Sudanese 15 30|South Sudan,South Sudanese 7.3 30|Ethiopia,Ethiopian 9 39.5|Eritrea,Eritrean 15.3 39|Somalia,Somali 4.5 45.5|Kenya,Kenyan .5 37.9|Uganda,Ugandan 1.3 32.4|Rwanda,Rwandan -2 30|Tanzania,Tanzanian -6.3 35|Congo,Congolese -3 23.5|Angola,Angolan -12 17.5|Zambia,Zambian -13.5 28|Zimbabwe,Zimbabwean -19 29.8|Mozambique,Mozambican -17 36|Madagascar,Malagasy -19.5 46.7|South Africa,South African -29.5 24|Namibia,Namibian -22 17|Nigeria,Nigerian 9.5 8|Niger,Nigerien 17 9|Mali,Malian 17 -3|Burkina Faso,Burkinabe 12.3 -1.7|Senegal,Senegalese 14.5 -14.5|Ghana,Ghanaian 7.9 -1.2|Ivory Coast,Ivorian 7.6 -5.6|Cameroon,Cameroonian 5.5 12.5
Kazakhstan,Kazakh 48 67|Uzbekistan,Uzbek 41.5 64|Afghanistan,Afghan 34 66|Pakistan,Pakistani 30 69.5|India,Indian 22 79|Nepal,Nepali 28.2 84|Bangladesh,Bangladeshi 24 90|Sri Lanka,Sri Lankan 7.6 80.7|Myanmar,Burmese 21 96|Thailand,Thai 15.5 101|Cambodia,Cambodian 12.6 105|Laos,Laotian 18.5 103.5|Vietnam,Vietnamese 16 107.8|Malaysia,Malaysian 4 102|Singapore,Singaporean 1.35 103.8|Indonesia,Indonesian -2.5 113|Philippines,Philippine 12.5 122.5|Taiwan,Taiwanese 23.8 121|China,Chinese 34 105|Mongolia,Mongolian 46.8 103|North Korea,North Korean 40 127|South Korea,South Korean 36.3 127.8|Japan,Japanese 36.5 138.5|Papua New Guinea,Papuan -6.5 144|Australia,Australian -25 134`;
const row = s => { const [, n, lat, lon] = s.match(/^(.*) (-?[\d.]+) (-?[\d.]+)$/); return { n, lat: +lat, lon: +lon }; };
const read = s => s.split(/[|\n]/).map(row);
const esc = s => s.replace(/[.]/g, '\\.');
const cities = read(CITIES);
const countries = read(COUNTRIES).map(c => { const [n, adjective] = c.n.split(','); return { ...c, n, adjective }; });
const byLength = (a, b) => b.length - a.length;
const all = new Map([...cities.map(c => [c.n, { ...c, kind: 'city' }]), ...countries.flatMap(c => [[c.n, { ...c, kind: 'country' }], [c.adjective, { ...c, kind: 'adjective' }]])]);
const FIND = new RegExp(`(?<![\\p{L}\\p{N}])(${[...all.keys()].sort(byLength).map(esc).join('|')})(?![\\p{L}\\p{N}])`, 'gu');
const NOT_PLACES = /\b(New York Times|Washington Post|Wall Street Journal|Kyiv Independent|Bank of (China|America)|Paris (Agreement|Hilton)|Deutsche Bank|Beijing-based|(German|French|Italian|Spanish|Chinese|Japanese|English|Turkish|Thai) (restaurants?|food|language))\b/g;
const HERE = /\b(in|near|at|off|outside|inside|over|across|around|on|hits?|strikes?|attacks?|rocks?)\s+(the\s+)?((south|north|east|west|central|southern|northern|eastern|western)\s+)?$/i;
const US = /\b(Senate|Senators?|Congress|House Republicans|House Democrats|Lawmakers|Justice Department|State Department|Treasury|Homeland Security)\b/;

export function place(headline) {
  const h = headline.replace(NOT_PLACES, m => ' '.repeat(m.length));
  const found = [...h.matchAll(FIND)].map(m => ({ ...all.get(m[1]), here: HERE.test(h.slice(0, m.index)), start: m.index === 0 }));
  const one = l => { const k = new Map(l.map(p => [p.lat + ',' + p.lon, p])); return k.size === 1 ? [...k.values()][0] : null; };
  const some = f => found.filter(f);
  for (const kind of ['city', 'country']) {
    const l = some(p => p.kind === kind);
    if (!l.length) continue;
    // Several places: only a clear sign settles it
    return one(l) ?? one(l.filter(p => p.here)) ?? (kind === 'country' ? one(l.filter(p => p.start)) : null);
  }
  const people = some(p => p.kind === 'adjective');
  if (people.length) return one(people) ?? one(people.filter(p => p.start));
  return US.test(h) ? all.get('Washington') : null;
}

// Longitude and latitude to the 840 by 414 map, at the same scale both ways
export const onMap = ({ lon, lat }) => [(lon + 128) * 3, (78 - lat) * 3];

// Which channels cover a spot, best first
export function covers({ lon, lat }, desk) {
  if (lon < -30) return ['AI', 'Deals'].includes(desk) ? ['bbg', 'nbc'] : ['nbc', 'bbg'];
  if (lon > 60) return ['cna', 'aje', 'dw'];
  if (lat < 36.5 || (lon > 35 && lat < 40)) return ['aje', 'f24', 'bbc'];
  if (lon < 2 && lat > 50) return ['bbc', 'sky'];
  if (lon < 8 && lat > 42) return ['f24', 'eur', 'dw'];
  return ['dw', 'eur', 'f24'];
}

// Up to `most` dots, nudged off the thumbnails (left, top, width, height), the city marks and each other
export function dots(news, boxes, marks, most = 16) {
  const out = [];
  const free = (x, y) => x >= 9 && y >= 9 && x <= 831 && y <= 405
    && boxes.every(([l, t, w, h]) => x < l - 8 || x > l + w + 8 || y < t - 8 || y > t + h + 8)
    && marks.every(([a, b]) => Math.hypot(a - x, b - y) >= 10) && out.every(d => Math.hypot(d.x - x, d.y - y) >= 14);
  // Every desk's first story, then every desk's second, and so on
  for (let k = 0; k < 5; k++) for (const { name, items } of news) {
    const s = items[k], p = s && out.length < most && place(s.h);
    if (!p) continue;
    const [x, y] = onMap(p);
    if (x < 0 || y < 0 || x > 840 || y > 414) continue;
    let spot;
    for (let r = 0; r <= 90 && !spot; r += 3) for (let a = 0; a < 16 && !spot; a++) {
      const u = x + r * Math.cos(a * Math.PI / 8), v = y + r * Math.sin(a * Math.PI / 8);
      if (free(u, v)) spot = [u, v];
    }
    if (spot) out.push({ x: spot[0], y: spot[1], story: { h: s.h, u: s.u, desk: name }, channels: covers(p, name) });
  }
  return out;
}
