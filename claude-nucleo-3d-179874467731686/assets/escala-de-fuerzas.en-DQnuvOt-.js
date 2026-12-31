var e=`{
 "app": "a-cad",
 "version": "2.9.4",
 "doc": {
  "calc": 2,
  "n": 16,
  "pts": {
   "p1": {
    "x": 0,
    "y": 40,
    "fixed": false,
    "auto": false
   },
   "p3": {
    "x": 0,
    "y": 10,
    "fixed": true,
    "auto": false
   },
   "p4": {
    "x": 30,
    "y": 10,
    "fixed": false,
    "auto": false
   },
   "p8": {
    "x": 0,
    "y": -5,
    "fixed": true,
    "auto": false
   },
   "p9": {
    "x": 45,
    "y": -5,
    "fixed": false,
    "auto": false
   },
   "p13": {
    "x": 0,
    "y": -25,
    "fixed": false,
    "auto": false
   },
   "p15": {
    "x": 0,
    "y": -29.5,
    "fixed": false,
    "auto": false
   }
  },
  "lines": {
   "l5": {
    "a": "p3",
    "b": "p4",
    "color": "auto",
    "ltype": "continua",
    "w": 2,
    "ls": 1
   },
   "l10": {
    "a": "p8",
    "b": "p9",
    "color": "auto",
    "ltype": "continua",
    "w": 2,
    "ls": 1
   }
  },
  "circles": {},
  "arcs": {},
  "ellipses": {},
  "texts": {
   "t2": {
    "pt": "p1",
    "text": "$eF:1'mm/kN$",
    "h": 3.2,
    "ang": 0,
    "anchor": "tl",
    "color": "auto",
    "readable": true
   },
   "t14": {
    "pt": "p13",
    "text": "eF is 1'mm/kN: each kN is drawn with 1 mm. The dimensions say 30 kN and 45 kN, and the lines measure 30 and 45 mm.",
    "h": 3,
    "ang": 0,
    "anchor": "tl",
    "color": "auto",
    "readable": true
   },
   "t16": {
    "pt": "p15",
    "text": "Change eF to 2'mm/kN and both lines double in length; the dimensions still say the same.",
    "h": 3,
    "ang": 0,
    "anchor": "tl",
    "color": "auto",
    "readable": true
   }
  },
  "splines": {},
  "traces": {},
  "cons": {
   "k6": {
    "t": "H",
    "refs": [
     "l5"
    ],
    "n": 1
   },
   "k7": {
    "t": "DIST",
    "refs": [
     "p3",
     "p4"
    ],
    "v": 30,
    "expr": "30'kN",
    "scaleExpr": "eF",
    "name": "D1",
    "du": "kN",
    "scale": 0.001,
    "srep": true
   },
   "k11": {
    "t": "H",
    "refs": [
     "l10"
    ],
    "n": 2
   },
   "k12": {
    "t": "DIST",
    "refs": [
     "p8",
     "p9"
    ],
    "v": 45,
    "expr": "45'kN",
    "scaleExpr": "eF",
    "name": "D2",
    "du": "kN",
    "scale": 0.001,
    "srep": true
   }
  },
  "hatches": {},
  "ltypes": {},
  "cn": {
   "H": 2
  },
  "layers": {},
  "curLayer": null,
  "cnd": {
   "D": 2
  }
 },
 "view": {
  "texts": true,
  "dims": true,
  "cons": true
 }
}
`;export{e as default};