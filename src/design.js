// Colours, channels and sector layout, from design/reference.html
export const PAL = {
  Black: { bg:'#000000', head:'#000000', panel:'#1C1C1C', ink:'#FFFFFF', soft:'#BEBEBE', line:'#333333', cap:'#1C1C1C', capInk:'#FFFFFF', btn:'#C8281E', btnInk:'#FFFFFF', up:'#74D6A0', down:'#FF978C', mid:[66,66,66] }
};
// What the top of the page shows: 'map' or 'wall'
export const VIDEO = 'map';

// On the 840 by 517.5 map: thumbnail corner, where its line starts, its city, and a short name if needed
const POS = {
  aje: [[560, 228], [560, 228], [538, 198], 'Al Jazeera'], nbc: [[8, 186], [112, 186], [162, 140], 'NBC News'], bbg: [[172, 186], [172, 186], [162, 140]],
  bbc: [[222, 14], [326, 94], [384, 99]], sky: [[222, 100], [326, 100], [384, 99]], f24: [[284, 192], [388, 192], [391, 109]],
  eur: [[398, 222], [398, 222], [398, 121]], dw: [[334, 10], [424, 90], [424, 96], 'DW News'], cna: [[724, 250], [724, 287], [695, 287]]
};
export const CH = [
 ['aje','Al Jazeera English','Doha','Asia/Qatar','studio','@aljazeeraenglish','Middle East',0],
 ['nbc','NBC News Now','New York','America/New_York','capitol','@NBCNews','Washington',1],
 ['dw','DW News','Berlin','Europe/Berlin','kyiv','@dwnews','Europe',0],
 ['bbc','BBC News','London','Europe/London','desk2','@BBCNews','Europe',2],
 ['bbg','Bloomberg','New York','America/New_York','markets','@markets','Deals',0],
 ['f24','France 24','Paris','Europe/Paris','street','@France24_en','Middle East',1],
 ['sky','Sky News','London','Europe/London','strait','@SkyNews','Middle East',4],
 ['eur','Euronews','Lyon','Europe/Paris','hemicycle','@euronews','Europe',3],
 ['cna','CNA','Singapore','Asia/Singapore','taipei','@channelnewsasia','Asia',0]
].map(c => ({ id: c[0], name: c[1], city: c[2], zone: c[3], img: '/assets/' + c[4] + '.svg', url: 'https://www.youtube.com/' + c[5] + '/live', desk: c[6], n: c[7], box: POS[c[0]][0], line: POS[c[0]][1], dot: POS[c[0]][2], short: POS[c[0]][3] ?? c[1] }));
// Sectors sized by weight in the S&P 500 as of 28 December 2026: name, x, y, width, height (percent), type size, fund that tracks it
export const SEC = [['Technology', 0, 0, 35.7, 100, 24, 'XLK'], ['Financials', 35.7, 0, 22.9, 54.2, 20, 'XLF'], ['Health care', 35.7, 54.2, 22.9, 45.8, 20, 'XLV'], ['Consumer discretionary', 58.6, 0, 21.4, 46.3, 17, 'XLY'], ['Communication services', 80, 0, 20, 46.3, 17, 'XLC'], ['Industrials', 58.6, 46.3, 24.1, 32.4, 18, 'XLI'], ['Consumer staples', 58.6, 78.7, 24.1, 21.3, 17, 'XLP'], ['Energy', 82.7, 46.3, 17.3, 20.7, 18, 'XLE'], ['Utilities', 82.7, 67, 9.1, 20, 14, 'XLU'], ['Real estate', 91.8, 67, 8.2, 20, 14, 'XLRE'], ['Materials', 82.7, 87, 17.3, 13, 16, 'XLB']];
