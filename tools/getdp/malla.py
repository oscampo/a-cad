# Las mallas de casos.mjs, en la carpeta actual
import gmsh as g,math
g.initialize();g.option.setNumber('General.Terminal',0);g.option.setNumber('Mesh.MshFileVersion',2.2)
o=g.model.occ
# 0. rectángulo 1<x<3, 0<y<1
g.option.setNumber('Mesh.MeshSizeMax',.05);o.addRectangle(1,0,0,2,1);o.synchronize()
lado=lambda x:[t for _,t in g.model.getEntitiesInBoundingBox(x-.01,-1,-1,x+.01,2,1,1)]
g.model.addPhysicalGroup(2,[1],1);g.model.addPhysicalGroup(1,lado(1),2);g.model.addPhysicalGroup(1,lado(3),3);g.model.mesh.generate(2);g.write('rect.msh')
# 1. alambre: disco 0<r<1, aire hasta 2, aro 2..3
g.model.add('hilo');d=[o.addDisk(0,0,0,r,r) for r in(1,2,3)];o.fragment([(2,x) for x in d],[]);o.synchronize()
S=sorted(g.model.getEntities(2),key=lambda e:o.getMass(*e));print([round(o.getMass(*e),3) for e in S])
for i,e in enumerate(S):g.model.addPhysicalGroup(2,[e[1]],i+1)
L=[c for _,c in g.model.getEntities(1) if o.getMass(1,c)>18];g.model.addPhysicalGroup(1,L,4)
g.option.setNumber('Mesh.MeshSizeMax',.12);g.model.mesh.generate(2);g.write('hilo.msh')
# 2. dos cuadros pegados 0..1 y 1..2, con lados abajo y arriba iguales
g.model.add('dos');o.addRectangle(0,0,0,1,1);o.addRectangle(1,0,0,1,1);o.fragment([(2,1)],[(2,2)]);o.synchronize()
bb=lambda d,a:[t for _,t in g.model.getEntitiesInBoundingBox(*a,d)]
e=.01
for i,x in enumerate(((0,0,1,1),(1,0,2,1))):g.model.addPhysicalGroup(2,bb(2,(x[0]-e,x[1]-e,-e,x[2]+e,x[3]+e,e)),i+1)
for i,x in enumerate(((0,0,0,1),(2,0,2,1),(0,0,2,0),(0,1,2,1))):g.model.addPhysicalGroup(1,bb(1,(x[0]-e,x[1]-e,-e,x[2]+e,x[3]+e,e)),i+3)
g.model.addPhysicalGroup(0,bb(0,(-e,-e,-e,e,e,e)),7)
ab,ar=bb(1,(-e,-e,-e,2+e,e,e)),bb(1,(-e,1-e,-e,2+e,1+e,e))
g.model.mesh.setPeriodic(1,ar,ab,[1,0,0,0, 0,1,0,1, 0,0,1,0, 0,0,0,1])
g.option.setNumber('Mesh.MeshSizeMax',.1);g.model.mesh.generate(2);g.write('dos.msh')
# 3. guia: caja 1 x 0.5 x 1.5
g.model.add('caja');o.addBox(0,0,0,1,.5,1.5);o.synchronize();g.model.addPhysicalGroup(3,[1],1)
ent=bb(2,(-e,-e,-e,1+e,.5+e,e));sal=bb(2,(-e,-e,1.5-e,1+e,.5+e,1.5+e));g.model.addPhysicalGroup(2,ent,2);g.model.addPhysicalGroup(2,sal,3);g.model.addPhysicalGroup(2,[t for _,t in g.model.getEntities(2) if t not in ent+sal],4)
g.option.setNumber('Mesh.MeshSizeMax',.13);g.model.mesh.generate(3);g.write('caja.msh')
# 4. dos barras
g.model.add('barras');p=[o.addPoint(*x,0) for x in((0,0),(0,1),(1,0))];l=[o.addLine(p[0],p[2]),o.addLine(p[1],p[2])];o.synchronize()
for i in l:g.model.mesh.setTransfiniteCurve(i,2)
g.model.addPhysicalGroup(1,l,1)
for i,q in enumerate(p):g.model.addPhysicalGroup(0,[q],i+2)
g.model.mesh.generate(1);g.write('barras.msh')
