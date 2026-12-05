'use strict';
const core = require('./bingo-core.js');
const list = [require('./bingo.js'), require('./trivia.js'), require('./buzzer.js'), require('./poll.js'), require('./wordcloud.js'), require('./guess.js'), require('./raffle.js'), require('./standing.js'), require('./tap.js'), require('./reaction.js'), require('./create.js'), require('./gameshow.js'), require('./announce.js')];
const byId = {}; for (const g of list) byId[g.id] = g;
const mask = p => ({ id: p.id, name: p.name, group: p.group, need: p.need, masks: p.masks.map(m => ({ l: m.l, c: m.c })) });
module.exports = {
  list, byId,
  catalog: list.map(g => ({ id: g.id, name: g.name, icon: g.icon, blurb: g.blurb, cat: g.cat })),
  patternCatalog: { p75: core.P75.map(mask), p90: core.P90.map(mask) },
};
