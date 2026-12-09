// Aviso de versión nueva en GitHub: la decisión (solo GitHub cambió / cambiaron los dos / sin aviso) y la firma.
import assert from 'node:assert/strict';
import { sigOf, classify, checkDue, whenText } from '../src/ghsync.js';

let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };

t('la firma distingue cualquier cambio y es estable', () => {
  const a = JSON.stringify({ texts: { t1: { text: '$$m:0.1$$' } } });
  assert.equal(sigOf(a), sigOf(a));
  assert.notEqual(sigOf(a), sigOf(a.replace('0.1', '0.2')));
  assert.notEqual(sigOf(''), sigOf(' '));
  assert.notEqual(sigOf('ab'), sigOf('ba'));
});

t('sin cambios en GitHub, o sin archivo, o sin referencia: no hay aviso', () => {
  assert.equal(classify({ known: 'a', cur: 'a', sigNow: 's1', sigSynced: 's1' }), 'none');
  assert.equal(classify({ known: 'a', cur: 'a', sigNow: 's2', sigSynced: 's1' }), 'none'); // solo cambió lo de aquí: lo cubre el guardado
  assert.equal(classify({ known: 'a', cur: null, sigNow: 's1', sigSynced: 's1' }), 'none'); // ya no existe o no se pudo leer
  assert.equal(classify({ known: null, cur: 'b', sigNow: 's1', sigSynced: 's1' }), 'none'); // sin sha recordado no se sabe qué es «nuevo»
});

t('GitHub cambió y aquí no hay cambios: se puede actualizar sin perder nada', () => {
  assert.equal(classify({ known: 'a', cur: 'b', sigNow: 's1', sigSynced: 's1' }), 'remote');
});

t('GitHub cambió y aquí también, o no se sabe: se trata como los dos cambiados (lo seguro)', () => {
  assert.equal(classify({ known: 'a', cur: 'b', sigNow: 's2', sigSynced: 's1' }), 'both');
  assert.equal(classify({ known: 'a', cur: 'b', sigNow: 's1', sigSynced: null }), 'both'); // autoguardado de antes de existir la firma
  assert.equal(classify({ known: 'a', cur: 'b', sigNow: 's1', sigSynced: undefined }), 'both');
});

t('se mira como mucho una vez por minuto', () => {
  assert.equal(checkDue(0, 1.8e12), true); // nunca se miró (last = 0, ahora = una fecha real)
  assert.equal(checkDue(1000, 30000), false);
  assert.equal(checkDue(1000, 61000), true);
  assert.equal(checkDue(5000, 4000), true); // el reloj retrocedió: se mira
});

t('la fecha del aviso: texto corto, o vacío si no es una fecha', () => {
  assert.match(whenText('2026-12-09T14:32:00Z', 'es'), /\d/);
  assert.equal(whenText('', 'es'), '');
  assert.equal(whenText(null, 'es'), '');
  assert.equal(whenText('no es fecha', 'es'), '');
});

console.log(passed + ' pruebas de ghsync pasaron');
