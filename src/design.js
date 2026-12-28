// Colours, channels and sector layout, from design/reference.html
export const PAL = {
  Black: { bg:'#000000', head:'#000000', panel:'#1C1C1C', ink:'#FFFFFF', soft:'#BEBEBE', line:'#333333', cap:'#1C1C1C', capInk:'#FFFFFF', btn:'#C8281E', btnInk:'#FFFFFF', up:'#74D6A0', down:'#FF978C', mid:[66,66,66] }
};
// On the 840 by 414 map: thumbnail corner, where its line starts, its city, and a short name if needed.
// Thumbnails sit over oceans where they can, or over Canada, and are 114 wide.
const POS = {
  aje: [[560, 200], [560, 200], [538, 158], 'Al Jazeera'], nbc: [[8, 6], [118, 98], [162, 112], 'NBC News'], bbg: [[124, 6], [162, 98], [162, 112]],
  bbc: [[240, 6], [354, 74], [384, 79]], sky: [[240, 107], [354, 114], [384, 79]], f24: [[214, 208], [328, 208], [391, 87]],
  eur: [[372, 214], [400, 214], [398, 97]], dw: [[566, 6], [566, 56], [424, 76], 'DW News'], cna: [[716, 206], [716, 230], [695, 230]]
};
export const CH = [
 ['aje','Al Jazeera English','Doha','Asia/Qatar','@aljazeeraenglish','Middle East',0],
 ['nbc','NBC News Now','New York','America/New_York','@NBCNews','Washington',1],
 ['dw','DW News','Berlin','Europe/Berlin','@dwnews','Europe',0],
 ['bbc','BBC News','London','Europe/London','@BBCNews','Europe',2],
 ['bbg','Bloomberg','New York','America/New_York','@markets','Deals',0],
 ['f24','France 24','Paris','Europe/Paris','@France24_en','Middle East',1],
 ['sky','Sky News','London','Europe/London','@SkyNews','Middle East',4],
 ['eur','Euronews','Lyon','Europe/Paris','@euronews','Europe',3],
 ['cna','CNA','Singapore','Asia/Singapore','@channelnewsasia','Asia',0]
].map(c => ({ id: c[0], name: c[1], city: c[2], zone: c[3], url: 'https://www.youtube.com/' + c[4] + '/live', desk: c[5], n: c[6], box: POS[c[0]][0], line: POS[c[0]][1], dot: POS[c[0]][2], short: POS[c[0]][3] ?? c[1] }));
// Sectors in order of their weight in the S&P 500 as of 28 December 2026, with the fund that tracks each
export const SEC = [['Technology', 'XLK'], ['Financials', 'XLF'], ['Health care', 'XLV'], ['Consumer discretionary', 'XLY'], ['Communication services', 'XLC'], ['Industrials', 'XLI'], ['Consumer staples', 'XLP'], ['Energy', 'XLE'], ['Materials', 'XLB'], ['Utilities', 'XLU'], ['Real estate', 'XLRE']];
