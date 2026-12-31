// blocks.js: buildings made of many axis-aligned blocks at different heights, like Champlain College's stepped walls.
// Give it rectangles [x0, z0, x1, z1, top]; where they overlap the tallest wins. It returns the merged outside wall
// runs, the roof rectangles and the ground outline, so no hidden faces are drawn.
// `cuts` are rectangles left open all the way up, used for the collision outline round a passage.
export function blocks(rects, cuts = []) {
  const line = k => { const v = [...rects, ...cuts].flatMap(r => [r[k], r[k + 2]]).sort((a, b) => a - b), o = []; for (const a of v) if (!o.length || a - o[o.length - 1] > .06) o.push(a); return o; };
  const X = line(0), Z = line(1), nx = X.length - 1, nz = Z.length - 1, H = Array.from({ length: nx }, () => new Float64Array(nz));
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = (X[i] + X[i + 1]) / 2, z = (Z[j] + Z[j + 1]) / 2; for (const r of rects) if (x > r[0] && x < r[2] && z > r[1] && z < r[3]) H[i][j] = Math.max(H[i][j], r[4]); for (const r of cuts) if (x > r[0] && x < r[2] && z > r[1] && z < r[3]) H[i][j] = 0; }
  const at = (i, j) => (i < 0 || j < 0 || i >= nx || j >= nz ? 0 : H[i][j]), walls = [], roofs = [];
  // walls run so that Kit.out points to the lower side: east faces north to south, north faces west to east
  const sweep = (n, m, hi, lo, mk) => { for (let i = 0; i <= n; i++) { let s = null; for (let j = 0; j <= m; j++) { const a = j < m ? hi(i, j) : 0, b = j < m ? lo(i, j) : 0, on = a > b; if (s && (!on || a !== s.a || b !== s.b)) { walls.push({ ...mk(i, s.j, j), top: s.a, bottom: s.b }); s = null; } if (on && !s) s = { a, b, j }; } } };
  sweep(nx, nz, (i, j) => at(i - 1, j), (i, j) => at(i, j), (i, j, k) => ({ a: [X[i], Z[j]], b: [X[i], Z[k]], face: 'E' }));
  sweep(nx, nz, (i, j) => at(i, j), (i, j) => at(i - 1, j), (i, j, k) => ({ a: [X[i], Z[k]], b: [X[i], Z[j]], face: 'W' }));
  sweep(nz, nx, (j, i) => at(i, j), (j, i) => at(i, j - 1), (j, i, k) => ({ a: [X[i], Z[j]], b: [X[k], Z[j]], face: 'N' }));
  sweep(nz, nx, (j, i) => at(i, j - 1), (j, i) => at(i, j), (j, i, k) => ({ a: [X[k], Z[j]], b: [X[i], Z[j]], face: 'S' }));
  const used = H.map(c => c.map(h => (h ? 0 : 1)));
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) if (!used[i][j]) {
    const h = H[i][j]; let e = j; while (e < nz && !used[i][e] && H[i][e] === h) e++;
    let k = i + 1; const same = c => { for (let q = j; q < e; q++) if (used[c][q] || H[c][q] !== h) return false; return true; }; while (k < nx && same(k)) k++;
    for (let c = i; c < k; c++) for (let q = j; q < e; q++) used[c][q] = 1;
    roofs.push([X[i], Z[j], X[k], Z[e], h]);
  }
  // ground outline: join the walls that reach the ground, end to end
  const next = new Map(), key = p => p[0].toFixed(2) + ',' + p[1].toFixed(2);
  for (const w of walls) if (!w.bottom) { const k = key(w.a); if (!next.has(k)) next.set(k, []); next.get(k).push(w); }
  const rings = [];
  for (const list of next.values()) while (list.length) { const r = []; let w = list.pop(); for (;;) { r.push(w.a); const l = next.get(key(w.b)); if (!l || !l.length) break; w = l.pop(); } if (r.length > 2) rings.push(r); }
  return { walls, roofs, rings };
}
