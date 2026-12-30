// სურვილისამებრ, გაუშვი პროექტის ძირიდან ბრძანებით node tests/check.cjs
// გამოიყენება მხოლოდ Node-ის ჩაშენებული მოდულები.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
process.chdir(path.resolve(__dirname, '..'));
const root = { EventTarget, CustomEvent, matchMedia: () => ({ matches: false }) };
root.window = root;
vm.createContext(root);
const html = fs.readFileSync('index.html', 'utf8');
for (const [, src] of html.matchAll(/<script[^>]*src="([^"]+)"/g)) {
  assert(fs.existsSync(src), src);
  if (src.startsWith('data/') || src === 'js/store.js') {
    vm.runInContext(fs.readFileSync(src, 'utf8'), root, { filename: src });
  }
}
const { places, events, photos, types, sources, covers } = root.CinemaData;
const { select, current, decadeOf, photoById, eventById, placeById } = root.Cinema;
assert(places.length >= 8 && events.length >= 15 && photos.length > 1);
for (const rows of [places, events, photos]) {
  assert.equal(new Set(rows.map((x) => x.id)).size, rows.length, 'ID მეორდება');
}
for (const [, url] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
  if (url.startsWith('#')) assert(html.includes('id="' + url.slice(1) + '"'), url);
  else if (!url.startsWith('http')) assert(fs.existsSync(url), url);
}
for (const source of Object.values(sources)) assert.equal(new URL(source.url).protocol, 'https:');
for (const [id] of covers) assert(photoById.has(id));
for (const [index, e] of events.entries()) {
  assert(!index || e.year >= events[index - 1].year, e.id);
  assert(Number.isInteger(e.year) && types[e.type] && sources[e.source] && e.text && e.title);
  assert(placeById.has(e.place) && photoById.has(e.photo), e.id);
  assert.equal(eventById.get(photoById.get(e.photo).event).place, e.place);
  select('event', e.id, 'timeline');
  assert.equal(current().photo.id, e.photo);
  assert.equal(current().place.id, e.place);
}
for (const p of places) {
  assert(
    p.lat > 41.57 && p.lat < 41.9 && p.lng > 44.56 && p.lng < 45 && p.locationSource.startsWith('https:'),
  );
  select('place', p.id, 'map');
  assert.equal(current().event.place, p.id);
}
for (const p of photos) {
  assert(fs.existsSync('assets/images/' + p.file), p.file);
  assert(eventById.has(p.event) && sources[p.source] && p.caption && p.title, p.id);
  select('photo', p.id, 'gallery');
  assert.equal(current().photo.id, p.id);
  assert.equal(current().event.id, p.event);
}
let total = 0;
for (const decade of new Set(events.map(decadeOf))) {
  select('decade', decade, 'chart');
  assert.equal(current().highlight, decade);
  assert(current().related.every((item) => decadeOf(item) === decade));
  total += current().related.length;
}
assert.equal(total, events.length);
select('clear', null, 'timeline');
assert.equal(current().highlight, null);
console.log(
  'OK · ' + places.length + ' ადგილი · ' + events.length + ' მოვლენა · ' + photos.length + ' გამოსახულება',
);
