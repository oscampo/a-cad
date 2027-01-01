"""Genera la tabla y valida las tres rondas de navegador.py."""
import json
from statistics import median
from pathlib import Path

data = json.loads(Path('resultados.json').read_text())
runs = [[r for r in data['runs'] if r['motor'] == m] for m in ('occt', 'geonel')]
for checks in runs:
    assert len(checks) == 3 and all(r['n'] == 11 for r in checks)
    print(checks[0]['motor'], 'inicio', [round(r['initMs'], 2) for r in checks])
print('| Caso | OCCT (ms) | Geonel (ms) | Triángulos OCCT / Geonel |')
print('|---|---:|---:|---:|')
for key in runs[0][0]['resultados']:
    o, g = [[r['resultados'][key] for r in checks] for checks in runs]
    if o[0]['V']=='rechazo':
        print('|',key,'|',o[0].get('error','aceptado'),'|',g[0].get('error','aceptado'),'| — |')
        continue
    for r in o+g:
        assert r['ok'], (key,r)
    for r in g:
        assert isinstance(r['step'],list)
        if r['V'] is None:
            assert r['step']==['sheet']
        else:
            assert abs(sum(r['step'])-r['V']) <= 1e-8*max(1,r['V'])
    times = [median(r['ms'] for r in checks) for checks in (o,g)]
    print(f"| {key} | {times[0]:.2f} | {times[1]:.2f} | {o[0]['tri']} / {g[0]['tri']} |")
