/* Spot Trio: makes puzzles off the main thread, so the page stays responsive while a Hard one is laid out. */
importScripts('engine.js');
self.onmessage = function (e) {
    var m = e.data, pz = m.kind === 'daily' ? self.SpotTrio.dailyPuzzle(m.day, m.level) : self.SpotTrio.practicePuzzle(m.level, m.seed);
    self.postMessage({ id: m.id, puzzle: pz });
};
