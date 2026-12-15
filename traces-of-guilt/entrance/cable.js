import * as T from "./vendor/three.js";

// Strain relief, knurled jack and flexible cloth lead.
export function connectLead(scene, body, metal, black, fabric) {
  const plug = new T.Group();
  body.add(plug);
  plug.position.set(-3.12, -2.03, -.79);
  plug.rotation.z = Math.PI / 2;

  function sleeve(material, y, r, length) {
    const part = new T.Mesh(new T.CylinderGeometry(r,r,length,32), material);
    part.position.y = y;
    plug.add(part);
  }
  sleeve(metal,.095,.116,.19);
  sleeve(black,.395,.151,.5);
  sleeve(metal,.194,.164,.1);
  sleeve(metal,.607,.155,.037);
  sleeve(black,.754,.101,.32);
  for(let i=0;i<5;i++) sleeve(black,.658+i*.06,.14-i*.008,.036);

  const tip = new T.Vector3();
  const rest = new T.Vector3(-3.32, -2.61, 1.71);
  let portrait, cable, neutral, flexLength;
  function update(mobile) {
    if (portrait !== mobile) {
      portrait = mobile;
      // The loop passes under itself just below the title.
      const path = mobile ? [
        [0,0,0],[-.39,-.11,.13],[-.5,-.81,-.02],[.23,-1.63,-.27],
        [1.93,-1.92,-.45],[4.83,-2.53,-.38],[6.35,-2.25,-.51],[7.7,-1.46,-1],[12,-2.47,-1]
      ] : [
        [0,0,0],[-.66,-.18,.26],[-1.35,-.66,.35],[-2.64,-1.5,.15],
        [-3.76,-1.42,-.11],[-3.98,-.95,-.32],[-3.52,-.49,-.51],[-2.81,-.53,-.67],
        [-2.42,-1.01,-.70],[-2.82,-1.61,-.67],[-4.39,-1.87,-.73],
        [-7.53,-1.28,-1.15],[-10.4,-1.62,-1.3],[-16,-1,-1.7],[-30,-.12,-2]
      ];
      const curve = new T.CatmullRomCurve3(path.map(xyz=>new T.Vector3(...xyz)));
      const geometry = new T.TubeGeometry(curve,320,.078,12,false);
      if (cable) {
        cable.geometry.dispose();
        cable.geometry = geometry;
      } else {
        cable = new T.Mesh(geometry, fabric);
        cable.position.copy(rest);
        scene.add(cable);
      }
      neutral = geometry.attributes.position.clone();
      flexLength = 2.45 / curve.getLength();
    }
    // Only the first few centimetres bend when the recorder tilts.
    tip.set(0,.88,0).applyMatrix4(plug.matrixWorld).sub(rest);
    const { position, uv } = cable.geometry.attributes;
    for (let i=0; uv.getX(i)<flexLength; i++) {
      const weight = 1 - T.MathUtils.smoothstep(uv.getX(i), 0, flexLength);
      position.setXYZ(i, neutral.getX(i)+tip.x*weight, neutral.getY(i)+tip.y*weight, neutral.getZ(i)+tip.z*weight);
    }
    position.needsUpdate = true;
  }
  return update;
}
