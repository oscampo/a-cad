// Iconos: genericos de Lucide (ISC) incluidos en el build y simbolos de CAD propios,
// todos con el mismo estilo (24x24, trazo 2, extremos redondeados).
import undo from 'lucide-static/icons/undo-2.svg?raw';
import cog from 'lucide-static/icons/cog.svg?raw';
import redo from 'lucide-static/icons/redo-2.svg?raw';
import trash from 'lucide-static/icons/trash-2.svg?raw';
import fit from 'lucide-static/icons/maximize.svg?raw';
import grid from 'lucide-static/icons/grid-3x3.svg?raw';
import magnet from 'lucide-static/icons/magnet.svg?raw';
import eye from 'lucide-static/icons/eye.svg?raw';
import eyeOff from 'lucide-static/icons/eye-off.svg?raw';
import layers from 'lucide-static/icons/layers.svg?raw';
import settings2 from 'lucide-static/icons/sliders-horizontal.svg?raw';
import hand from 'lucide-static/icons/hand.svg?raw';
import save from 'lucide-static/icons/save.svg?raw';
import folderOpen from 'lucide-static/icons/folder-open.svg?raw';
import filePlus from 'lucide-static/icons/file-plus.svg?raw';
import image from 'lucide-static/icons/image.svg?raw';
import download from 'lucide-static/icons/download.svg?raw';
import lock from 'lucide-static/icons/lock.svg?raw';
import equal from 'lucide-static/icons/equal.svg?raw';
import pointer from 'lucide-static/icons/mouse-pointer-2.svg?raw';
import circle from 'lucide-static/icons/circle.svg?raw';
import ruler from 'lucide-static/icons/ruler.svg?raw';
import pencil from 'lucide-static/icons/pencil.svg?raw';
import pencilRuler from 'lucide-static/icons/pencil-ruler.svg?raw';
import unlock from 'lucide-static/icons/lock-open.svg?raw';
import menu from 'lucide-static/icons/menu.svg?raw';
import listTree from 'lucide-static/icons/list-tree.svg?raw';
import help from 'lucide-static/icons/circle-help.svg?raw';
import copy from 'lucide-static/icons/copy.svg?raw';
import paste from 'lucide-static/icons/clipboard-paste.svg?raw';
import copyUni from 'lucide-static/icons/clipboard-type.svg?raw'; // copiar texto legible (Unicode)
import copyTex from 'lucide-static/icons/sigma.svg?raw'; // copiar como LaTeX
import copyAcad from 'lucide-static/icons/code-xml.svg?raw'; // copiar en la escritura de A-CAD
import ctrGroup from 'lucide-static/icons/group.svg?raw';
import ctrDissolve from 'lucide-static/icons/link-2-off.svg?raw';
import ctrMake from 'lucide-static/icons/vector-square.svg?raw';
import ungroup from 'lucide-static/icons/ungroup.svg?raw';
import cloudUp from 'lucide-static/icons/cloud-upload.svg?raw';
import cloudDown from 'lucide-static/icons/cloud-download.svg?raw';
import library from 'lucide-static/icons/library.svg?raw';
import database from 'lucide-static/icons/database.svg?raw';
import fileImage from 'lucide-static/icons/file-image.svg?raw';
import scissors from 'lucide-static/icons/scissors.svg?raw';
import fileOutput from 'lucide-static/icons/file-output.svg?raw';
import imagePlus from 'lucide-static/icons/image-plus.svg?raw';

const S = (inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;

const custom = {
  point: S('<circle cx="12" cy="12" r="2.5" fill="currentColor"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/>'),
  line: S('<path d="M5 19 19 5"/><circle cx="5" cy="19" r="2" fill="currentColor"/><circle cx="19" cy="5" r="2" fill="currentColor"/>'),
  intersect: S('<path d="M4 4l16 16M4 20 20 4"/><circle cx="12" cy="12" r="3" fill="var(--btn, #fff)"/>'),
  'con-h': S('<path d="M3 12h18"/><circle cx="3.5" cy="12" r="1.5" fill="currentColor"/><circle cx="20.5" cy="12" r="1.5" fill="currentColor"/><path d="M9 6h6M9 18h6" opacity=".35"/>'),
  'con-v': S('<path d="M12 3v18"/><circle cx="12" cy="3.5" r="1.5" fill="currentColor"/><circle cx="12" cy="20.5" r="1.5" fill="currentColor"/><path d="M6 9v6M18 9v6" opacity=".35"/>'),
  // distribuir: tres marcas con la misma separacion entre ellas (las cotas iguales abajo o a la derecha)
  'con-dsh': S('<path d="M4 5v10M12 5v10M20 5v10"/><path d="M5.5 19h5M13.5 19h5" opacity=".55"/><path d="M5.5 17.5v3M10.5 17.5v3M13.5 17.5v3M18.5 17.5v3" opacity=".55"/>'),
  'con-dsv': S('<path d="M5 4h10M5 12h10M5 20h10"/><path d="M19 5.5v5M19 13.5v5" opacity=".55"/><path d="M17.5 5.5h3M17.5 10.5h3M17.5 13.5h3M17.5 18.5h3" opacity=".55"/>'),
  // acomodar textos: los bloques de texto son barras (renglones); la guia o la cota, mas tenue
  'ar-left': S('<path d="M4 3v18" opacity=".55"/><path d="M7 6h13M7 12h8M7 18h11"/>'),
  'ar-right': S('<path d="M20 3v18" opacity=".55"/><path d="M4 6h13M9 12h8M6 18h11"/>'),
  'ar-center': S('<path d="M12 3v2M12 9v2M12 15v2M12 21v1" opacity=".55"/><path d="M5 7h14M8 13h8M6 19h12"/>'),
  'ar-top': S('<path d="M3 3h18" opacity=".55"/><rect x="6" y="6" width="4" height="13" rx="1"/><rect x="14" y="6" width="4" height="7" rx="1"/>'),
  'ar-middle': S('<path d="M2 12h3M11 12h2M19 12h3" opacity=".55"/><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="8" width="4" height="8" rx="1"/>'),
  'ar-bottom': S('<path d="M3 21h18" opacity=".55"/><rect x="6" y="5" width="4" height="13" rx="1"/><rect x="14" y="11" width="4" height="7" rx="1"/>'),
  'ar-stack': S('<path d="M4 4h10M4 8h7M4 13h12M4 17h8"/><path d="M19 5v13M16.5 15.5 19 18l2.5-2.5" opacity=".55"/>'),
  'ar-distv': S('<rect x="2" y="2" width="11" height="4" rx="1"/><rect x="2" y="10" width="11" height="4" rx="1"/><rect x="2" y="18" width="11" height="4" rx="1"/><path d="M19 6v4M19 14v4" opacity=".55"/><path d="M17 6h4M17 10h4M17 14h4M17 18h4" opacity=".55"/>'),
  'ar-disth': S('<rect x="2" y="4" width="4" height="9" rx="1"/><rect x="10" y="4" width="4" height="9" rx="1"/><rect x="18" y="4" width="4" height="9" rx="1"/><path d="M6 19h4M14 19h4" opacity=".55"/><path d="M6 17v4M10 17v4M14 17v4M18 17v4" opacity=".55"/>'),
  'ar-open': S('<path d="M4 4h16" opacity=".55"/><path d="M4 15h12M4 19h8"/><path d="M12 6v5M9.5 8.5 12 11l2.5-2.5" opacity=".55"/>'),
  'ar-pgup': S('<path d="M6 3h12v18H6z" opacity=".55"/><path d="M9 17h6M12 13V6M9 9l3-3 3 3"/>'),
  'ar-pgdn': S('<path d="M6 3h12v18H6z" opacity=".55"/><path d="M9 7h6M12 11v7M9 15l3 3 3-3"/>'),
  'con-par': S('<path d="M4 15 14 5M10 21 20 11"/>'),
  'con-perp': S('<path d="M5 4v16h16"/><path d="M5 14h6v6"/>'),
  // coincidente: dos lineas de distinta inclinacion que se unen en un punto (V invertida)
  'con-coi': S('<path d="M3 20 11 4.5 21 16"/><circle cx="11" cy="4.5" r="2.3" fill="currentColor"/>'),
  // colineal: extremo de una linea, tramo punteado, inicio de otra linea
  'con-col': S('<path d="M1.5 12H6"/><circle cx="7.6" cy="12" r="1.7" fill="currentColor"/><path d="M11 12h.01M14 12h.01"/><circle cx="16.4" cy="12" r="1.7" fill="currentColor"/><path d="M18 12h4.5"/>'),
  'arc-c': S('<path d="M5 19V5M5 19h14" opacity=".4"/><path d="M19 19A14 14 0 0 0 5 5"/><circle cx="5" cy="19" r="1.8" fill="currentColor"/><circle cx="19" cy="19" r="1.8" fill="currentColor"/><circle cx="5" cy="5" r="1.8" fill="currentColor"/>'),
  'arc-3': S('<path d="M3 20V7M3 20h13" opacity=".3" stroke-dasharray="1 3"/><path d="M3 7A13 13 0 0 1 16 20"/><circle cx="3" cy="7" r="1.8" fill="currentColor"/><circle cx="12.2" cy="10.8" r="1.8" fill="currentColor"/><circle cx="16" cy="20" r="1.8" fill="currentColor"/>'),
  // dividir: tramos separados por puntos (_._._)
  merge: S('<circle cx="4" cy="14" r="1.7" fill="currentColor"/><circle cx="20" cy="14" r="1.7" fill="currentColor"/><path d="M6 14h3M18 14h-3"/><circle cx="12" cy="14" r="2.6" fill="currentColor"/>'),
  separate: S('<circle cx="12" cy="14" r="2.6" fill="currentColor"/><path d="M10 12L4 6M14 12l6-6M10 16l-6 6M14 16l6 6"/><circle cx="4" cy="5" r="1.5"/><circle cx="20" cy="5" r="1.5"/>'),
  dissolve: S('<path d="M1.5 14h21"/><circle cx="12" cy="14" r="2.6"/><path d="M8.5 17.5l7-7"/>'),
  split: S('<path d="M1.5 14H6"/><circle cx="8" cy="14" r="1.7" fill="currentColor"/><path d="M10 14h4"/><circle cx="16" cy="14" r="1.7" fill="currentColor"/><path d="M18 14h4.5"/>'),
  // recortar: una linea cruzada por otra; el tramo de un lado queda discontinuo (quitado)
  trim: S('<path d="M12 3v18"/><path d="M3 12h9"/><path d="M15 12h.01M18.5 12h.01M22 12h.01" opacity=".6"/>'),
  // extender: la linea se alarga (flecha, tramo punteado) hasta tocar la otra
  extend: S('<path d="M20 3v18"/><path d="M3 12h7"/><path d="M12.5 12h.01M15 12h.01"/><path d="M16.5 8.5 20 12l-3.5 3.5"/>'),
  // matriz lineal: el original y copias que se van atenuando
  array: S('<rect x="2.5" y="8.5" width="5" height="7" rx="1"/><rect x="9.5" y="8.5" width="5" height="7" rx="1" opacity=".65"/><rect x="16.5" y="8.5" width="5" height="7" rx="1" opacity=".35"/>'),
  // bloqueo suave: tres ramas que salen de un nodo (direcciones que "atrapan" la linea)
  'soft-lock': S('<path d="M4.5 5 12 12.5M19.5 6 12 12.5M12 12.5 6 19"/><circle cx="4.5" cy="5" r="1.9" fill="currentColor"/><circle cx="19.5" cy="6" r="1.9" fill="currentColor"/><circle cx="6" cy="19" r="1.9" fill="currentColor"/><circle cx="12" cy="12.5" r="2.3" fill="currentColor"/>'),
  // snap al mover: un punto que se arrastra (relleno) y el objeto al que se pega (anillo y cruz)
  'free-pts': S('<path d="M5 18.5V6.5M7.5 19 15.4 9.1"/><circle cx="5" cy="19" r="2.2" fill="currentColor"/><circle cx="17.5" cy="6.5" r="3.2"/>'),
  'snap-drag': S('<circle cx="16.5" cy="7.5" r="3.2"/><path d="M16.5 2.5v2M16.5 10.5v2M11.5 7.5h2M19.5 7.5h2"/><path d="M4.5 19.5 12.5 11" stroke-dasharray="2 2.5" opacity=".6"/><circle cx="4.5" cy="19.5" r="2.2" fill="currentColor"/>'),
  // matriz circular: el original y copias girando alrededor de un centro
  'array-circ': S('<circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="4.5" r="2.2"/><circle cx="18.9" cy="15.5" r="2.2" opacity=".65"/><circle cx="5.1" cy="15.5" r="2.2" opacity=".35"/><path d="M12 12V6.7" opacity=".4" stroke-dasharray="1.5 2.5"/>'),
  // copia espejo: eje discontinuo con un triangulo y su reflejo
  mirror: S('<path d="M12 2v20" stroke-dasharray="2 3"/><path d="M9 7 3 18h6z"/><path d="M15 7l6 11h-6z" opacity=".5"/>'),
  filter: S('<path d="M3 4h18l-7 8.5V19l-4 2v-8.5z"/>'),
  // linea constructiva: punto (trazo corto), hueco, trazo, hueco, punto
  cline: S('<path d="M2.5 12h1.6M8 12h8M19.9 12h1.6"/>'),
  circle3: S('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="3" r="1.9" fill="currentColor"/><circle cx="19.8" cy="16.5" r="1.9" fill="currentColor"/><circle cx="4.2" cy="16.5" r="1.9" fill="currentColor"/>'),
  rect: S('<rect x="3" y="6" width="18" height="12" rx="1"/><circle cx="3" cy="6" r="1.9" fill="currentColor"/><circle cx="21" cy="18" r="1.9" fill="currentColor"/>'),
  'rect-c': S('<rect x="3" y="6" width="18" height="12" rx="1"/><circle cx="12" cy="12" r="1.9" fill="currentColor"/><circle cx="21" cy="18" r="1.9" fill="currentColor"/><path d="M12 12l9 6" opacity=".45" stroke-dasharray="1.5 2.5"/>'),
  polygon: S('<path d="M12 3l8.5 6.2-3.2 10H6.7l-3.2-10z"/><circle cx="12" cy="12.5" r="1.6" fill="currentColor"/>'),
  fillet: S('<path d="M5 4v9a7 7 0 0 0 7 7h8"/><path d="M5 20h.01" opacity=".6"/>'),
  chamfer: S('<path d="M5 4v8l8 8h7"/><path d="M5 20h.01" opacity=".6"/>'),
  // constructivos: circulo en traza y punto, arcos con punto en cada extremo, en gris
  ccircle: S('<circle cx="12" cy="12" r="9" stroke-dasharray="6 3 .1 3" opacity=".6"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/>'),
  carcc: S('<path d="M5 19V5M5 19h14" opacity=".25"/><path d="M5.6 5.2A14 14 0 0 1 18.6 18.4" opacity=".6"/><path d="M4 5h1.6M18.4 19H20" /><circle cx="5" cy="19" r="1.6" fill="currentColor"/>'),
  carc3: S('<path d="M3 7A13 13 0 0 1 16 20" opacity=".6" /><path d="M2.2 7h1.6M15.2 20h1.6"/><circle cx="12.2" cy="10.8" r="1.6" fill="currentColor"/>'),
  // elipse inclinada con su centro
  // elipse parcial: la elipse de referencia tenue y el tramo marcado entre dos puntos
  earc: S('<ellipse cx="12" cy="12" rx="10" ry="5.5" transform="rotate(-30 12 12)" opacity=".3" stroke-dasharray="2 2.5"/><path d="M2.9 15.1A10 5.5 -30 0 1 21.1 8.9"/><circle cx="2.9" cy="15.1" r="1.6" fill="currentColor"/><circle cx="21.1" cy="8.9" r="1.6" fill="currentColor"/>'),
  ellipse: S('<ellipse cx="12" cy="12" rx="10" ry="5.5" transform="rotate(-30 12 12)"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/>'),
  // spline: una "S" girada 90 grados (onda) con puntos en los extremos y en cada seno
  spline: S('<path d="M3 16C3 9 5 6 8 6c5 0 3 12 8 12 3 0 5-6 5-10"/><circle cx="3" cy="16" r="1.6" fill="currentColor"/><circle cx="8" cy="6" r="1.6" fill="currentColor"/><circle cx="16" cy="18" r="1.6" fill="currentColor"/><circle cx="21" cy="8" r="1.6" fill="currentColor"/>'),
  // equidistante: un tramo recto y su arco, y su copia paralela en gris
  offset: S('<path d="M3 9h8a10 10 0 0 1 10 10v2"/><path d="M3 15h8a4 4 0 0 1 4 4v2" opacity=".5"/>'),
  // abrir/cerrar spline: triangulo de lados curvos con uno discontinuo
  'spline-closed': S('<path d="M12 4C7 9 4.5 14 4 19c5 2.6 11 2.6 16 0"/><path d="M20 19c0-5-3-11-8-15" stroke-dasharray="2.4 3.2"/><circle cx="12" cy="4" r="1.9" fill="currentColor"/><circle cx="4" cy="19" r="1.9" fill="currentColor"/><circle cx="20" cy="19" r="1.9" fill="currentColor"/>'),
  rack: S('<circle cx="8" cy="8" r="4"/><path d="M2 16h20M4 16v3M8 16v3M12 16v3M16 16v3M20 16v3"/>'),
  'centerline': S('<path d="M5 4v16M19 4v16"/><path d="M12 1v22" stroke-dasharray="5 2 1 2"/>'),
  'centermark': S('<circle cx="12" cy="12" r="6"/><path d="M12 2v20M2 12h20" stroke-dasharray="5 2 1 2"/>'),
  'diagnose': S('<circle cx="11" cy="11" r="6"/><path d="m20 20-4.2-4.2"/><path d="M8.5 11h5M11 8.5v5"/>'),
  'redundant': S('<path d="M4 6h16M4 11h16M4 16h9"/><path d="m15 18 2.5 2.5L22 15"/>'),
  'mark-reset': S('<path d="M3 3l6 6M9 3 3 9"/><path d="M13 12a7 7 0 1 1-2.2 5.1"/><path d="M11 21v-4h4"/>'),
  trace: S('<path d="M3 19C6 19 8 12 12 11s5-4 6-5" stroke-dasharray="1.5 3"/><circle cx="19.5" cy="5" r="2.4" fill="currentColor"/>'),
  text: S('<path d="M5 7V5h14v2M12 5v14M9 19h6"/>'),
  'con-mid': S('<path d="M3 12h18"/><circle cx="12" cy="12" r="2.5" fill="currentColor"/><path d="M3 8v8M21 8v8M8 9.5v5M16 9.5v5" opacity=".45"/>'),
  // concentricos: dos circunferencias con el mismo centro
  'con-conc': S('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>'),
  // linea de punto medio: crece igual a ambos lados del punto inicial
  'act-r': S('<path d="M19 12a7 7 0 1 1-2.1-5"/><path d="M19 3v4h-4"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/>'),
  'act-l': S('<path d="M4 18 19 6"/><path d="M10 6h9v9"/><path d="M3 21h6"/>'),
  // un perfil y su eje, con la flecha del giro
  revolve: S('<path d="M12 2v20" stroke-dasharray="3 2" opacity=".6"/><path d="M14.5 7h5v10h-5z"/><path d="M9.5 8.2C6 8.8 3.5 10.2 3.5 12c0 2 3 3.6 7 3.9"/><path d="M8 13.3l2.7 2.6L8 18.4"/>'),
  fillet3d: S('<path d="M3 9l9-4.5L21 9v8l-9 4.5L3 17z" opacity=".6"/><path d="M12 21.5V13"/><path d="M3 9l6 3M21 9l-6 3"/><path d="M9 12c0 1 1 1.6 3 1.6s3-.6 3-1.6" />'),
  chamfer3d: S('<path d="M3 9l6-3 12 3.5v8l-9 4L3 17.5z" opacity=".6"/><path d="M3 9l7 5.5 11-5M10 14.5l2 7M3 9l6-3"/>'),
  split3d: S('<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M16 5.2L8 9.8v9L16 14.2z" fill="currentColor" fill-opacity=".25"/>'),
  merge3d: S('<path d="M3 8l9-4 9 4-9 4z" fill="currentColor" fill-opacity=".25"/><path d="M3 8v8l9 4 9-4V8M12 12v8"/><path d="M7.5 6l9 4" stroke-dasharray="2 2.5" opacity=".6"/>'),
  trim3d: S('<path d="M3 8l9-4 9 4-9 4z" fill="currentColor" fill-opacity=".25"/><path d="M12 12v8" /><path d="M12 20l9-4V8" stroke-dasharray="2 2.5" opacity=".6"/><path d="M4 14l5 5M9 14l-5 5"/>'),
  solid3d: S('<path d="M12 2.5L3 17l8 4.5L21 16z" fill="currentColor" fill-opacity=".25"/><path d="M12 2.5L11 21.5"/><path d="M3 17l18-1" stroke-dasharray="2 2.5" opacity=".6"/>'),
  surface3d: S('<path d="M3.5 17C8 13.5 10 20.5 15.5 17.5"/><path d="M8.5 6.5C13 3 15.5 9 20.5 5.5"/><path d="M3.5 17l5-10.5M15.5 17.5l5-12"/><path d="M7.300 15.700l5-10.300M11.5 17.700l5-10.700" opacity=".5"/>'),
  extrude: S('<path d="M4 15l8-3.5 8 3.5-8 3.5z"/><path d="M4 15v3l8 3.5 8-3.5v-3"/><path d="M12 11.5V2.5M8.5 6L12 2.5 15.5 6"/>'),
  win3d: S('<rect x="2.5" y="3.5" width="19" height="17" rx="1.5"/><path d="M12 7l4.5 2.5v5L12 17l-4.5-2.5v-5z"/><path d="M7.5 9.5L12 12l4.5-2.5M12 12v5"/>'),
  table: S('<rect x="3" y="4" width="18" height="16" rx="1.5"/><path d="M3 10h18M9 4v16M15 4v16"/>'),
  graph: S('<path d="M3 3v18h18"/><path d="m7 15 4-5 3 3 5-7"/>'),
  play: S('<path d="M7 4v16l13-8z"/>'),
  mline: S('<path d="M3 19 21 5"/><circle cx="12" cy="12" r="2.6" fill="currentColor"/><path d="M3 15v8M21 1v8" opacity=".45"/>'),
  // vector: linea con cabeza de flecha
  vector: S('<path d="M4 20 19 5"/><path d="M9 5h10v10"/>'),
  'con-tan': S('<circle cx="12" cy="14" r="6"/><path d="M3 8h18"/>'),
  'con-onc': S('<path d="M3 19 21 5"/><circle cx="12" cy="12" r="2.8" fill="var(--btn, #fff)"/><circle cx="12" cy="12" r="1" fill="currentColor"/>'),
  'dim-dist': S('<path d="M3 12h18M3 8v8M21 8v8M3 12l4-2.5M3 12l4 2.5M21 12l-4-2.5M21 12l-4 2.5"/>'),
  'dim-ang': S('<path d="M4 20 20 20M4 20 17 7"/><path d="M12 20a8 8 0 0 0-2.4-5.7"/>'),
  'dim-rad': S('<circle cx="12" cy="12" r="9"/><path d="M12 12l6.4-6.4"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/>'),
  'hatch': S('<path d="M4 4h16v16H4z"/><path d="M4 12 12 4M4 20 20 4M12 20l8-8" opacity=".8"/>'),
  'linetype': S('<path d="M2 12h5M10 12h4M17 12h1M21 12h1"/>'),
  'palette': S('<circle cx="8" cy="9" r="2" fill="currentColor"/><circle cx="14" cy="7" r="2" fill="currentColor"/><circle cx="17.5" cy="12" r="2" fill="currentColor"/><path d="M12 21a9 9 0 1 1 9-9c0 3-3 3-5 3-2 0-2.5 3-1.5 4.5.5.8.2 1.5-2.5 1.5z"/>'),
  svg: S('<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/><path d="M9 16l2-4 2 4"/>'),
  pdf: S('<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/><path d="M8 18v-5h1.5a1.5 1.5 0 0 1 0 3H8M13 13v5h1a2.5 2.5 0 0 0 0-5z" stroke-width="1.5"/>'),
  dxf: S('<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/><path d="M8 13l8 6M8 19l8-6" opacity=".6"/>'),
  onelab: S('<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/><path d="M7.5 18.5h9L12 11.5zM12 11.5v7M9.75 15h4.5" opacity=".6"/>'),
  labels: S('<path d="M4 7h16M4 12h10M4 17h16"/>'),
};

const generic = { 'copy-uni': copyUni, 'copy-tex': copyTex, 'copy-acad': copyAcad, 'ctr-group': ctrGroup, 'ctr-dissolve': ctrDissolve, 'ctr-make': ctrMake, ungroup, gear: cog, undo, redo, trash, fit, grid, magnet, eye, 'eye-off': eyeOff, layers, props: settings2, hand, save, 'folder-open': folderOpen, 'file-plus': filePlus, image, download, lock, equal, select: pointer, circle, ruler, pencil, 'pencil-ruler': pencilRuler, menu, unlock, 'list-tree': listTree, help, copy, paste, 'gh-save': cloudUp, 'gh-open': cloudDown, library, database, png: fileImage, laser: scissors, export: fileOutput, 'image-plus': imagePlus };

function clean(raw) {
  // quita comentarios de licencia y atributos de tamano; el CSS fija el tamano
  // solo en la etiqueta <svg> raiz: los <rect> internos si necesitan su width/height
  return raw
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<svg[^>]*>/, (tag) => tag.replace(/\s(width|height|class)="[^"]*"/g, ''))
    .trim();
}

export const ICONS = { ...Object.fromEntries(Object.entries(generic).map(([k, v]) => [k, clean(v)])), ...custom };

export function iconSvg(name) {
  return ICONS[name] || '';
}
