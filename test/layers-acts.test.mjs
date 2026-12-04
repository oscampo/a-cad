// Los actuadores pueden estar en una capa: nacen en la capa actual, cuentan como elementos de ella, aparecen en su grupo del arbol y,
// con la capa apagada, isHidden lo dice (main.js no los dibuja) sin que dejen de poder moverse en la simulacion.
import assert from 'node:assert/strict';
import { newDoc, addPoint, addLine, addLayer, deleteLayer, layerCount, isHidden } from '../src/model.js';
import { addLinear, addRotary } from '../src/actuators.js';
import { buildTree } from '../src/tree.js';

let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const mk = () => { const d = newDoc(); const a = addPoint(d, 0, 0), b = addPoint(d, 10, 0); const l = addLine(d, a, b); return { d, a, b, l }; };

t('un actuador nace en la capa actual', () => {
  const { d, a, b } = mk();
  const sin = addLinear(d, a, b);
  assert.equal(d.acts[sin].layer, undefined);
  const y = addLayer(d, 'Oculta');
  const con = addLinear(d, a, b);
  assert.equal(d.acts[con].layer, y);
  assert.equal(layerCount(d, y), 1);
});

t('apagar la capa lo oculta; encenderla lo muestra', () => {
  const { d, a, b } = mk();
  const y = addLayer(d, 'Oculta');
  const id = addLinear(d, a, b);
  assert.equal(isHidden(d, d.acts[id]), false);
  d.layers[y].on = false;
  assert.equal(isHidden(d, d.acts[id]), true);
  d.layers[y].on = true;
  assert.equal(isHidden(d, d.acts[id]), false);
});

t('borrar la capa deja al actuador sin capa', () => {
  const { d, a, b, l } = mk();
  const y = addLayer(d, 'Oculta');
  const m = addLinear(d, a, b), r = addRotary(d, l, a);
  assert.equal(deleteLayer(d, y), 2);
  assert.equal(d.acts[m].layer, undefined);
  assert.equal(d.acts[r].layer, undefined);
});

t('el arbol por capa pone al actuador en el grupo de su capa, y por tipo en «Actuadores»', () => {
  const { d, a, b } = mk();
  const y = addLayer(d, 'Oculta');
  const id = addLinear(d, a, b);
  const names = (nodes) => nodes.map((n) => n.label);
  const byLayer = buildTree(d, { by: 'layer' });
  const gy = byLayer.find((g) => g.layerId === y);
  assert.ok(gy.children.some((g) => g.key === 'g:ac' && g.children.some((n) => n.act === id)), 'falta el actuador en su capa: ' + names(gy.children));
  assert.ok(!byLayer.some((g) => g.key === 'g:ac'), 'el actuador no debe repetirse fuera de su capa');
  const byType = buildTree(d, { by: 'type' });
  assert.ok(byType.some((g) => g.key === 'g:ac' && g.children.some((n) => n.act === id)));
});

console.log(`\n${passed} pruebas de actuadores en capas pasaron`);
