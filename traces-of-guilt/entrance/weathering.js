import * as T from "./vendor/three.js";

export async function loadTexture(file) {
  const image = new Image();
  image.src = new URL(file, import.meta.url);
  try {
    await image.decode();
    const map = new T.CanvasTexture(image);
    map.anisotropy = 4;
    return map;
  } catch {
    return null;
  }
}

// Sample in part coordinates, so spots on the reels and the key turn with them.
const varyings = `
  varying vec3 vPart;
  varying vec3 vSlope;
`;
const wear = `
  vec3 slope = normalize(vSlope);
  vec2 grainUV = (vPart.xy + vPart.z * vec2(.83,.58)) * .217 + vec2(.51,.077);
  vec3 wearMap = texture2D(aging, grainUV).rgb;
  vec3 detail = texture2D(aging, grainUV.yx * 2.43 + .12).rgb;
  float streak = texture2D(aging, grainUV * vec2(3.94,.59)).r;
  float chips = smoothstep(.31,.82,wearMap.b + detail.b*.36);
  float pitting = smoothstep(.38,.8,detail.b + wearMap.b*.33);
  float contour = 1. - max(abs(slope.x), max(abs(slope.y),abs(slope.z)));
  float edges = smoothstep(.025,.23,contour);
  float ledge = smoothstep(.04,.96, slope.y);
  float stain = smoothstep(.09,.69,wearMap.r);
  float powder = clamp(.035 + (ledge*.75 + .17)*(.65 - wearMap.r)
    + wearMap.g*(.45+edges*.41) + detail.g*.32 + ledge*.17, 0., .92);
  float oxide = clamp(chips * (.48 + edges*.46) + pitting*.39, 0., .91);
  float scrape = smoothstep(.34,.91,wearMap.g+detail.g*.29) * (.29+edges*.66);
  vec3 enamel = diffuseColor.rgb * mix(.31,1.14,stain) * (.84+.35*detail.r);
  float grease = smoothstep(.41,.654,streak) * (1.-stain*.72);
  enamel *= 1.-.498*grease;
  vec3 rust = mix(vec3(.026,.013,.006),vec3(.19,.074,.023),detail.r);
  enamel = mix(enamel, rust, oxide);
  enamel = mix(enamel, vec3(.58,.48,.34), scrape);
  float button = smoothstep(.19,.315, diffuseColor.r-1.7*diffuseColor.g);
  powder *= 1.-button*(1.-smoothstep(.14,.402,abs(vPart.y)))*.89;
  diffuseColor.rgb = mix(enamel,vec3(.29,.24,.17)*(.48+.8*detail.r),powder*.68);
  roughnessFactor = clamp(roughnessFactor + .15*(.69-wearMap.r) + oxide*.34 + powder*.32 - scrape*.27,.16,.97);
  metalnessFactor *= 1.-min(.87,powder*.87+oxide*.72);
`;

// Pool the darker values and catch edges like ink on the painted scenery.
const ink = `
  float lightness = max(.0001,dot(outgoingLight,vec3(.26,.63,.11)));
  float tone = sqrt(lightness)*9.;
  float band = (floor(tone)+smoothstep(.31,.72,fract(tone))) / 9.;
  float rim = abs(dot(normalize(vNormal),normalize(vViewPosition)));
  vec3 tint = mix(vec3(.55,.48,.39),vec3(1.),smoothstep(.08,.36,rim));
  outgoingLight *= tint * mix(1.,min(1.42,band*band/lightness),.28);
`;

export function ageMaterial(material, patina) {
  if (!patina) return material;
  patina.wrapS = patina.wrapT = T.RepeatWrapping;
  material.onBeforeCompile = shader => {
    shader.uniforms.aging = { value: patina };
    shader.vertexShader = varyings + shader.vertexShader.replace(
      "#include <begin_vertex>", "#include <begin_vertex>\nvPart = position; vSlope = normal;"
    );
    shader.fragmentShader = varyings + "uniform sampler2D aging;\n" + shader.fragmentShader.replace(
      "#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\n" + wear
    ).replace("#include <opaque_fragment>", ink + "\n#include <opaque_fragment>");
  };
  return material;
}
