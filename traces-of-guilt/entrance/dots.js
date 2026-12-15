import * as T from "./vendor/three.js";
import { glass } from "./recorder.js";

// Each phosphor stores both intensity and the letter's position in the sweep.
function stationName() {
  const alphabet = {
    A: [14,17,17,31,17,17,17], E: [31,16,16,30,16,16,31],
    G: [14,17,16,23,17,17,14], H: [17,17,17,31,17,17,17],
    I: [31,4,4,4,4,4,31], M: [17,27,21,21,17,17,17],
    N: [17,25,25,21,19,19,17], O: [14,17,17,17,17,17,14],
    R: [30,17,17,30,20,18,17], S: [15,16,16,14,1,1,30],
    T: [31,4,4,4,4,4,4], V: [17,17,17,17,17,10,4]
  };
  const rows = ["ENTERING THE", "INVESTIGATION ROOM"];
  const canvas = document.createElement("canvas");
  canvas.width = 107;
  canvas.height = 19;
  const c = canvas.getContext("2d");
  let step = 0;
  const count = rows.join("").replaceAll(" ","").length;
  rows.forEach((line, row) => {
    const start = (canvas.width - (line.length*6-1)) / 2;
    for (const [i, char] of [...line].entries()) {
      if (char === " ") continue;
      c.fillStyle = "rgb(255," + Math.round(step++ * 255/(count-1)) + ",0)";
      alphabet[char].forEach((bits, y) => {
        for (let x=0;x<5;x++) {
          if (bits & (16 >> x)) c.fillRect(start+i*6+x,row*12+y,1,1);
        }
      });
    }
  });
  return new T.CanvasTexture(canvas);
}

const fragmentShader = `
  varying vec2 screen;
  uniform vec2 view, center, axisX, axisY;
  uniform float time, phase;
  uniform sampler2D labelMap;

  float noise(vec2 p) {
    vec3 a = fract(p.xyx * vec3(.1031,.1030,.0973));
    a += dot(a, a.yzx + 33.33);
    return fract((a.x+a.y)*a.z);
  }

  void main() {
    float pitch = clamp(min(view.x/128.,view.y/122.), 2.,9.);
    vec2 p = (screen-.5)*view / pitch;
    vec2 led = floor(p+.5);
    float jitter = noise(led);
    float r = length(p-led);
    float aa = .63/pitch;
    float dotMask = 1.-smoothstep(.388-aa,.388+aa,r);
    float bloom = exp(-4.2*r*r);

    // The first row of lit points follows the projected glass, even off-axis.
    vec2 size = vec2(length(axisX),length(axisY));
    mat2 basis = mat2(axisX/size.x,axisY/size.y);
    vec2 local = abs(inverse(basis) * (led*pitch-center));
    float rad = min(size.x,size.y)*.28;
    vec2 d = local - size + rad;
    float edge = length(max(d,0.)) + min(max(d.x,d.y),0.) - rad;
    float span = length(view);
    float run = smoothstep(.211,.543,time);
    vec2 gap = view*.5-size;
    float reach = max(span*.296,max(gap.x,gap.y)+span*.105);
    float front = edge - reach*run;
    float burst = smoothstep(.167,.289,time);
    float inner = smoothstep(.212,.304,time);
    float coverage = (1.-smoothstep(-1.2,1.2,front/pitch+jitter-.5))*burst;
    coverage *= mix(1.-smoothstep(0.,5.,abs(front)/pitch),1.,inner);
    float behind = -front / pitch;
    float pulse = (1.-smoothstep(1.,13.,abs(behind-4.)));
    float echo = 1.-smoothstep(0.,7.,abs(behind-19.));
    float wave = (pulse+.49*echo)*(.64+.36*jitter);
    float core = 1.-smoothstep(0.,1.25,abs(behind-1.8));

    vec3 dark = vec3(.018,.028,.026);
    vec3 base = vec3(.076,.093,.082)*(.6+.4*jitter);
    vec3 gold = vec3(1.,.399,.116);
    vec3 hot = vec3(1.,.89,.604);
    vec3 lit = mix(vec3(.62,.96,.69),gold,smoothstep(.18,.35,time));
    vec3 color = dark + dotMask*base + lit*wave*(dotMask+ .197*bloom+.043) + core*hot*dotMask*.48;

    // Light each whole character in reading order, then release in the same order.
    vec2 address = led + vec2(53.,9.);
    if (all(greaterThanEqual(address,vec2(0.))) && all(lessThan(address,vec2(107.,19.)))) {
      vec2 ink = texelFetch(labelMap,ivec2(address),0).rg;
      float onset = phase - (.308 + .187*ink.g);
      float release = phase - (.679 + .123*ink.g);
      float power = smoothstep(0.,.041,onset) * (1.-smoothstep(0.,.047,release));
      vec3 letter = mix(hot,vec3(1.,.521,.17),smoothstep(.033,.121,onset));
      color += ink.r*letter*power*(dotMask+.42*bloom+.067);
    }
    float open = smoothstep(.795,1.,phase);
    vec2 q = abs(led*pitch/view)*2.;
    float dist = mix(length(q)*.707,max(q.x,q.y),.69);
    float gate = (1.48*open-.255-dist)*min(view.x,view.y)/pitch;
    float cutoff = smoothstep(-5.,4.,gate+jitter*4.);
    color += gold*(dotMask+.14*bloom)*.94*(1.-smoothstep(0.,5.,abs(gate+3.)))*jitter;
    gl_FragColor = vec4(color, coverage * (1.-cutoff));
  }
`;

export function makeDots() {
  const uniforms = {
    view: { value: new T.Vector2() }, center: { value: new T.Vector2() },
    axisX: { value: new T.Vector2() }, axisY: { value: new T.Vector2() },
    time: { value: 0 }, phase: { value: 0 }, labelMap: { value: stationName() }
  };
  const panel = new T.Mesh(new T.PlaneGeometry(2,2), new T.ShaderMaterial({
    uniforms, fragmentShader,
    vertexShader: `
      varying vec2 screen;
      void main() {
        screen = uv;
        gl_Position = vec4(position.xy,0.,1.);
      }
    `,
    transparent: true, depthTest: false, depthWrite: false
  }));
  panel.frustumCulled = false;
  panel.renderOrder = 100;
  const point = new T.Vector3();

  function update(time, phase, camera, body, w, h) {
    uniforms.phase.value = phase;
    uniforms.time.value = time;
    uniforms.view.value.set(w,h);
    const center = uniforms.center.value;
    function project(target, x, y) {
      point.set(x, glass.y + y, glass.z).applyMatrix4(body.matrixWorld).project(camera);
      target.set(point.x*w/2, point.y*h/2);
    }
    project(center,0,0);
    project(uniforms.axisX.value,glass.width*.49,0);
    project(uniforms.axisY.value,0,glass.height*.449);
    uniforms.axisX.value.sub(center);
    uniforms.axisY.value.sub(center);
  }
  return { panel, update };
}
