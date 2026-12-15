import * as T from "./vendor/three.js";
import { ageMaterial } from "./weathering.js";
import { connectLead } from "./cable.js";

const TAU = Math.PI * 2;
export const glass = { width: 5.05, height: 3.33, y: 1.365, z: .365 };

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

function finishGrain() {
  const map = texture(256, 256, (c, w, h) => {
    const pixels = c.createImageData(w, h);
    let state = 24561;
    for (let i = 0; i < pixels.data.length; i += 4) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      const value = 95 + (state >>> 25);
      pixels.data.set([value, value, value, 255], i);
    }
    c.putImageData(pixels, 0, 0);
  });
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(3, 4);
  map.colorSpace = "";
  return map;
}

function vuScale(c, w, h) {
  const fill = c.createRadialGradient(w / 2, h, h * .1, w / 2, h, w * .6);
  fill.addColorStop(0, "#ffffd8");
  fill.addColorStop(.62, "#ffd089");
  fill.addColorStop(1, "#895126");
  c.fillStyle = fill;
  c.fillRect(0, 0, w, h);
  c.save();
  c.translate(w / 2, h * 1.23);
  c.textAlign = "center";
  c.font = "bold 28px Georgia";
  for (let i = 0; i <= 40; i++) {
    c.save();
    c.rotate((i - 20) * .039);
    c.fillStyle = i >= 28 ? "#ae260f" : "#261a0c";
    c.fillRect(-1.8, -207, 3.6, i % 5 ? 11 : 23);
    c.fillRect(-4.4, -213, 9, i >= 28 ? 8 : 4);
    if (!(i % 5)) c.fillText(["20","10","7","5","3","1","0","2","3"][i / 5], 0, -222);
    c.restore();
  }
  c.restore();
  c.fillStyle = "#44290d";
  c.font = "bold 42px Georgia";
  c.fillText("VU", w / 2 - 30, h * .8);
  const gloss = c.createLinearGradient(0, 0, w * .55, h);
  gloss.addColorStop(0, "#ffffff88");
  gloss.addColorStop(.55, "#ffffff11");
  gloss.addColorStop(.56, "#ffffff00");
  c.fillStyle = gloss;
  c.fillRect(0, 0, w, h);
}

// Soft contact shadows on the inset face, plus the dial's engraved scale.
function faceplate(c, w, h) {
  c.scale(w / 5.61, -h / 2.51);
  c.translate(2.805, -3.335);
  c.fillStyle = "#080b09";
  c.shadowColor = "#080705bc";
  c.shadowBlur = 17;
  c.shadowOffsetX = 5;
  c.shadowOffsetY = 9;
  for (const [x,y,a,b,r] of [
    [-1.395,-1.545,2.45,1.16,.155], [.84,-1.545,1.72,1.15,.11],
    [-.622,-2.711,4,1,.133], [2.1,-2.701,1.04,1.04,.52], [2.165,-1.25,.32,.32,.16]
  ]) {
    c.beginPath();
    c.roundRect(x-a/2,y-b/2,a,b,r);
    c.fill();
  }
  c.shadowColor = "transparent";
  c.translate(2.1,-2.701);
  c.rotate(-2.05);
  for (let i=0;i<21;i++) {
    c.fillStyle = i<4 ? "#dd5c39" : "#efddb9";
    c.fillRect(-.008,.561,.016,i%5===0 ? .072 : .037);
    c.rotate(.205);
  }
}

function brushedDial(c,w,h) {
  const r = w/2;
  c.translate(r,h/2);
  const steel = c.createConicGradient(.5,0,0);
  ["#363835", "#dbbc8a", "#fffbe5", "#bca780", "#746a53", "#cebd9d", "#fffadd", "#aa9277", "#363835"]
    .forEach((color,i) => steel.addColorStop(i/8,color));
  c.fillStyle = steel;
  c.beginPath();
  c.arc(0,0,r,0,TAU);
  c.fill();
  c.lineWidth = 1;
  for (let n=4;n<r;n+=3) {
    c.strokeStyle = n%2 ? "#31240d42" : "#fffff86b";
    c.beginPath();
    c.arc(0,0,n,0,TAU);
    c.stroke();
  }
}

function glow(c,w,h) {
  const light = c.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
  light.addColorStop(0,"#ffead2d2");
  light.addColorStop(.16,"#ff4c1085");
  light.addColorStop(.37,"#ff360c40");
  light.addColorStop(1,"#ff2d0000");
  c.fillStyle = light;
  c.fillRect(0,0,w,h);
}

function playLegend(c, w, h) {
  c.fillStyle = "#fff3d9";
  c.beginPath();
  c.moveTo(35, 31);
  c.lineTo(35, h - 31);
  c.lineTo(123, h / 2);
  c.fill();
  c.textBaseline = "middle";
  c.textAlign = "center";
  c.font = '700 109px "Maru Buri", "AppleMyungjo", serif';
  c.fillText("사건조사실로 가기", w * .578, h * .527, w * .8);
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

export function buildRecorder(scene, screenMaterial, patina, residue) {
  const body = new T.Group(), chassis = new T.Group();
  scene.add(body);
  body.add(chassis);
  scene.environment = studio();
  scene.environmentIntensity = .395;
  const grain = finishGrain();
  const finish = (color, metalness, roughness, bumpScale = 0) => ageMaterial(new T.MeshStandardMaterial({
    color, metalness, roughness, bumpMap: bumpScale ? grain : null, bumpScale
  }), patina);
  const enamel = finish(0x827d69, .32, .53, .028);
  const petrol = finish(0x222e2b, .29, .51, .034);
  const leather = finish(0x252c27, .08, .77, .068);
  const ebony = finish(0x201e1a, .15, .43);
  const black = finish(0x080c0a, .05, .68);
  const bronze = finish(0x8c6a45, .76, .41);
  const steel = finish(0xaaa58e, .78, .34);
  const bright = finish(0xc5b790, .81, .27);
  const crimson = finish(0x9f301f, .1, .36, .018);
  const redLip = finish(0x6a170f, .2, .31);
  const ink = finish(0x232522, .11, .62);
  const key = new T.DirectionalLight(0xffe0b7, 1.89);
  key.position.set(-4, 7, 6);
  const edge = new T.DirectionalLight(0xb6c5ac, 2.2);
  edge.position.set(4, 4, -3);
  const fill = new T.DirectionalLight(0x99c8e9, .32);
  fill.position.set(-6, 0, 2);
  scene.add(key, edge, fill, new T.AmbientLight(0xb5dacf, .27));

  function screw(x, y, z, r = .056) {
    disc(chassis, black, x,y,z, r * 1.19,.015,20);
    disc(chassis, steel, x,y,z+.013, r,.02,24);
    const slot = box(chassis, ink, x,y,z+.025,r*1.6,r*.25,.006);
    slot.rotation.z = (x + y) * 4;
  }

  // Split Bakelite shell, leather rear cap and narrow metal seam.
  box(chassis, leather, 0,0,-1.63,6.05,7.29,1.08,.39);
  box(chassis, black, 0,0,-1.35,6.095,7.32,.44,.215);
  panel(chassis, bronze, 0,0,-1.22,6.14,7.39,.4,.03,.025);
  box(chassis, petrol, 0,0,-.794,6.17,7.42,.94,.4);
  panel(chassis, ebony, 0,0,-.322,6.13,7.4,.4,.085,.04);
  panel(chassis, steel, 0,0,-.27,6.17,7.42,.425,.035,.025);
  panel(chassis, enamel, 0,0,0,6.17,7.4,.4,.188,.1);
  panel(chassis, steel, 0,0,.02,5.965,7.17,.36,.024,.02);
  panel(chassis, enamel, 0,0,.04,5.91,7.12,.34,.02,.012);

  if (residue) {
    residue.colorSpace = T.SRGBColorSpace;
    layer(chassis, residue, 0,0,.047,6.17,7.4).material.opacity = .82;
  }

  for (const x of [-2.35, 2.35]) {
    box(chassis, black, x,3.705,-.93,.47,.16,.62,.055);
    box(chassis, steel, x,3.81,-.93,.34,.18,.49,.045);
    box(chassis, ebony, x,-3.72,-1.02,.68,.18,1.22,.067);
  }
  box(chassis, leather, 0,3.93,-.93,5.03,.25,.53,.115);
  box(chassis, bronze, 0,3.92,-.67,4.7,.025,.02);
  for (let i=0; i<14; i++) {
    box(chassis, black, -3.09,2.61-i*.162,-.78,.036,.075,.62,.016);
    box(chassis, steel, -3.096,2.567-i*.162,-.78,.014,.01,.59);
  }
  for (let i=0;i<3;i++) {
    const y=-.97-.53*i;
    disc(chassis,black,-3.085,y,-.79,.189,.05).rotation.y=-Math.PI/2;
    rim(chassis,bronze,-3.127,y,-.79,.125,.047).rotation.y=-Math.PI/2;
    rim(chassis,bright,-3.156,y,-.79,.116,.015).rotation.y=-Math.PI/2;
  }
  for(const x of [-2.819,2.819]) for(const y of [3.413,-3.412]) screw(x,y,.052,.066);

  // Recessed CRT mask and curved glass.
  panel(chassis, bronze, 0,glass.y,.085,5.71,4.11,.43,.015,.037);
  panel(chassis, black, 0,glass.y,.115,5.645,4.055,.416,.02,.02);
  panel(chassis, ebony, 0,glass.y,.298,5.58,3.997,.393,.068,.122);
  panel(chassis, steel, 0,glass.y,.313,5.287,3.662,.426,.027,.015);
  panel(chassis, black, 0,glass.y,.332,5.225,3.604,.416,.01,.021);
  const display = new T.PlaneGeometry(glass.width, glass.height,48,36);
  const vertices = display.attributes.position;
  for(let i=0;i<vertices.count;i++) {
    const u = vertices.getX(i)*2/glass.width;
    const v = vertices.getY(i)*2/glass.height;
    vertices.setXYZ(i, vertices.getX(i)*(1-.039*v*v), vertices.getY(i)*(1-.052*u*u), .126*(1-u*u)*(1-v*v));
  }
  addPart(chassis,display,screenMaterial,0,glass.y,glass.z);

  // A recessed tape transport, with separate spindles for the two reels.
  panel(chassis, bronze,0,-2.08,.087,5.7,2.588,.24,.02,.024);
  panel(chassis, petrol,0,-2.08,.119,5.628,2.525,.2,.025,.017);
  layer(chassis,texture(1122,502,faceplate),0,-2.08,.124,5.61,2.51);
  panel(chassis, black,-1.395,-1.545,.147,2.46,1.178,.165,.02,.015);
  panel(chassis, steel,-1.395,-1.545,.205,2.396,1.113,.148,.015,.034);
  panel(chassis, ink,-1.395,-1.545,.215,2.271,1.013,.115,.015,.01);
  const reels = [];
  for(const x of [-1.955,-.84]) {
    const reel=new T.Group();
    reel.position.set(x,-1.52,.22);
    body.add(reel);
    reels.push(reel);
    disc(reel,black,0,0,0,.453,.035);
    rim(reel,steel,0,0,.047,.407,.021);
    rim(reel,bronze,0,0,.043,.355,.041);
    disc(reel,steel,0,0,.046,.348,.021);
    rim(reel,bright,0,0,.059,.305,.008);
    rim(reel,bronze,0,0,.059,.136,.008);
    for(let i=0;i<3;i++){
      const a=i*TAU/3;
      disc(reel,black,.218*Math.cos(a),.218*Math.sin(a),.06,.102,.009,28);
      rim(reel,bronze,.218*Math.cos(a),.218*Math.sin(a),.063,.1,.007);
    }
    disc(reel,ebony,0,0,.075,.099,.047);
    disc(reel,bright,0,0,.11,.06,.034);
    box(reel,ink,0,0,.13,.082,.022,.01);
    batch(reel);
  }
  box(chassis, bronze,-1.4,-1.952,.23,1.2,.026,.02);

  panel(chassis,black,.84,-1.545,.19,1.74,1.164,.123,.034,.06);
  panel(chassis,bronze,.84,-1.545,.222,1.63,1.061,.084,.028,.019);
  panel(chassis,ink,.84,-1.545,.241,1.57,.999,.075,.015,.01);
  layer(chassis,texture(446,252,vuScale),.84,-1.545,.249,1.426,.811).material.color.set(0xcdbc9a);
  const needle = new T.Group();
  needle.position.set(.84,-1.928,.262);
  box(needle,redLip,0,.293,0,.021,.61,.008);
  body.add(needle);
  disc(chassis,ebony,.84,-1.927,.268,.069,.025);
  rim(chassis,bright,2.165,-1.25,.18,.129,.037);
  disc(chassis,black,2.165,-1.25,.17,.131,.07);
  const pilot = finish(0xcb2507,.18,.21);
  pilot.emissive = new T.Color(0xff350b);
  const bulb = addPart(chassis,new T.SphereGeometry(.101,22,12),pilot,2.165,-1.25,.207);
  bulb.scale.z=.79;
  const halo = layer(chassis,texture(128,128,glow),2.165,-1.25,.29,.86,.86);
  for(let j=0;j<4;j++) {
    panel(chassis,black,2.165,-1.571-j*.137,.142,.698,.075,.025,.022,.009);
  }

  panel(chassis,black,-.622,-2.711,.166,4.036,1.023,.128,.028,.041);
  panel(chassis,bronze,-.622,-2.711,.19,3.984,.976,.108,.019,.017);
  panel(chassis,black,-.622,-2.711,.203,3.919,.92,.083,.016,.012);
  const focusRim = panel(chassis, new T.MeshBasicMaterial({color: 0xffc765}),-.622,-2.711,.149,4.154,1.132,.171,.015,.012);
  const play=new T.Group();
  body.add(play);
  play.position.set(-.622,-2.711,.27);
  panel(play,redLip,0,0,.05,3.777,.835,.078,.082,.046);
  panel(play,crimson,0,0,.142,3.758,.816,.08,.056,.06);
  const legend=layer(play,texture(1190,182,playLegend),0,0,.147,3.43,.53);
  legend.renderOrder=2;

  const dial = new T.Group();
  body.add(dial);
  dial.position.set(2.1,-2.701,.175);
  disc(dial,black,0,0,0,.53,.134);
  rim(dial,bright,0,0,.068,.463,.026);
  disc(dial,ebony,0,0,.171,.427,.241);
  for(let i=0;i<42;i++) {
    const a=i*TAU/42;
    const bar=box(dial,ink,.423*Math.cos(a),.423*Math.sin(a),.167,.035,.034,.223);
    bar.rotation.z=a;
  }
  rim(dial,steel,0,0,.288,.38,.033);
  disc(dial,bronze,0,0,.31,.363,.053);
  disc(dial,steel,0,0,.34,.325,.024);
  layer(dial,texture(256,256,brushedDial),0,0,.355,.632,.632).material.opacity = .39;
  box(dial,black,0,.242,.359,.038,.151,.006);
  dial.rotation.z=-.72;
  batch(dial);
  batch(chassis);
  const cord = finish(0x602015, .04, .63, .026);
  const lead = connectLead(scene, body, bronze, ebony, cord);
  return { body, play, reels, pilot, needle, lead, halo, focusRim, key, fill, edge };
}
