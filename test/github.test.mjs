// Capa de GitHub (src/github.js) contra un GitHub falso en memoria: la API de contenidos (listar, leer, crear/actualizar con sha, borrar).
import assert from 'node:assert/strict';
import * as gh from '../src/github.js';

let passed = 0;
const t = async (name, fn) => { await fn(); passed++; console.log('ok  ' + name); };

function fakeGitHub(initial = {}) {
  const files = new Map(Object.entries(initial)), log = [];
  let n = 0;
  const shaOf = () => 'sha' + ++n;
  const store = new Map([...files].map(([k, v]) => [k, { text: v, sha: shaOf() }]));
  const res = (status, body, raw) => ({ ok: status < 300, status, json: async () => body, text: async () => raw ?? JSON.stringify(body) });
  const f = async (url, o = {}) => {
    const u = new URL(url), m = o.method || 'GET';
    const m2 = /^\/repos\/([^/]+\/[^/]+)(?:\/contents\/?(.*))?$/.exec(u.pathname);
    if (!m2) return res(404, { message: 'Not Found' });
    const path = decodeURIComponent(m2[2] || '');
    log.push(m + ' ' + path);
    if (m2[2] === undefined) return res(200, {});
    if (m === 'GET') {
      if (store.has(path)) { const e = store.get(path); return /raw/.test(o.headers.Accept) ? res(200, null, e.text) : res(200, { type: 'file', name: path.split('/').pop(), sha: e.sha, size: e.text.length }); }
      const pre = path ? path + '/' : '', items = new Map();
      for (const [k, e] of store) if (k.startsWith(pre)) { const rest = k.slice(pre.length), i = rest.indexOf('/'); if (i < 0) items.set(rest, { type: 'file', name: rest, sha: e.sha, size: e.text.length }); else items.set(rest.slice(0, i), { type: 'dir', name: rest.slice(0, i) }); }
      return items.size ? res(200, [...items.values()]) : res(404, { message: 'Not Found' });
    }
    const body = JSON.parse(o.body);
    if (m === 'PUT') {
      const cur = store.get(path);
      if (cur && cur.sha !== body.sha) return res(422, { message: 'sha does not match' });
      if (!cur && body.sha) return res(422, { message: 'sha given but file missing' });
      const sha = shaOf(); store.set(path, { text: Buffer.from(body.content, 'base64').toString('utf8'), sha });
      return res(200, { content: { sha } });
    }
    if (m === 'DELETE') {
      const cur = store.get(path);
      if (!cur) return res(404, { message: 'Not Found' });
      if (cur.sha !== body.sha) return res(409, { message: 'sha does not match' });
      store.delete(path); return res(200, {});
    }
    return res(405, {});
  };
  return { f, store, log, paths: () => [...store.keys()].sort() };
}
const C = { repo: 'u/r', branch: 'main', dir: 'dibujos', token: 'x' };

await t('listar: solo .json de la carpeta, sin la papelera ni los metadatos', async () => {
  const g = fakeGitHub({ 'dibujos/a.json': '1', 'dibujos/b.JSON': '22', 'dibujos/nota.txt': 'x', 'dibujos/_ipad-cad.json': '{}', 'dibujos/_papelera/c.json': '3' });
  assert.deepEqual((await gh.list(C, '', g.f)).map((x) => x.name), ['a.json', 'b.JSON']);
  assert.deepEqual((await gh.list(C, gh.TRASH, g.f)).map((x) => x.name), ['c.json']);
  assert.deepEqual(await gh.list(C, 'no-existe', g.f), []);
});

await t('listar: los .acad y los .json de antes, juntos', async () => {
  const g = fakeGitHub({ 'dibujos/a.acad': '1', 'dibujos/b.json': '2', 'dibujos/c.ACAD': '3', 'dibujos/nota.txt': 'x' });
  assert.deepEqual((await gh.list(C, '', g.f)).map((x) => x.name), ['a.acad', 'b.json', 'c.ACAD']);
});

await t('uniqueName: no choca con los existentes', () => {
  assert.equal(gh.uniqueName('a.acad', ['a.acad']), 'a (2).acad');
  assert.equal(gh.uniqueName('a.acad', [], 'copia'), 'a copia.acad');
  assert.equal(gh.uniqueName('a.json', ['b.json']), 'a.json');
  assert.equal(gh.uniqueName('a.json', ['a.json']), 'a (2).json');
  assert.equal(gh.uniqueName('a.json', ['a.json', 'a (2).json']), 'a (3).json');
  assert.equal(gh.uniqueName('a.json', ['a.json'], 'copia'), 'a copia.json');
  assert.equal(gh.uniqueName('a.json', ['a copia.json'], 'copia'), 'a copia (2).json');
});

await t('moverArchivo: crea el destino y borra el original; mismo contenido', async () => {
  const g = fakeGitHub({ 'dibujos/a.json': '{"x":"ñ π"}' });
  await gh.moveFile(C, 'dibujos/a.json', 'dibujos/_papelera/a.json', g.f);
  assert.deepEqual(g.paths(), ['dibujos/_papelera/a.json']);
  assert.equal(g.store.get('dibujos/_papelera/a.json').text, '{"x":"ñ π"}');
});

await t('moverArchivo: si el destino existe no toca nada', async () => {
  const g = fakeGitHub({ 'dibujos/a.json': 'A', 'dibujos/b.json': 'B' });
  await assert.rejects(() => gh.moveFile(C, 'dibujos/a.json', 'dibujos/b.json', g.f), /Ya existe/);
  assert.deepEqual(g.paths(), ['dibujos/a.json', 'dibujos/b.json']);
  assert.equal(g.store.get('dibujos/b.json').text, 'B');
});

await t('moverArchivo: si falla el borrado queda la copia y el mensaje lo dice (nunca se pierde)', async () => {
  const g = fakeGitHub({ 'dibujos/a.json': 'A' });
  const f = async (url, o = {}) => (o.method === 'DELETE' ? { ok: false, status: 500, json: async () => ({ message: 'boom' }) } : g.f(url, o));
  await assert.rejects(() => gh.moveFile(C, 'dibujos/a.json', 'dibujos/z.json', f), /Se creó «dibujos\/z.json» pero no se pudo borrar/);
  assert.deepEqual(g.paths(), ['dibujos/a.json', 'dibujos/z.json']);
});

await t('moverArchivo: si el original cambio mientras se movia, no lo borra', async () => {
  const g = fakeGitHub({ 'dibujos/a.json': 'A' });
  const f = async (url, o = {}) => { if (o.method === 'DELETE') g.store.get('dibujos/a.json').sha = 'otro'; return g.f(url, o); };
  await assert.rejects(() => gh.moveFile(C, 'dibujos/a.json', 'dibujos/z.json', f));
  assert.ok(g.store.has('dibujos/a.json'));
});

await t('copiarArchivo y borrar', async () => {
  const g = fakeGitHub({ 'dibujos/a.json': 'A' });
  await gh.copyFile(C, 'dibujos/a.json', 'dibujos/a copia.json', g.f);
  assert.deepEqual(g.paths(), ['dibujos/a copia.json', 'dibujos/a.json']);
  const sha = await gh.currentSha(C, 'dibujos/a copia.json', g.f);
  await gh.remove(C, 'dibujos/a copia.json', sha, 'x', g.f);
  assert.deepEqual(g.paths(), ['dibujos/a.json']);
  await assert.rejects(() => gh.remove(C, 'dibujos/a.json', 'viejo', 'x', g.f), /Conflicto/);
});

await t('metadatos: protegidos, con reintento si otro dispositivo escribio en medio', async () => {
  const g = fakeGitHub({});
  assert.deepEqual((await gh.loadMeta(C, g.f)).meta.protected, []);
  await gh.updateMeta(C, (m) => { m.protected = ['a.json']; }, g.f);
  assert.deepEqual((await gh.loadMeta(C, g.f)).meta.protected, ['a.json']);
  let once = true;
  const f = async (url, o = {}) => { if (o.method === 'PUT' && once && /_ipad-cad/.test(url)) { once = false; g.store.get('dibujos/_ipad-cad.json').sha = 'cambio'; } return g.f(url, o); };
  await gh.updateMeta(C, (m) => { m.protected = [...m.protected, 'b.json']; }, f);
  assert.deepEqual((await gh.loadMeta(C, g.f)).meta.protected, ['a.json', 'b.json']);
  g.store.set('dibujos/_ipad-cad.json', { text: '{ roto', sha: 's' });
  assert.deepEqual((await gh.loadMeta(C, g.f)).meta.protected, []);
});

await t('fecha del ultimo cambio: pide el ultimo commit del archivo y recuerda por sha', async () => {
  globalThis.localStorage = { d: {}, getItem(k) { return this.d[k] ?? null; }, setItem(k, v) { this.d[k] = String(v); }, removeItem(k) { delete this.d[k]; } };
  let calls = 0, url = '';
  const f = async (u) => { calls++; url = u; return { ok: true, status: 200, json: async () => [{ commit: { committer: { date: '2026-11-17T10:00:00Z' } } }] }; };
  assert.equal(await gh.fileDate(C, 'dibujos/a.json', 's1', f), '2026-11-17T10:00:00Z');
  assert.match(url, /\/commits\?sha=main&path=dibujos%2Fa\.json&per_page=1/);
  assert.equal(await gh.fileDate(C, 'dibujos/a.json', 's1', f), '2026-11-17T10:00:00Z');
  assert.equal(calls, 1); // la segunda salio de la memoria
  assert.equal(gh.cachedDate(C, 'dibujos/a.json', 's1'), '2026-11-17T10:00:00Z');
  assert.equal(gh.cachedDate(C, 'dibujos/a.json', 's2'), null); // otro sha: el archivo cambio
  const vacio = async () => ({ ok: true, status: 200, json: async () => [] });
  assert.equal(await gh.fileDate(C, 'dibujos/b.json', 's9', vacio), null);
});

// ---- guardar: reintentos ante un conflicto y sobrescribir sin el sha del archivo
// Un GitHub falso que envuelve al de arriba: failPut(n) hace que los n primeros PUT den 409 aunque el sha sea bueno (una rama que se mueve);
// stale(path, sha) hace que el GET del sha devuelva uno viejo (una replica atrasada); y entiende la API de datos de git para forceWrite.
function wrap(fake, { failPut = 0, stale = null } = {}) {
  let fails = failPut, head = 1; const blobs = new Map(), commits = new Map(), trees = new Map(), calls = [];
  const res = (status, body) => ({ ok: status < 300, status, json: async () => body, text: async () => JSON.stringify(body) });
  const f = async (url, o = {}) => {
    const u = new URL(url), m = o.method || 'GET', g = /^\/repos\/[^/]+\/[^/]+\/git\/(.*)$/.exec(u.pathname);
    calls.push(m + ' ' + (g ? 'git/' + g[1] : decodeURIComponent(u.pathname.split('/contents/')[1] || '')));
    if (g) {
      const r = g[1], b = o.body ? JSON.parse(o.body) : null;
      if (m === 'GET' && r.startsWith('ref/heads/')) return res(200, { object: { sha: 'c' + head } });
      if (m === 'GET' && r.startsWith('commits/')) return res(200, { tree: { sha: 't' + head } });
      if (m === 'POST' && r === 'blobs') { const id = 'b' + blobs.size; blobs.set(id, Buffer.from(b.content, 'base64').toString('utf8')); return res(201, { sha: id }); }
      if (m === 'POST' && r === 'trees') { const id = 'tt' + trees.size; trees.set(id, b.tree); return res(201, { sha: id }); }
      if (m === 'POST' && r === 'commits') { const id = 'cc' + commits.size; commits.set(id, { tree: b.tree, parents: b.parents }); return res(201, { sha: id }); }
      if (m === 'PATCH' && r.startsWith('refs/heads/')) {
        const cm = commits.get(b.sha);
        if (!cm.parents.includes('c' + head)) return res(422, { message: 'Update is not a fast forward' });
        for (const e of trees.get(cm.tree)) fake.store.set(e.path, { text: blobs.get(e.sha), sha: 'g' + (++head) });
        return res(200, {});
      }
    }
    if (m === 'PUT' && fails > 0) { fails--; return res(409, { message: 'is at abc but expected def' }); }
    const r = await fake.f(url, o);
    if (stale && m === 'GET' && decodeURIComponent(u.pathname).endsWith('/contents/' + stale.path) && !/raw/.test(o.headers.Accept)) { const j = await r.json(); return res(200, { ...j, sha: stale.sha }); }
    return r;
  };
  return { f, calls };
}
const noWait = async () => {};

await t('guardar: sin conflicto escribe a la primera', async () => {
  const fake = fakeGitHub({ 'dibujos/a.acad': 'viejo' }), w = wrap(fake);
  const r = await gh.save(C, 'dibujos/a.acad', 'nuevo', 'm', { f: w.f, wait: noWait });
  assert.equal(r.retries, 0); assert.equal(fake.store.get('dibujos/a.acad').text, 'nuevo');
});

await t('guardar: un conflicto pasajero (la rama se mueve) se reintenta solo y guarda', async () => {
  const fake = fakeGitHub({ 'dibujos/a.acad': 'viejo' }), w = wrap(fake, { failPut: 2 }), pausas = [];
  const r = await gh.save(C, 'dibujos/a.acad', 'nuevo', 'm', { f: w.f, wait: async (ms) => { pausas.push(ms); } });
  assert.equal(r.retries, 2); assert.equal(fake.store.get('dibujos/a.acad').text, 'nuevo');
  assert.deepEqual(pausas, [400, 800]); // pausa creciente
});

await t('guardar: si otro cambio el archivo en medio, no sobrescribe: avisa con el sha nuevo', async () => {
  const fake = fakeGitHub({ 'dibujos/a.acad': 'viejo' });
  let n = 0;
  const w = wrap(fake);
  const f = async (url, o = {}) => { // en el primer PUT, otro dispositivo ya cambio el archivo
    if ((o.method || 'GET') === 'PUT' && n++ === 0) fake.store.set('dibujos/a.acad', { text: 'de otro', sha: 'otro' });
    return w.f(url, o);
  };
  await assert.rejects(gh.save(C, 'dibujos/a.acad', 'mio', 'm', { f, wait: noWait }), (e) => e instanceof gh.GhConflict && e.remote === 'otro' && e.persistent === false);
  assert.equal(fake.store.get('dibujos/a.acad').text, 'de otro'); // no se piso
});

await t('guardar: si GitHub sigue rechazando con el mismo sha (replica atrasada), avisa como persistente y no lo repite sin fin', async () => {
  const fake = fakeGitHub({ 'dibujos/a.acad': 'viejo' }), w = wrap(fake, { stale: { path: 'dibujos/a.acad', sha: 'viejisimo' } });
  await assert.rejects(gh.save(C, 'dibujos/a.acad', 'mio', 'm', { f: w.f, wait: noWait }), (e) => e instanceof gh.GhConflict && e.persistent === true && /sha does not match/.test(e.detail));
  assert.equal(w.calls.filter((c) => c.startsWith('PUT')).length, 3); // 3 intentos, no mas
});

await t('guardar: un error que no es un conflicto (sin conexion, permisos) pasa tal cual', async () => {
  const f = async () => { throw new Error('red'); };
  await assert.rejects(gh.save(C, 'dibujos/a.acad', 'x', 'm', { f, wait: noWait }), (e) => e.status === 0 && !e.conflict);
});

await t('el conflicto trae lo que dijo GitHub (no solo «el archivo cambió»)', async () => {
  const fake = fakeGitHub({ 'dibujos/a.acad': 'viejo' });
  await assert.rejects(gh.write(C, 'dibujos/a.acad', 'x', 'm', 'sha-malo', fake.f), (e) => e.conflict && /sha does not match/.test(e.message) && e.detail === 'sha does not match');
});

await t('sobrescribir sin sha: reemplaza el contenido aunque el sha del archivo no sirva (antes: borrar y subir de nuevo)', async () => {
  const fake = fakeGitHub({ 'dibujos/a.acad': 'viejo' }), w = wrap(fake, { stale: { path: 'dibujos/a.acad', sha: 'viejisimo' } });
  const sha = await gh.forceWrite(C, 'dibujos/a.acad', 'mi version', 'm', { f: w.f, wait: noWait });
  assert.equal(fake.store.get('dibujos/a.acad').text, 'mi version'); assert.ok(sha);
  assert.ok(!w.calls.some((c) => c.startsWith('DELETE') || c.startsWith('PUT')), 'sin borrar ni usar el sha del archivo');
});

await t('sobrescribir sin sha: si la rama avanza mientras se arma el commit, rehace sobre la nueva', async () => {
  const fake = fakeGitHub({ 'dibujos/a.acad': 'viejo' }), w = wrap(fake);
  let patches = 0;
  const f = async (url, o = {}) => { if ((o.method || 'GET') === 'PATCH' && patches++ === 0) return { ok: false, status: 422, json: async () => ({ message: 'Update is not a fast forward' }), text: async () => '' }; return w.f(url, o); };
  await gh.forceWrite(C, 'dibujos/a.acad', 'mi version', 'm', { f, wait: noWait });
  assert.equal(patches, 2); assert.equal(fake.store.get('dibujos/a.acad').text, 'mi version');
});

await t('sobrescribir sin sha: crea el archivo si no existia', async () => {
  const fake = fakeGitHub({}), w = wrap(fake);
  await gh.forceWrite(C, 'dibujos/nuevo.acad', 'hola', 'm', { f: w.f, wait: noWait });
  assert.equal(fake.store.get('dibujos/nuevo.acad').text, 'hola');
});

console.log(`\n${passed} pruebas de GitHub pasaron`);
