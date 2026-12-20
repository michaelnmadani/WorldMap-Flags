// Distances on the Earth, kept apart from the map so the quiz can use them without a screen.
const RAD = Math.PI / 180;

/** How far apart two places are, in km (along the Earth's surface). Each is longitude, latitude. */
export function kmBetween(a: [number, number], b: [number, number]): number {
  const dLat = (b[1] - a[1]) * RAD;
  const dLon = (b[0] - a[0]) * RAD;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(a[1] * RAD) * Math.cos(b[1] * RAD) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(s)));
}

/**
 * How much ground a map needs to show to hold every point with room to spare, in km across its
 * shorter side. (A rough figure: the map itself frames the points exactly.)
 */
export function spanToHold(points: Array<[number, number]>, minKm = 60): number {
  let w = Infinity;
  let e = -Infinity;
  let s = Infinity;
  let n = -Infinity;
  for (const [lon, lat] of points) {
    w = Math.min(w, lon);
    e = Math.max(e, lon);
    s = Math.min(s, lat);
    n = Math.max(n, lat);
  }
  const mid = (s + n) / 2;
  const across = kmBetween([w, mid], [e, mid]);
  const up = kmBetween([w, s], [w, n]);
  return Math.max(minKm, Math.max(across, up) * 1.45);
}
