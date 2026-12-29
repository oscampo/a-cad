// Copiar textos con sus resultados (grupo Copiar): legible (Unicode), LaTeX y la escritura de A-CAD. Ver src/copytext.js.
import assert from 'node:assert/strict';
import { formulaAs, shownAs } from '../src/copytext.js';
import { newDoc, addPoint, addText } from '../src/model.js';
import { textValue } from '../src/text.js';
import { setDecimal } from '../src/locale.js';

setDecimal('.');
let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const both = (src, uni, tex) => { assert.equal(formulaAs(src, 'uni'), uni); assert.equal(formulaAs(src, 'tex'), tex); };

t('fórmulas: potencias, productos implícitos, fracciones, raíces, índices', () => {
  both('x^5-10*x^3+15*x', 'x⁵ − 10x³ + 15x', 'x^{5} - 10x^{3} + 15x');
  both('sqrt(2)/2', '√2/2', '\\frac{\\sqrt{2}}{2}');
  both('(x+1)/(x-1)', '(x + 1)/(x − 1)', '\\frac{x + 1}{x - 1}');
  both('root(3)(8)', '³√8', '\\sqrt[3]{8}');
  both('x_1^2+x_2^2', 'x₁² + x₂²', 'x_{1}^{2} + x_{2}^{2}');
  both('σ_y:=2', 'σ_y := 2', '\\sigma _{y} := 2');
  both('-z^5', '−z⁵', '-z^{5}');
  both('a*b', 'a · b', 'a \\cdot b');
});

t('cadenas: en la escritura de A-CAD llevan solo comillas rectas, "a" y ["a", "b"] (no "“a”")', () => {
  const d = newDoc(); addText(d, addPoint(d, 0, 0), '$$C:["a","b","c"]\nC=\nD_(2,2):C\nm:"x"\nm=\nD=$$', {});
  const sh = textValue(d, Object.values(d.texts)[0]);
  assert.equal(shownAs(sh, 'acad'), 'C:=["a","b","c"]\nC=["a", "b", "c"]\nD_(2,2):=C\nm:="x"\nm="x"\nD=[0, 0; 0, ["a", "b", "c"]]');
  assert.match(shownAs(sh, 'uni'), /C = \[“a”, “b”, “c”\]/); // legible: comillas tipograficas
});

t('factorial: n! va pegado a lo que factorea (a/n! es a sobre n!, (n!)² con exponente)', () => {
  both('a/n!', 'a/n!', '\\frac{a}{n!}');
  both('(n+1)!/2', '(n + 1)!/2', '\\frac{(n + 1)!}{2}');
  assert.equal(formulaAs('x^n/n!', 'tex'), '\\frac{x^{n}}{n!}');
  assert.match(formulaAs('n!^2', 'uni'), /^\(n!\)/);
  assert.equal(formulaAs('(z+1)/n!', 'acad'), '(z+1)/n!');
});

t('derivada respecto de un elemento: d/dx_k f(x)_j, con x_(k) y f(x)_(j) como en el cálculo', () => {
  const sh = (src) => { const d = newDoc(); d.decimal = '.'; addText(d, addPoint(d, 0, 0), '$$' + src + '$$', {}); return textValue(d, Object.values(d.texts)[0]); };
  assert.equal(shownAs(sh('deriv(f(x)_(j),x_(k))'), 'tex'), '$$\\frac{d}{\\mathrm{dx_k}} f(x)_{j}$$');
  assert.equal(shownAs(sh('deriv(f(x)_j,x_k)'), 'tex'), '$$\\frac{d}{\\mathrm{dx_k}} f(x)_{j}$$'); // sin paréntesis, igual
  assert.match(shownAs(sh('deriv(f(x)_(j),x_(k))'), 'uni'), /^d\/\(dxₖ\) f\(x\)ⱼ$/);
  assert.equal(shownAs(sh('deriv(sin(x),x)'), 'tex'), '$$\\frac{d}{\\mathrm{dx}} \\sin (x)$$'); // la de siempre no cambia
});

t('derivadas e integrales en la escritura de A-CAD: se copian literales, con el separador que escribió el usuario', () => {
  const cp = (src, dec = '.') => { const d = newDoc(); d.decimal = dec; const tx = '$$' + src + '$$'; addText(d, addPoint(d, 0, 0), tx, {}); return shownAs(textValue(d, Object.values(d.texts)[0]), 'acad', tx); };
  for (const src of ['deriv(sin(x),x)', 'deriv(sin(x);x)', 'deriv(x^2+1, x, 2)', 'deriv(deriv(sin(x);x);y)', 'integral(x^2,x)', 'integral(x^2; x)', 'deriv(f(x)_(j),x_(k))']) assert.equal(cp(src), src); // idénticas a lo escrito
  assert.equal(cp('deriv(x^2,x)', ','), 'deriv(x^2,x)'); // con coma decimal, lo que el usuario escribió
  assert.equal(cp('deriv(x^2;x)', ','), 'deriv(x^2;x)');
  const mix = cp('x:3\nderiv(x^3;x)=\nintegral(x^3,x)='); // varias en un texto, cada una con la suya
  assert.ok(mix.includes('deriv(x^3;x)') && mix.includes('integral(x^3,x)'), mix);
});

t('relaciones, funciones, matrices y sumatorias', () => {
  both('sin(x)≡a', 'sin(x) ≡ a', '\\sin (x) \\equiv a');
  both('α≤3', 'α ≤ 3', '\\alpha \\le 3');
  both('[1, 2; 3, 4]', '[1, 2; 3, 4]', '\\begin{bmatrix} 1 & 2 \\\\ 3 & 4 \\end{bmatrix}');
  both('sum_(k=1)^3(k^2)=14', '∑ₖ₌₁³(k²) = 14', '\\sum_{k = 1}^{3}\\left(k^{2}\\right) = 14');
});

t('un texto entero, con sus salidas calculadas, en los tres formatos', () => {
  const d = newDoc(); d.decimal = '.';
  const id = addText(d, addPoint(d, 0, 0), 'Polinomio $$He5(x):x^5-10*x^3+15*x\nv:[1;2]\nsqrt(2)/2=$$ y $a:3$', {});
  const s = textValue(d, d.texts[id]);
  assert.equal(shownAs(s, 'uni'), 'Polinomio He5(x) := x⁵ − 10x³ + 15x\nv := [1; 2]\n√2/2 = 0.707 y a := 3');
  assert.equal(shownAs(s, 'tex'), 'Polinomio $$He5(x) := x^{5} - 10x^{3} + 15x$$\n$$v := \\begin{bmatrix} 1 \\\\ 2 \\end{bmatrix}$$\n$$\\frac{\\sqrt{2}}{2} = 0.707$$ y $a := 3$');
  assert.equal(shownAs(s, 'acad'), 'Polinomio He5(x):=x^5-10*x^3+15*x\nv:=[1; 2]\nsqrt(2)/2=0.707 y a:=3');
});

t('una unidad de varias letras entre paréntesis no lleva marcas de variable, y el gradiente se dibuja ∇ y se copia como grad', () => {
  const d = newDoc(); addText(d, addPoint(d, 0, 0), "$C::(2*q)'(pF/m)$ $h::-grad(v_{a})'(V/mm)$ $ancho:2$ $f(x):x^2$ $g::f'(ancho)$", {});
  const x = Object.values(d.texts)[0], s = textValue(d, x);
  assert.match(s, /" pF\/m"/); assert.match(s, /" V\/mm"/); assert.match(s, /\\grad /);
  assert.match(s, /f'\(\uE004ancho\uE005\)/, 'en una prima, lo de dentro es una variable');
  assert.match(shownAs(s, 'acad', x.text), /-grad\(v_\{a\}\)/); assert.match(shownAs(s, 'tex', x.text), /-\\nabla v_/);
});

t('la comilla: derivada si antes hay una función del dibujo, unidad si no; el dibujo dice lo mismo que el cálculo', () => {
  const ve = (e) => { const d = newDoc(); ['f(x):x^2', 'v(t):3*t^2', 'm:5', 'mm:8', 't:2', 'a:7', `${e}=`, `Z:${e}`].forEach((s, i) => addText(d, addPoint(d, 0, -10 * i), `$${s}$`, {})); return Object.values(d.texts).slice(-2).map((x) => textValue(d, x).replace(/[\uE000-\uF8FF$]/g, '')); };
  for (const [e, v] of [["f'(m)", 10], ["f'(mm)", 16], ["f'(2*m)", 20], ["f'(2)", 4], ["v'(t)", 12], ["2*f'(mm)", 32]]) assert.deepEqual(ve(e), [`${e}=${v}`, `Z:=${e}`], e);
  assert.deepEqual(ve("a'(m/s)"), ['a " m/s"=7 " m/s"', 'Z:=a " m/s"']);
  assert.deepEqual(ve("f(3)'(mm)"), ['f(3) " mm"=9 " mm"', 'Z:=f(3) " mm"'], 'el valor de la función, en mm');
});

console.log(`\n${passed} pruebas de copiar resultados`);
