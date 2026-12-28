// Where the last good answers are kept between restarts. On this computer they only live in memory;
// the hosted app plugs in its database, because it is put to sleep whenever nobody is looking.
let disk = { get: () => undefined, put: () => {} };
export const useDisk = d => { disk = d; };
export const recall = k => disk.get(k);
export const save = (k, v) => { try { disk.put(k, v); } catch (e) { console.warn(`could not save ${k}: ${e.message}`); } };
