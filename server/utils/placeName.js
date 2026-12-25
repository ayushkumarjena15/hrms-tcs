import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';

/**
 * Names a spot in India without sending it to anyone: the place list is in db/places-india.tsv.gz.
 * Place names from GeoNames (geonames.org), CC BY 4.0.
 */
const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), '../db/places-india.tsv.gz');
const FARTHEST_KM = 25;

export const UNKNOWN_PLACE = 'Unknown place (open the map)';

let list = null;

function loadList() {
  const [stateLine, ...blocks] = zlib.gunzipSync(fs.readFileSync(FILE)).toString('utf8').split('\n#');
  return {
    states: Object.fromEntries(stateLine.split('|').map((pair) => pair.split('='))),
    // One block per 0.1 degree square, about 11 km wide.
    squares: new Map(blocks.map((block) => [block.slice(0, block.indexOf('\n')), block.slice(block.indexOf('\n') + 1)])),
  };
}

function placesAround(latitude, longitude) {
  const kmPerLongitude = 111.2 * Math.cos((latitude * Math.PI) / 180);
  const row = Math.trunc(latitude * 10);
  const column = Math.trunc(longitude * 10);
  const found = [];
  for (let r = row - 3; r <= row + 3; r += 1) {
    for (let c = column - 3; c <= column + 3; c += 1) {
      for (const line of (list.squares.get(`${r},${c}`) || '').split('\n')) {
        if (!line) continue;
        const [name, lat, lng, state, population] = line.split('\t');
        const km = Math.hypot((lat - latitude) * 111.2, (lng - longitude) * kmPerLongitude);
        if (km <= FARTHEST_KM) found.push({ name, km, state, population: Number(population) });
      }
    }
  }
  return found.sort((a, b) => a.km - b.km);
}

/** For example "Whitefield, Bengaluru, Karnataka". Returns '' when no known place is near. */
export function placeName(latitude, longitude) {
  list ??= loadList();
  const places = placesAround(latitude, longitude);
  const nearest = places[0];
  if (!nearest) return '';
  // A big city reaches further than a small one.
  const pull = (place) => place.population / Math.max(place.km, 1) ** 2;
  const city = places
    .filter((place) => place.population && place.state === nearest.state)
    .sort((a, b) => pull(b) - pull(a))[0];
  const parts = [...new Set([nearest.name, city?.name, list.states[nearest.state]].filter(Boolean))];
  return `${nearest.km > 1 ? 'Near ' : ''}${parts.join(', ')}`;
}
