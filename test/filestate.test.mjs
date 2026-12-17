// Estado de guardado (filestate.js): cuándo el rótulo lleva «*».
import assert from 'node:assert/strict';
import { isDirty, tagText } from '../src/filestate.js';

assert.equal(isDirty({ sigNow: 'a', fileSig: 'a', hasName: true, empty: false }), false, 'igual a lo guardado: sin asterisco');
assert.equal(isDirty({ sigNow: 'b', fileSig: 'a', hasName: true, empty: false }), true, 'cambió');
assert.equal(isDirty({ sigNow: 'a', fileSig: 'b', hasName: true, empty: false }), true, 'vuelve a otro estado: cambió');
assert.equal(isDirty({ sigNow: 'x', fileSig: null, hasName: true, empty: false }), true, 'sin referencia: se supone sin guardar');
assert.equal(isDirty({ sigNow: 'x', fileSig: null, hasName: false, empty: true }), false, 'vacío y sin nombre: nada que guardar');
assert.equal(isDirty({ sigNow: 'x', fileSig: null, hasName: false, empty: false }), true, 'con dibujo y sin nombre: sin guardar');
assert.equal(tagText('pendulo', 'acad', true), 'pendulo.acad*');
assert.equal(tagText('pendulo', 'acad', false), 'pendulo.acad');
assert.equal(tagText('', 'acad', true), 'sin nombre*');
assert.equal(tagText('', 'acad', false), 'sin nombre');
console.log('filestate: ok');
