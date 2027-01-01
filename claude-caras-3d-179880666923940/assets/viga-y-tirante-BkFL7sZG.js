var e=`{
 "app": "a-cad",
 "version": "3.1.0",
 "doc": {
  "calc": 2,
  "subs": 1,
  "decimal": ".",
  "n": 63,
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
    "x": 42,
    "y": -145,
    "fixed": true,
    "auto": false
   },
   "p7": {
    "x": 50,
    "y": -145,
    "fixed": true,
    "auto": false
   },
   "p8": {
    "x": 50,
    "y": -65,
    "fixed": true,
    "auto": false
   },
   "p9": {
    "x": 42,
    "y": -65,
    "fixed": true,
    "auto": false
   },
   "p15": {
    "x": 50,
    "y": -135,
    "fixed": true,
    "auto": false,
    "name": "C"
   },
   "p16": {
    "x": 50,
    "y": -75,
    "fixed": false,
    "auto": false,
    "name": "A"
   },
   "p17": {
    "x": 130,
    "y": -135,
    "fixed": false,
    "auto": false,
    "name": "B"
   },
   "p18": {
    "x": 170,
    "y": -135,
    "fixed": false,
    "auto": false,
    "name": "D"
   },
   "p38": {
    "x": 170,
    "y": -157,
    "fixed": false,
    "auto": false
   },
   "p40": {
    "x": 170,
    "y": -146,
    "fixed": false,
    "auto": true,
    "txOnly": true
   },
   "p45": {
    "x": 54,
    "y": -74,
    "fixed": true,
    "auto": false
   },
   "p47": {
    "x": 54,
    "y": -132,
    "fixed": true,
    "auto": false
   },
   "p49": {
    "x": 132,
    "y": -131,
    "fixed": true,
    "auto": false
   },
   "p51": {
    "x": 172,
    "y": -132,
    "fixed": true,
    "auto": false
   },
   "p53": {
    "x": 20,
    "y": -178,
    "fixed": true,
    "auto": false
   },
   "p55": {
    "x": 20,
    "y": -187,
    "fixed": true,
    "auto": false
   },
   "p57": {
    "x": 20,
    "y": -205,
    "fixed": true,
    "auto": false
   },
   "p59": {
    "x": 20,
    "y": -310,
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
   "l19": {
    "a": "p15",
    "b": "p17",
    "color": "auto",
    "w": 3.5,
    "ltype": "continua",
    "ls": 1,
    "name": "CB",
    "grp": "g22"
   },
   "l20": {
    "a": "p17",
    "b": "p18",
    "color": "auto",
    "w": 3.5,
    "ltype": "continua",
    "ls": 1,
    "name": "BD",
    "grp": "g22"
   },
   "l21": {
    "a": "p16",
    "b": "p17",
    "color": "auto",
    "w": 1.8,
    "ltype": "continua",
    "ls": 1,
    "name": "Tirante"
   },
   "l39": {
    "a": "p18",
    "b": "p38",
    "color": "#ea580c",
    "w": 2,
    "ltype": "continua",
    "ls": 1,
    "vec": {
     "rev": false,
     "m": "p40",
     "t": "t41",
     "d": "k44"
    }
   }
  },
  "circles": {
   "c29": {
    "c": "p16",
    "r": 1.8,
    "color": "auto",
    "w": 2,
    "ltype": "continua",
    "ls": 1
   },
   "c32": {
    "c": "p15",
    "r": 1.8,
    "color": "auto",
    "w": 2,
    "ltype": "continua",
    "ls": 1
   },
   "c35": {
    "c": "p17",
    "r": 1.8,
    "color": "auto",
    "w": 2,
    "ltype": "continua",
    "ls": 1
   }
  },
  "arcs": {},
  "ellipses": {},
  "texts": {
   "t3": {
    "pt": "p2",
    "text": "# Estructura mixta: viga y tirante",
    "h": 4.6,
    "ang": 0,
    "anchor": "tl",
    "color": "auto",
    "readable": true
   },
   "t5": {
    "pt": "p4",
    "text": "La viga CD se dobla y el tirante AB solo se estira, y los dos van en la misma ecuación. ¿Qué cambia si la viga está empotrada en C en vez de girar en un pasador? El dibujo está a escala 1:25.",
    "h": 3.7,
    "ang": 0,
    "anchor": "tl",
    "color": "auto",
    "readable": true
   },
   "t41": {
    "pt": "p40",
    "text": "$F=$",
    "h": 3.7,
    "ang": 0,
    "anchor": "tl",
    "color": "#ea580c",
    "readable": true,
    "vecOf": "l39",
    "ref": "l39"
   },
   "t46": {
    "pt": "p45",
    "text": "$A$",
    "h": 3.7,
    "ang": 0,
    "anchor": "bl",
    "color": "auto",
    "readable": true
   },
   "t48": {
    "pt": "p47",
    "text": "$C$",
    "h": 3.7,
    "ang": 0,
    "anchor": "bl",
    "color": "auto",
    "readable": true
   },
   "t50": {
    "pt": "p49",
    "text": "$B$",
    "h": 3.7,
    "ang": 0,
    "anchor": "bl",
    "color": "auto",
    "readable": true
   },
   "t52": {
    "pt": "p51",
    "text": "$D$",
    "h": 3.7,
    "ang": 0,
    "anchor": "bl",
    "color": "auto",
    "readable": true
   },
   "t54": {
    "pt": "p53",
    "text": "## Datos",
    "h": 3.7,
    "ang": 0,
    "anchor": "tl",
    "color": "auto",
    "readable": true
   },
   "t56": {
    "pt": "p55",
    "text": "Acero: $E_{a}:200'GPa$ y $G_{a}:77'GPa$. Viga: área $A_{b}:28.5'cm^2$, área de cortante $A_{v}:14'cm^2$ e inercia $I_{z}:1940'cm^4$. Tirante: área $A_{t}:3'cm^2$.",
    "h": 3.7,
    "ang": 0,
    "anchor": "tl",
    "color": "auto",
    "readable": true
   },
   "t58": {
    "pt": "p57",
    "text": "## Ecuación y apoyos\\nDesplazamiento en todas las líneas: $u:UnknownFun([Viga; Tirante]; [1'mm; 1'mm])$ y prueba $w:TestFun(u)$\\nGiro solo en la viga: $θ:UnknownFun(Viga; 1)$ y prueba $ψ:TestFun(θ)$. Por eso la unión en B es un pasador para el tirante.\\nÁrea de cada pieza: $A_{p}:RegionFun([Viga; Tirante]; [A_{b}; A_{t}])$. Fuerza axial: $N::E_{a}*A_{p}*ε(u)'kN$\\nDoblarse: $a_{M}::E_{a}*I_{z}*κ(θ)*κ(ψ)$. Cortante: $a_{V}::G_{a}*A_{v}*γ(u; θ)*γ(w; ψ)$\\nEquilibrio: $Ec::int_([Viga; Tirante]) (N*ε(w))+int_(Viga) (a_{M}+a_{V}) == F*w(D)$\\nPasadores: $c1::u(A) == 0$ y $c2::u(C) == 0$. Empotramiento: $c3::θ(C) == 0$\\nMomento: $M::E_{a}*I_{z}*κ(θ)'(kN*m)$. Tensión media del tirante: $T::(int_(Tirante) (N))/(int_(Tirante) (1))$\\nGiro libre en C: $m_{1}:FEModel(Steady(Ec); [c1; c2]; [u; N; M; T; M(B); M(C); u(D)]; 1/25)$\\nEmpotrada en C: $m_{2}:FEModel(Steady(Ec); [c1; c2; c3]; [u; N; M; T; M(B); M(C); u(D)]; 1/25)$\\nCuatro elementos en cada tramo de la viga: $Ma:Mesh(Viga; Divisions(4))$. El tirante necesita solo uno.",
    "h": 3,
    "ang": 0,
    "anchor": "tl",
    "color": "auto",
    "readable": true
   },
   "t60": {
    "pt": "p59",
    "text": "## Resultados\\nCon pasador en C: $S1:femsolve(m_{1}; Ma)=$      Empotrada: $S2:femsolve(m_{2}; Ma)=$\\nTensión del tirante: $S1.T=$ y $S2.T=$. A mano, con el pasador: $T_{e}:(F*(3'm))/((2'm)*0.6)=$\\nMomento en B: $S1.M(B)=$ y $S2.M(B)=$. A mano: $M_{e}:-F*(1'm)=$\\nMomento en C: $S1.M(C)=$ (cero, salvo el redondeo) y $S2.M(C)=$\\nDesplazamiento de D: $S1.u(D)=$ y $S2.u(D)=$",
    "h": 4,
    "ang": 0,
    "anchor": "tl",
    "color": "auto",
    "readable": true
   }
  },
  "splines": {},
  "traces": {},
  "cons": {
   "k23": {
    "t": "V",
    "refs": [
     "p15",
     "p16"
    ],
    "n": 1
   },
   "k24": {
    "t": "H",
    "refs": [
     "l19"
    ],
    "n": 1
   },
   "k25": {
    "t": "H",
    "refs": [
     "l20"
    ],
    "n": 2
   },
   "k26": {
    "t": "DIST",
    "refs": [
     "p15",
     "p16"
    ],
    "v": 60,
    "expr": "1.5'm",
    "scale": 0.04,
    "scaleExpr": "1/25",
    "du": "m",
    "off": 24,
    "name": "D1"
   },
   "k27": {
    "t": "DIST",
    "refs": [
     "p15",
     "p17"
    ],
    "v": 80,
    "expr": "2'm",
    "scale": 0.04,
    "scaleExpr": "1/25",
    "du": "m",
    "off": -20,
    "name": "D2"
   },
   "k28": {
    "t": "DIST",
    "refs": [
     "p17",
     "p18"
    ],
    "v": 40,
    "expr": "1'm",
    "scale": 0.04,
    "scaleExpr": "1/25",
    "du": "m",
    "off": -32,
    "name": "D3"
   },
   "k30": {
    "t": "RAD",
    "refs": [
     "c29"
    ],
    "v": 1.8,
    "hidden": true
   },
   "k33": {
    "t": "RAD",
    "refs": [
     "c32"
    ],
    "v": 1.8,
    "hidden": true
   },
   "k36": {
    "t": "RAD",
    "refs": [
     "c35"
    ],
    "v": 1.8,
    "hidden": true
   },
   "k42": {
    "t": "V",
    "refs": [
     "l39"
    ],
    "n": 2
   },
   "k43": {
    "t": "MID",
    "refs": [
     "p18",
     "p38",
     "p40"
    ],
    "hidden": true
   },
   "k44": {
    "t": "DIST",
    "refs": [
     "p18",
     "p38"
    ],
    "v": 22,
    "hidden": true,
    "vec": "l39",
    "name": "F",
    "expr": "10'kN",
    "du": "kN",
    "scale": 0.0022,
    "scaleExpr": "2.2'mm/kN",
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
   },
   "h31": {
    "ids": [
     "c29"
    ],
    "kind": "solid",
    "color": "#ffffff",
    "alpha": 1
   },
   "h34": {
    "ids": [
     "c32"
    ],
    "kind": "solid",
    "color": "#ffffff",
    "alpha": 1
   },
   "h37": {
    "ids": [
     "c35"
    ],
    "kind": "solid",
    "color": "#ffffff",
    "alpha": 1
   }
  },
  "ltypes": {},
  "cn": {
   "V": 2,
   "H": 2
  },
  "layers": {},
  "curLayer": null,
  "dimText": true,
  "dimH": 3.7,
  "angles": "rad",
  "page": {
   "w": 215.9,
   "h": 744,
   "m": 20,
   "x0": 0,
   "y0": 0
  },
  "grps": {
   "g22": {
    "name": "Viga"
   }
  },
  "graphs": {
   "g61": {
    "x": 20,
    "y": -490,
    "w": 175,
    "h": 105,
    "title": "Fuerza axial [kN] · pasador en C",
    "series": [
     "Map(S1.N) \\"coolwarm 9px\\""
    ],
    "n": 100
   },
   "g62": {
    "x": 20,
    "y": -607,
    "w": 175,
    "h": 105,
    "title": "Momento [kN·m] · pasador en C",
    "series": [
     "Diagram(S1.M) \\"r\\""
    ],
    "n": 100
   },
   "g63": {
    "x": 20,
    "y": -724,
    "w": 175,
    "h": 105,
    "title": "Momento [kN·m] · empotrada en C",
    "series": [
     "Diagram(S2.M) \\"b\\""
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