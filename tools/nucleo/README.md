# Núcleo 3D: código fuente

A-CAD hace los sólidos con Open CASCADE, compilado a WebAssembly por el paquete de npm `replicad-opencascadejs`. Su licencia es la
LGPL 2.1, que pide ofrecer el código fuente exacto en el mismo lugar desde donde se distribuye el programa.

- `fuentes.json`: la versión del paquete y el commit de cada fuente.
- `reunir.mjs`: descarga todo, comprueba que corresponde a ese paquete y lo deja en una carpeta (unos 85 MB).

```sh
node tools/nucleo/reunir.mjs ~/nucleo-fuentes
```

## Publicarlo

En GitHub: **Actions → Núcleo 3D → Run workflow**, rama `main`. Crea el release `nucleo-3d-N`. **No borres un release** que use una app
publicada.

El release debe existir **antes** de que A-CAD publique el núcleo. Si cambia la versión del paquete, hay que actualizar
`fuentes.json`, con otro número de release, y publicar primero las fuentes nuevas.
