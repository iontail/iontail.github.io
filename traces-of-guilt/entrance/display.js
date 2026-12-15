import * as T from "./vendor/three.js";

const vertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`;

const fragmentShader = `
  varying vec2 vUv;
  uniform sampler2D film;
  uniform sampler2D room;
  uniform float time;
  uniform float tune;
  uniform float travel;
  uniform float strength;
  uniform float swing;

  float hash(vec2 p) {
    vec3 a = fract(p.xyx * vec3(.1031,.1030,.0973));
    a += dot(a, a.yzx + 33.33);
    return fract((a.x+a.y)*a.z);
  }
  void main() {
    vec2 p = vUv - .5;
    vec2 d = abs(p) - vec2(.396, .358);
    float sd = length(max(d,0.0)) - .098;
    float frame = 1.-smoothstep(-.003,.002,sd);
    if (sd > .008) discard;
    float edge = clamp(1.-smoothstep(.3,.52,max(abs(p.x),abs(p.y))),0.,1.);
    float reveal = smoothstep(.095,.209,travel);
    float full = smoothstep(.135,.29,travel);
    vec2 uv = p * (1.+.22*dot(p,p)*(1.-full));
    float noise = hash(floor(vec2(vUv.x*700.,vUv.y*440.))+floor(time*24.));
    float band = 1.-smoothstep(.0,.088,abs(fract(vUv.y*.84+time*.16)-.5));
    float drift = 1.-smoothstep(.0,.037,abs(fract(vUv.y*.4+time*.118)-.45));
    float shift = sin(uv.y*202.+time*12.)*.0007 + (noise-.5)*tune*.014;
    shift += drift*(.003+.005*noise);
    vec2 feed = vec2(.34,.518) + uv*vec2(.52,.605) + vec2(shift,0.);
    vec3 source = texture2D(room, feed).rgb;
    float Y = dot(source,vec3(.25,.67,.08));
    float staticNoise = (noise-.47)*(.078+.36*tune);
    float light = pow(Y,.72)*1.27 + .034 + staticNoise;
    vec3 phosphor = vec3(.76,.89,.64)*light + vec3(.007,.023,.018);
    phosphor += band*vec3(.02,.027,.017) + min(1.,pow(Y,3.)*2.)*.25;
    vec3 color = phosphor + tune * vec3(.54,.86,.65)*(.061+.235*noise);
    color *= 1.-.91*full;
    float lines = .905 + .095*cos(uv.y*845.)*(1.-smoothstep(.004,.009,fwidth(uv.y)));
    float falloff = 1.-1.18*dot(p,p);
    color *= mix((lines+.07*strength)*max(.45,falloff),1.,full);
    vec2 reticle = abs(p) - vec2(.385,.34);
    float marker = max((1.-smoothstep(.002,.006,abs(reticle.x)))*step(-.055,reticle.y)*step(reticle.y,0.),
                       (1.-smoothstep(.002,.006,abs(reticle.y)))*step(-.038,reticle.x)*step(reticle.x,0.));
    color += marker * vec3(.56,.64,.45)*(1.-reveal);
    float lightDot = 1.-smoothstep(.012,.018,length((p-vec2(-.332,.268))*vec2(1.52,1.)));
    color = mix(color,vec3(.99,.22,.12),lightDot*(1.-reveal)*(.85+.15*sin(time*4.)));
    float highlight = pow(max(0.,.47-p.x*.55+p.y*.7),6.);
    float reflection = 1. - smoothstep(.015, .125, abs(p.y-.25-swing*.023-p.x*.26+p.x*p.x*.43));
    highlight += reflection * max(.0,.1-p.x)*.45;
    highlight += smoothstep(.28,.39,p.y) * (.63-.43*p.x) * (1.-smoothstep(.39,.438,p.y));
    highlight += .33*pow(max(0.,1.0+sd*42.),3.);
    float glass = .62+.38*edge;
    color *= mix(glass,1.,reveal);
    color += (1.-full)*(.103*highlight+.008+smoothstep(.49,.50,p.y+.1*p.x)*.023);
    vec3 dirt = texture2D(film,vUv).rgb;
    float buildup = dirt.r * (.54+.67*(1.-edge)) + .22*smoothstep(-.032,.0,sd);
    vec3 surface = color * (1.-.73*buildup-.27*dirt.g);
    vec3 dustTone = vec3(.62,.535,.396);
    float scatter = .17 + .57*highlight + .22*max(.0,p.y-p.x*.4);
    surface += dustTone * (buildup*scatter + dirt.g*(.38+scatter)+dirt.b*.078);
    vec2 glint = (p-vec2(-.31+.051*swing,.255))*vec2(1.53,.81);
    surface += vec3(.83,.56,.292)*(.038+.128*buildup)*exp(-dot(glint,glint)*53.);
    color = mix(surface, color, full);
    gl_FragColor = vec4(mix(vec3(.025,.029,.024), color, frame),1.);
  }
`;

export function makeDisplay(room) {
  function picture(img) {
    if (img.naturalWidth) return new T.CanvasTexture(img);
    const empty = document.createElement("canvas");
    empty.width = empty.height = 1;
    return new T.CanvasTexture(empty);
  }
  return new T.ShaderMaterial({
    vertexShader, fragmentShader,
    uniforms: {
      film: { value: null }, room: { value: picture(room) },
      swing: { value: 0 },
      time: { value: 0 }, travel: { value: 0 },
      tune: { value: 0 }, strength: { value: 0 }
    }
  });
}
