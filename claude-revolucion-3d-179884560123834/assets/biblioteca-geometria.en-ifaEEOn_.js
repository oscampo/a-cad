var e=`{
 "app": "a-cad",
 "version": "2.9.4",
 "doc": {
  "calc": 2,
  "n": 10,
  "pts": {
   "p1": {
    "x": 0,
    "y": 100,
    "fixed": false,
    "auto": false
   },
   "p3": {
    "x": 0,
    "y": 90,
    "fixed": false,
    "auto": false
   },
   "p5": {
    "x": 0,
    "y": 76,
    "fixed": false,
    "auto": false
   },
   "p7": {
    "x": 0,
    "y": 55,
    "fixed": false,
    "auto": false
   },
   "p9": {
    "x": 0,
    "y": 50.5,
    "fixed": false,
    "auto": false
   }
  },
  "lines": {},
  "circles": {},
  "arcs": {},
  "ellipses": {},
  "texts": {
   "t2": {
    "pt": "p1",
    "text": "$AreaCirculo(Dext):pi*Dext^2/4$",
    "h": 3.2,
    "ang": 0,
    "anchor": "tl",
    "color": "auto",
    "readable": true
   },
   "t4": {
    "pt": "p3",
    "text": "$AreaAnillo(Dext; Dint):AreaCirculo(Dext)-AreaCirculo(Dint)$",
    "h": 3.2,
    "ang": 0,
    "anchor": "tl",
    "color": "auto",
    "readable": true
   },
   "t6": {
    "pt": "p5",
    "text": "$ejemplo:AreaAnillo(50; 30)=$",
    "h": 3.2,
    "ang": 0,
    "anchor": "tl",
    "color": "auto",
    "readable": true
   },
   "t8": {
    "pt": "p7",
    "text": "This drawing is a library: Settings → Library has \\"Is a library\\" checked (alias GEO).",
    "h": 3,
    "ang": 0,
    "anchor": "tl",
    "color": "auto",
    "readable": true
   },
   "t10": {
    "pt": "p9",
    "text": "Its functions AreaCirculo and AreaAnillo are public; \\"ejemplo\\" is only a test and does not travel.",
    "h": 3,
    "ang": 0,
    "anchor": "tl",
    "color": "auto",
    "readable": true
   }
  },
  "splines": {},
  "traces": {},
  "cons": {},
  "hatches": {},
  "ltypes": {},
  "cn": {},
  "layers": {},
  "curLayer": null,
  "decimal": ".",
  "lib": {
   "on": true,
   "name": "Basic geometry",
   "alias": "GEO",
   "author": "A-CAD",
   "desc": "Areas of circles and rings",
   "version": 1,
   "exports": [
    "AreaCirculo",
    "AreaAnillo"
   ]
  },
  "cnd": {}
 },
 "view": {
  "texts": true
 }
}
`;export{e as default};