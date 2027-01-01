var e=`{
 "app": "a-cad",
 "version": "3.1.0",
 "doc": {
  "calc": 2,
  "subs": 1,
  "decimal": ".",
  "n": 40,
  "pts": {
   "p2": {
    "x": 20,
    "y": -20,
    "fixed": true,
    "auto": false
   },
   "p4": {
    "x": 20,
    "y": -31,
    "fixed": true,
    "auto": false
   },
   "p6": {
    "x": 47,
    "y": -92,
    "fixed": true,
    "auto": false
   },
   "p7": {
    "x": 55,
    "y": -92,
    "fixed": true,
    "auto": false
   },
   "p8": {
    "x": 55,
    "y": -68,
    "fixed": true,
    "auto": false
   },
   "p9": {
    "x": 47,
    "y": -68,
    "fixed": true,
    "auto": false
   },
   "p15": {
    "x": 55,
    "y": -80,
    "fixed": true,
    "auto": false,
    "name": "A"
   },
   "p16": {
    "x": 155,
    "y": -80,
    "fixed": false,
    "auto": false,
    "name": "B"
   },
   "p20": {
    "x": 155,
    "y": -102,
    "fixed": false,
    "auto": false
   },
   "p22": {
    "x": 155,
    "y": -91,
    "fixed": false,
    "auto": true,
    "txOnly": true
   },
   "p27": {
    "x": 58,
    "y": -77,
    "fixed": true,
    "auto": false
   },
   "p29": {
    "x": 157,
    "y": -77,
    "fixed": true,
    "auto": false
   },
   "p31": {
    "x": 20,
    "y": -118,
    "fixed": true,
    "auto": false
   },
   "p33": {
    "x": 20,
    "y": -127,
    "fixed": true,
    "auto": false
   },
   "p35": {
    "x": 20,
    "y": -145,
    "fixed": true,
    "auto": false
   },
   "p37": {
    "x": 20,
    "y": -232,
    "fixed": true,
    "auto": false
   }
  },
  "lines": {
   "l10": {
    "a": "p6",
    "b": "p7",
    "color": "#6b7280",
    "w": 1,
    "ltype": "continua",
    "ls": 1
   },
   "l11": {
    "a": "p7",
    "b": "p8",
    "color": "#6b7280",
    "w": 1,
    "ltype": "continua",
    "ls": 1
   },
   "l12": {
    "a": "p8",
    "b": "p9",
    "color": "#6b7280",
    "w": 1,
    "ltype": "continua",
    "ls": 1
   },
   "l13": {
    "a": "p9",
    "b": "p6",
    "color": "#6b7280",
    "w": 1,
    "ltype": "continua",
    "ls": 1
   },
   "l17": {
    "a": "p15",
    "b": "p16",
    "color": "auto",
    "w": 3.5,
    "ltype": "continua",
    "ls": 1,
    "name": "Viga"
   },
   "l21": {
    "a": "p16",
    "b": "p20",
    "color": "#ea580c",
    "w": 2,
    "ltype": "continua",
    "ls": 1,
    "vec": {
     "rev": false,
     "m": "p22",
     "t": "t23",
     "d": "k26"
    }
   }
  },
  "circles": {},
  "arcs": {},
  "ellipses": {},
  "texts": {
   "t3": {
    "pt": "p2",
    "text": "# Convergencia: ¿cuántos elementos bastan?",
    "h": 4.6,
    "ang": 0,
    "anchor": "tl",
    "color": "auto",
    "readable": true
   },
   "t5": {
    "pt": "p4",
    "text": "El mismo voladizo se resuelve con 1, 2, 4, 8 y 16 elementos, y cada flecha se compara con la solución exacta. El dibujo está a escala 1:10.",
    "h": 3.7,
    "ang": 0,
    "anchor": "tl",
    "color": "auto",
    "readable": true
   },
   "t23": {
    "pt": "p22",
    "text": "$F=$",
    "h": 3.7,
    "ang": 0,
    "anchor": "tl",
    "color": "#ea580c",
    "readable": true,
    "vecOf": "l21",
    "ref": "l21"
   },
   "t28": {
    "pt": "p27",
    "text": "$A$",
    "h": 3.7,
    "ang": 0,
    "anchor": "bl",
    "color": "auto",
    "readable": true
   },
   "t30": {
    "pt": "p29",
    "text": "$B$",
    "h": 3.7,
    "ang": 0,
    "anchor": "bl",
    "color": "auto",
    "readable": true
   },
   "t32": {
    "pt": "p31",
    "text": "## Datos",
    "h": 3.7,
    "ang": 0,
    "anchor": "tl",
    "color": "auto",
    "readable": true
   },
   "t34": {
    "pt": "p33",
    "text": "Acero: $E_{a}:200'GPa$ y $G_{a}:77'GPa$. Sección rectangular: base $b_{o}:40'mm$, altura $h_{o}:60'mm$, área $A_{b}:b_{o}*h_{o}$ e inercia $I_{z}:b_{o}*h_{o}^3/12$.",
    "h": 3.7,
    "ang": 0,
    "anchor": "tl",
    "color": "auto",
    "readable": true
   },
   "t36": {
    "pt": "p35",
    "text": "## Ecuación y apoyos\\nDesplazamiento de lado $v:UnknownFun(Viga; 1'mm)$ y prueba $w:TestFun(v)$. Giro $θ:UnknownFun(Viga; 1)$ y prueba $ψ:TestFun(θ)$\\nEquilibrio: $Ec::int_(Viga) (E_{a}*I_{z}*κ(θ)*κ(ψ)+5/6*G_{a}*A_{b}*γ(v; θ)*γ(w; ψ)) == -norm(F)*w(B)$\\nEmpotramiento: $c1::v(A) == 0$ y $c2::θ(A) == 0$. Momento: $M::E_{a}*I_{z}*κ(θ)'(kN*m)$\\n$m:FEModel(Steady(Ec); [c1; c2]; [v; M; v(B); M(A)]; 1/10)$\\n## Una malla por cálculo\\n$M1:Mesh(Viga; Divisions(1))$      $S1:femsolve(m; M1)=$\\n$M2:Mesh(Viga; Divisions(2))$      $S2:femsolve(m; M2)=$\\n$M4:Mesh(Viga; Divisions(4))$      $S4:femsolve(m; M4)=$\\n$M8:Mesh(Viga; Divisions(8))$      $S8:femsolve(m; M8)=$\\n$M16:Mesh(Viga; Divisions(16))$      $S16:femsolve(m; M16)=$",
    "h": 3,
    "ang": 0,
    "anchor": "tl",
    "color": "auto",
    "readable": true
   },
   "t38": {
    "pt": "p37",
    "text": "## Comparación\\nFlecha exacta, con flexión y cortante: $v_{e}:(-F*L^3/(3*E_{a}*I_{z})-F*L/(5/6*G_{a}*A_{b}))'mm=$\\nElementos: $n_{e}:[1; 2; 4; 8; 16]$. Flecha: $v_{n}:[S1.v(B); S2.v(B); S4.v(B); S8.v(B); S16.v(B)]'mm$\\n$e_{r}:100*abs(v_{n}/v_{e}-1)$. Error en % con cada malla: $e_{r}^T=$\\nAl pasar de 8 a 16 elementos el error se divide entre $e_{r}_(4)/e_{r}_(5)=$\\nEl error baja unas cuatro veces cada vez que se duplica la malla. Si en tu modelo no baja así, la malla aún es gruesa.\\nMomento en el empotramiento con 1 elemento: $S1.M(A)=$, y con 16: $S16.M(A)=$. Es $-F*L$ con cualquier malla, así que un momento correcto no prueba que la flecha también lo sea.",
    "h": 3.7,
    "ang": 0,
    "anchor": "tl",
    "color": "auto",
    "readable": true
   }
  },
  "splines": {},
  "traces": {},
  "cons": {
   "k18": {
    "t": "H",
    "refs": [
     "l17"
    ],
    "n": 1
   },
   "k19": {
    "t": "DIST",
    "refs": [
     "p15",
     "p16"
    ],
    "v": 100,
    "expr": "1'm",
    "scale": 0.1,
    "scaleExpr": "1/10",
    "du": "m",
    "off": -20,
    "name": "L"
   },
   "k24": {
    "t": "V",
    "refs": [
     "l21"
    ],
    "n": 1
   },
   "k25": {
    "t": "MID",
    "refs": [
     "p16",
     "p20",
     "p22"
    ],
    "hidden": true
   },
   "k26": {
    "t": "DIST",
    "refs": [
     "p16",
     "p20"
    ],
    "v": 22,
    "hidden": true,
    "vec": "l21",
    "name": "F",
    "expr": "1'kN",
    "du": "kN",
    "scale": 0.022,
    "scaleExpr": "22'mm/kN",
    "srep": true
   }
  },
  "hatches": {
   "h14": {
    "ids": [
     "l10",
     "l11",
     "l12",
     "l13"
    ],
    "kind": "solid",
    "color": "#6b7280",
    "alpha": 0.25
   }
  },
  "ltypes": {},
  "cn": {
   "H": 1,
   "V": 1
  },
  "layers": {},
  "curLayer": null,
  "dimText": true,
  "dimH": 3.7,
  "angles": "rad",
  "page": {
   "w": 215.9,
   "h": 500,
   "m": 20,
   "x0": 0,
   "y0": 0
  },
  "grps": {},
  "graphs": {
   "g39": {
    "x": 20,
    "y": -390,
    "w": 175,
    "h": 80,
    "title": "Error de la flecha",
    "series": [
     "e_{r} vs n_{e} \\"bo-\\""
    ],
    "n": 100,
    "axes": {
     "x1": {
      "name": "elementos",
      "scale": "log",
      "min": 1,
      "max": 100,
      "major": null,
      "minor": 0
     },
     "y1": {
      "name": "error [%]",
      "scale": "log",
      "min": 0.01,
      "max": 100,
      "major": null,
      "minor": 0
     }
    }
   },
   "g40": {
    "x": 20,
    "y": -475,
    "w": 175,
    "h": 75,
    "title": "Deformada ×20 · 16 elementos",
    "series": [
     "Map(abs(S16.v); 20*[0; S16.v]) \\"jet\\""
    ],
    "n": 100
   }
  }
 },
 "view": {
  "texts": true,
  "dims": true,
  "cons": true
 }
}
`;export{e as default};