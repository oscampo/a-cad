var e=`{
  "app": "a-cad",
  "version": "3.1.0",
  "doc": {
    "calc": 2,
    "subs": 1,
    "decimal": ".",
    "n": 60,
    "pts": {
      "p1": {
        "x": 20,
        "y": -20,
        "fixed": true,
        "auto": false
      },
      "p3": {
        "x": 20,
        "y": -31.332,
        "fixed": true,
        "auto": false
      },
      "p5": {
        "x": 42,
        "y": -53.65199999999999,
        "fixed": true,
        "auto": false
      },
      "p6": {
        "x": 50,
        "y": -53.65199999999999,
        "fixed": true,
        "auto": false
      },
      "p7": {
        "x": 50,
        "y": -162.652,
        "fixed": true,
        "auto": false
      },
      "p8": {
        "x": 42,
        "y": -162.652,
        "fixed": true,
        "auto": false
      },
      "p14": {
        "x": 50,
        "y": -152.652,
        "fixed": true,
        "auto": false,
        "name": "C"
      },
      "p15": {
        "x": 50,
        "y": -62.65199999999999,
        "fixed": false,
        "auto": false,
        "name": "A"
      },
      "p16": {
        "x": 170,
        "y": -152.652,
        "fixed": false,
        "auto": false,
        "name": "B"
      },
      "p17": {
        "x": 170,
        "y": -174.652,
        "fixed": false,
        "auto": false
      },
      "p36": {
        "x": 170,
        "y": -163.652,
        "fixed": false,
        "auto": true,
        "txOnly": true
      },
      "p40": {
        "x": 54,
        "y": -61.65199999999999,
        "fixed": true,
        "auto": false
      },
      "p42": {
        "x": 54,
        "y": -150.652,
        "fixed": true,
        "auto": false
      },
      "p44": {
        "x": 174,
        "y": -152.652,
        "fixed": true,
        "auto": false
      },
      "p46": {
        "x": 112,
        "y": -99.65199999999999,
        "fixed": true,
        "auto": false
      },
      "p48": {
        "x": 110,
        "y": -149.652,
        "fixed": true,
        "auto": false
      },
      "p50": {
        "x": 20,
        "y": -179.652,
        "fixed": true,
        "auto": false
      },
      "p52": {
        "x": 20,
        "y": -188.146,
        "fixed": true,
        "auto": false
      },
      "p54": {
        "x": 20,
        "y": -200.02599999999998,
        "fixed": true,
        "auto": false
      },
      "p56": {
        "x": 20,
        "y": -268,
        "fixed": false,
        "auto": true
      }
    },
    "lines": {
      "l9": {
        "a": "p5",
        "b": "p6",
        "color": "#6b7280",
        "w": 1,
        "ltype": "continua",
        "ls": 1
      },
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
        "b": "p5",
        "color": "#6b7280",
        "w": 1,
        "ltype": "continua",
        "ls": 1
      },
      "l18": {
        "a": "p14",
        "b": "p16",
        "color": "auto",
        "w": 3.5,
        "ltype": "continua",
        "ls": 1,
        "name": "CB",
        "grp": "g35"
      },
      "l19": {
        "a": "p16",
        "b": "p15",
        "color": "auto",
        "w": 3.5,
        "ltype": "continua",
        "ls": 1,
        "name": "BA",
        "grp": "g35"
      },
      "l20": {
        "a": "p16",
        "b": "p17",
        "color": "#ea580c",
        "w": 2,
        "ltype": "continua",
        "ls": 1,
        "vec": {
          "rev": false,
          "m": "p36",
          "t": "t39",
          "d": "k38"
        }
      }
    },
    "circles": {
      "c26": {
        "c": "p15",
        "r": 1.8,
        "color": "auto",
        "w": 2,
        "ltype": "continua",
        "ls": 1
      },
      "c29": {
        "c": "p16",
        "r": 1.8,
        "color": "auto",
        "w": 2,
        "ltype": "continua",
        "ls": 1
      },
      "c32": {
        "c": "p14",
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
      "t2": {
        "pt": "p1",
        "text": "# Grúa de pared · mapas y diagramas 1D",
        "h": 4.6,
        "ang": 0,
        "anchor": "tl",
        "color": "auto",
        "readable": true
      },
      "t4": {
        "pt": "p3",
        "text": "El tirante BA y el puntal CB sostienen la carga en B. Cambia la magnitud de la flecha en sus propiedades y observa los tres gráficos. El primer mapa muestra tracción en rojo y compresión en azul. El dibujo está a escala 1:10.",
        "h": 3.7,
        "ang": 0,
        "anchor": "tl",
        "color": "auto",
        "readable": true
      },
      "t39": {
        "pt": "p36",
        "text": "$F=$",
        "h": 3.7,
        "ang": 0,
        "anchor": "tc",
        "color": "#ea580c",
        "readable": true,
        "vecOf": "l20",
        "ref": "l20"
      },
      "t41": {
        "pt": "p40",
        "text": "$A$",
        "h": 3.7,
        "ang": 0,
        "anchor": "bl",
        "color": "auto",
        "readable": true
      },
      "t43": {
        "pt": "p42",
        "text": "$C$",
        "h": 3.7,
        "ang": 0,
        "anchor": "bl",
        "color": "auto",
        "readable": true
      },
      "t45": {
        "pt": "p44",
        "text": "$B$",
        "h": 3.7,
        "ang": 0,
        "anchor": "ml",
        "color": "auto",
        "readable": true
      },
      "t47": {
        "pt": "p46",
        "text": "tirante BA",
        "h": 3.7,
        "ang": 0,
        "anchor": "bl",
        "color": "#6b7280",
        "readable": true
      },
      "t49": {
        "pt": "p48",
        "text": "puntal CB",
        "h": 3.7,
        "ang": 0,
        "anchor": "bc",
        "color": "#6b7280",
        "readable": true
      },
      "t51": {
        "pt": "p50",
        "text": "## Datos",
        "h": 3.7,
        "ang": 0,
        "anchor": "tl",
        "color": "auto",
        "readable": true
      },
      "t53": {
        "pt": "p52",
        "text": "Aluminio: $E_{al}:69'GPa$. Área de cada barra: $A_{b}:1'cm^2$. La carga $F$ es la flecha: cambia su magnitud en sus propiedades.",
        "h": 3.7,
        "ang": 0,
        "anchor": "tl",
        "color": "auto",
        "readable": true
      },
      "t55": {
        "pt": "p54",
        "text": "## Ecuación y apoyos\\nIncógnita $u:UnknownFun(Barras; [1'mm; 1'mm])$ y prueba $w:TestFun(u)$\\nEquilibrio: $Ec::int_(Barras) (E_{al}*A_{b}*ε(u)*ε(w)) == F*w(B)$\\nApoyos: $c1::u(A) == 0$ y $c2::u(C) == 0$\\n## Resultados\\nFuerza: $N::E_{al}*A_{b}*ε(u)$ y esfuerzo: $σ::E_{al}*ε(u)'MPa$\\nFuerza media de cada barra: $N_{BA}::(int_(BA) (N))/(int_(BA) (1))$ y $N_{CB}::(int_(CB) (N))/(int_(CB) (1))$\\nComprobación, dos trabajos que deben ser iguales: $W_{i}::int_(Barras) (N*ε(u))$ y $W_{e}::F*u(B)$\\n$m:FEModel(Steady(Ec); [c1; c2]; [u, N, σ, u(B), N_{BA}, N_{CB}, W_{i}, W_{e}]; 1/10)$",
        "h": 3,
        "ang": 0,
        "anchor": "tl",
        "color": "auto",
        "readable": true
      },
      "t57": {
        "pt": "p56",
        "text": "Solución   $S:femsolve(m)=$      Tirante   $S.N_{BA}=$      Puntal   $S.N_{CB}=$",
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
      "k21": {
        "t": "V",
        "refs": [
          "p14",
          "p15"
        ],
        "n": 1
      },
      "k22": {
        "t": "H",
        "refs": [
          "l18"
        ],
        "n": 1
      },
      "k23": {
        "t": "V",
        "refs": [
          "l20"
        ],
        "n": 2
      },
      "k24": {
        "t": "DIST",
        "refs": [
          "p14",
          "p16"
        ],
        "v": 120,
        "expr": "1.2'm",
        "scale": 0.1,
        "scaleExpr": "1/10",
        "du": "m",
        "off": -98,
        "name": "D1"
      },
      "k25": {
        "t": "DIST",
        "refs": [
          "p14",
          "p15"
        ],
        "v": 90,
        "expr": "0.9'm",
        "scale": 0.1,
        "scaleExpr": "1/10",
        "du": "m",
        "off": -24,
        "name": "D2"
      },
      "k27": {
        "t": "RAD",
        "refs": [
          "c26"
        ],
        "v": 1.8,
        "hidden": true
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
      "k37": {
        "t": "MID",
        "refs": [
          "p16",
          "p17",
          "p36"
        ],
        "hidden": true
      },
      "k38": {
        "t": "DIST",
        "refs": [
          "p16",
          "p17"
        ],
        "v": 22,
        "hidden": true,
        "vec": "l20",
        "name": "F",
        "expr": "1000'N",
        "du": "N",
        "scale": 0.022,
        "scaleExpr": "22'mm/kN",
        "srep": true
      }
    },
    "hatches": {
      "h13": {
        "ids": [
          "l9",
          "l10",
          "l11",
          "l12"
        ],
        "kind": "solid",
        "color": "#6b7280",
        "alpha": 0.25
      },
      "h28": {
        "ids": [
          "c26"
        ],
        "kind": "solid",
        "color": "#ffffff",
        "alpha": 1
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
      }
    },
    "ltypes": {},
    "cn": {
      "V": 2,
      "H": 1
    },
    "layers": {},
    "curLayer": null,
    "dimText": true,
    "dimH": 3.7,
    "angles": "rad",
    "page": {
      "w": 215.9,
      "h": 683,
      "m": 20,
      "x0": 0,
      "y0": 0
    },
    "cnd": {
      "D": 3
    },
    "grps": {
      "g35": {
        "name": "Barras"
      }
    },
    "graphs": {
      "g58": {
        "x": 20,
        "y": -407,
        "w": 175,
        "h": 120,
        "title": "Fuerza axial",
        "series": [
          "Map(S.N) \\"coolwarm 9px\\""
        ],
        "n": 100
      },
      "g59": {
        "x": 20,
        "y": -532,
        "w": 175,
        "h": 120,
        "title": "Desplazamiento · deformada ×100",
        "series": [
          "Map(norm(S.u); 100*S.u) \\"jet\\"",
          "Arrows(S.u) \\"k\\""
        ],
        "n": 58
      },
      "g60": {
        "x": 20,
        "y": -657,
        "w": 175,
        "h": 120,
        "title": "Diagrama de fuerza axial",
        "series": [
          "Diagram(S.N; 160) \\"r\\""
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
}`;export{e as default};