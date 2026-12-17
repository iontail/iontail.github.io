import * as T from './lib/three.js'

// Studio lighting and machined profiles adapted from traces-of-guilt/entrance/recorder.js.
const TAU = Math.PI * 2;
function texture(width, height, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d"), width, height);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

// A strip-lit studio reflected in the bevels and brushed metal.
function studio() {
  const w = 256, h = 128;
  const data = new Float32Array(w * h * 4);
  for (let j = 0; j < h; j++) {
    const y = Math.sin((j / h - .5) * Math.PI);
    for (let i = 0; i < w; i++) {
      const a = (i / w - .5) * TAU;
      const x = Math.cos(a) * Math.sqrt(1 - y * y);
      const z = Math.sin(a) * Math.sqrt(1 - y * y);
      const strip = (u, v, width, height) => Math.exp(-(((u / width) ** 8) + ((v / height) ** 8)));
      const key = z > 0 ? 4 * strip(x + .54, y - .58, .29, .18) + 2 * strip(x - .81, y, .05, .61) : 0;
      const rim = z < .12 ? 6 * strip(x - .36, y - .78, .58, .09) + 4 * strip(x + .94, y, .038, .57) : 0;
      const floor = .075 + .14 * (y + 1) + .46 * strip(x, y + .68, 1, .13);
      data.set([key + rim + floor, key * .97 + rim * .82 + floor, key * .88 + rim * .57 + floor, 1], 4 * (j * w + i));
    }
  }
  const map = new T.DataTexture(data, w, h, T.RGBAFormat, T.FloatType);
  map.mapping = T.EquirectangularReflectionMapping;
  map.needsUpdate = true;
  return map;
}
function addPart(group, geometry, material, x, y, z) {
  const mesh = new T.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  group.add(mesh);
  return mesh;
}

function box(group, material, x, y, z, w, h, d, radius = 0) {
  const shape = radius ? new T.RoundedBoxGeometry(w, h, d, radius > .1 ? 4 : 2, radius)
    : new T.BoxGeometry(w, h, d);
  return addPart(group, shape, material, x, y, z);
}

function disc(group, material, x, y, z, radius, depth, sides = 48) {
  const geo = new T.CylinderGeometry(radius, radius, depth, sides);
  geo.rotateX(Math.PI / 2);
  return addPart(group, geo, material, x, y, z);
}

function rim(group, material, x, y, z, radius, thickness) {
  return addPart(group, new T.TorusGeometry(radius, thickness, 8, 64), material, x, y, z);
}

function panel(group, material, x, y, z, w, h, r, depth, bevel) {
  const a = w / 2 - bevel, b = h / 2 - bevel;
  const path = new T.Shape();
  path.moveTo(-a + r, b);
  path.lineTo(a - r, b);
  path.quadraticCurveTo(a, b, a, b - r);
  path.lineTo(a, r - b);
  path.quadraticCurveTo(a, -b, a - r, -b);
  path.lineTo(r - a, -b);
  path.quadraticCurveTo(-a, -b, -a, r - b);
  path.lineTo(-a, b - r);
  path.quadraticCurveTo(-a, b, r - a, b);
  const geometry = new T.ExtrudeGeometry(path, {
    depth, bevelSegments: 4, bevelThickness: bevel, bevelSize: bevel, curveSegments: 8
  });
  return addPart(group, geometry, material, x, y, z - depth - bevel);
}

function layer(group, map, x, y, z, w, h) {
  const mat = new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false });
  return addPart(group, new T.PlaneGeometry(w, h), mat, x, y, z);
}

// Share a draw call for static pieces with the same finish.
function batch(group) {
  const materials = new Map();
  for (const mesh of group.children) {
    if (!mesh.isMesh || mesh.material.transparent) continue;
    if (!materials.has(mesh.material)) materials.set(mesh.material, []);
    materials.get(mesh.material).push(mesh);
  }
  for (const [mat, parts] of materials) {
    if (parts.length < 2) continue;
    const geometries = parts.map(part => {
      part.updateMatrix();
      const g = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry;
      g.applyMatrix4(part.matrix);
      group.remove(part);
      return g;
    });
    group.add(new T.Mesh(T.mergeGeometries(geometries), mat));
  }
}

import {glass} from './display.js'

function label(text,kind) {
  return texture(kind==='players'?1200:700,260,(c,w,h)=>{
    const primary=kind==='players'
    c.fillStyle='#0b1b41'
    c.textAlign='center'
    c.textBaseline='middle'
    c.font=`700 ${primary?119:99}px Arcade, Screen, sans-serif`
    c.fillText(text,w/2+(primary?-65:kind==='practice'?53:0),h*.51)
    c.save()
    if(primary) {
      c.translate(965,76)
      c.scale(8,8)
      c.fillRect(0,5,14,4)
      for(let i=0;i<4;i++){
        c.fillRect(6+i*2,2*i,4,2)
        c.fillRect(6+i*2,12-2*i,4,2)
      }
    } else if (kind==='practice') {
      for (let i=0;i<5;i++)c.fillRect(90+i*15,82+i*10,16,96-i*20)
    }
    c.restore()
  })
}
function nameplate(c,w,h) {
  c.fillStyle='#fff9e3'
  c.font='900 italic 108px Screen, sans-serif'
  c.textBaseline='middle'
  c.textAlign='center'
  c.fillText('CINEMA',w*.5,h*.52)
  for (let i=0;i<3;i++){
    c.fillRect(8,i*29+35,168-i*16,14)
    c.fillRect(w-176+i*16,i*29+35,168-i*16,14)
  }
}
function sidePrint(c,w,h) {
  c.fillStyle='#fff8e4'
  c.fillRect(0,0,w,h)
  c.fillStyle='#ee4321'
  c.fillRect(12,12,w-24,h-24)
  c.fillStyle='#fff9df'
  c.font='900 90px Screen,sans-serif'
  c.textAlign='center'
  c.fillText('4P',w/2,111)
  c.fillRect(24,132,w-48,8)
  c.font='900 39px Screen,sans-serif'
  c.fillText('PLAY',w/2,195)
}
export function cabinet(scene,display) {
  scene.environment=studio()
  scene.environmentIntensity=.56
  const body=new T.Group(), shell=new T.Group()
  scene.add(body)
  body.add(shell)
  const finish=(color,roughness=.37,metalness=.1)=>new T.MeshStandardMaterial({color,roughness,metalness})
  const blue=finish(0x1645de,.29,.16),rimBlue=finish(0x326aff,.3,.13)
  const navy=finish(0x091838,.36), coal=finish(0x050919,.58),black=finish(0x101a33,.2,.22)
  const steel=finish(0xb1bbcc,.21,.85),chrome=finish(0xf2f2f2,.19,.9)
  const plastic=finish(0xfaf1d8,.38), amber=finish(0xffbd06,.28)
  const mint=finish(0x60e7c2,.28),rubber=finish(0x101220,.8)
  const shadow=finish(0x0e2f85,.5)
  const main=new T.DirectionalLight(0xfff6e4,2.26)
  main.position.set(-5.5,7,8)
  const fill=new T.DirectionalLight(0xc6e3ff,1.05)
  fill.position.set(6,1,5)
  const side=new T.DirectionalLight(0xe1f4ff,2.45)
  side.position.set(3,4,-4)
  scene.add(main,fill,side,new T.AmbientLight(0xeef7ff,.53))

  panel(shell,blue,0,0,.68,5.48,6.69,.34,1.56,.17)
  panel(shell,navy,0,0,.73,5.5,6.68,.39,.06,.04)
  panel(shell,rimBlue,0,0,.84,5.53,6.73,.37,.105,.073)
  panel(shell,blue,0,0,.97,5.51,6.71,.32,.072,.138)
  for(const x of [-1.99,1.99]) {
    box(shell,rubber,x,-3.36,-.05,.82,.3,1.16,.12)
    box(shell,steel,x,-3.36,.04,.85,.113,1.25,.05)
  }
  // The inner glass bows outward, but keeps its rim below the bezel.
  panel(shell,shadow,0,glass.y-.035,1.009,5.15,2.836,.34,.032,.06)
  panel(shell,black,0,glass.y,1.179,5.084,2.795,.29,.095,.115)
  panel(shell,navy,0,glass.y,1.196,4.817,2.482,.224,.018,.048)
  panel(shell,coal,0,glass.y,1.2,4.744,2.409,.214,.01,.022)
  addPart(body,new T.PlaneGeometry(glass.w,glass.h,36,20),display.material,0,glass.y,glass.z)
  layer(shell,texture(870,142,nameplate),0,3.047,.978,2.25,.354)
  for (let i=0;i<3;i++){
    const led=new T.MeshStandardMaterial({color:[0x44fcb9,0xffce3a,0xff4937][i],emissive:[0x00d897,0xff8010,0xe21200][i],emissiveIntensity:.56,roughness:.2})
    const x=1.64+.23*i
    disc(shell,navy,x,3.033,.984,.09,.04)
    disc(shell,led,x,3.033,1.012,.066,.046)
    disc(shell,chrome,x-.016,3.057,1.037,.016,.006)
  }
  for (let i=0;i<5;i++) {
    const groove=box(shell,navy,-2.125+.117*i,3.03,.981,.05,.18,.042,.02)
    groove.rotation.z=-.35
  }

  function screw(x,y) {
    disc(shell,navy,x,y,.978,.107,.045,32)
    rim(shell,steel,x,y,1.004,.078,.023)
    disc(shell,chrome,x,y,1.014,.068,.021)
    const angle=x*y*.67
    for(const a of [angle,angle+Math.PI/2])box(shell,coal,x,y,1.028,.088,.017,.01).rotation.z=a
  }
  for(const x of [-2.38,2.38])for(const y of [-2.993,3.008])screw(x,y)

  const keys=[]
  function key(name,text,x,y,w,h,cap) {
    const moving=new T.Group()
    body.add(moving)
    moving.position.set(x,y,1.31)
    panel(shell,shadow,x,y-.045,1.004,w+.205,h+.236,.152,.035,.042)
    panel(shell,navy,x,y,1.091,w+.175,h+.163,.134,.066,.046)
    panel(shell,coal,x,y,1.115,w+.062,h+.063,.105,.02,.031)
    panel(moving,cap,0,0,0,w,h,.086,.152,.088)
    layer(moving,label(text,name),0,0,.007,w-.1,h-.059)
    keys.push({name,moving,x,y,w,h,press:0,hover:0})
  }
  key('players','플레이어 입장',0,-.613,4.75,.925,amber)
  key('practice','설명 영상',-1.249,-1.76,2.253,.792,mint)
  key('admin','관리자 모드',1.249,-1.76,2.253,.792,plastic)

  const slotY=-2.69
  panel(shell,navy,0,slotY,1.033,2.974,.431,.137,.06,.038)
  panel(shell,steel,0,slotY,1.075,2.868,.354,.1,.037,.038)
  panel(shell,coal,0,slotY,1.098,2.727,.226,.083,.027,.023)
  box(shell,black,0,slotY+.064,1.113,2.51,.064,.036,.016)
  layer(shell,texture(600,100,(c,w)=>{
    c.fillStyle='#f0f1ff'
    c.textAlign='center'
    c.font='900 72px monospace'
    c.fillText('T I C K E T',w*.5,77)
  }),0,-3.075,.983,1.046,.164)
  for (let dir of [-1,1]){
    for(let r=0;r<3;r++)for(let i=0;i<6;i++){
      const x=dir*(1.71+i*.13),y=-2.565-r*.122
      disc(shell,rimBlue,x,y-.015,.975,.043,.02,16)
      disc(shell,navy,x,y,.989,.042,.024,16)
    }
    for(let j=0;j<8;j++) {
      const vent=box(shell,shadow,dir*2.742,.76-j*.193,-.22,.066,.091,1.08,.031)
      vent.rotation.x=.14
    }
    const badge=layer(shell,texture(215,230,sidePrint),dir*2.749,1.958,-.167,1.26,1.31)
    badge.rotation.set(.08,dir*Math.PI/2,-.12,'YXZ')
    for(let i=0;i<3;i++)box(shell,[mint,plastic,amber][i],dir*2.744,-1.83-i*.176,-.242,.024,.108,1.407,.012)
  }
  batch(shell)
  return {body,keys,main}
}

export {texture,studio,addPart,box,disc,panel,layer,batch}
