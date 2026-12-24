/**
 * The WebGL2 renderer. One Renderer owns one context and draws one model.
 *
 * Every (mesh, material) pair of a model is one batch, drawn with one instanced call: a model of 300 parts
 * built from 12 kinds of part costs 12 draw calls. Each frame writes all instance matrices into one
 * Float32Array, uploads it with a single bufferSubData, and issues the draws — no allocation.
 *
 * Two looks:
 *  - "brass": physically based metal, wood and ivory in a small photographic studio. The studio is analytic
 *    (four soft boxes, a horizon and the table), so reflections sharpen or blur with a part's roughness at no
 *    texture cost; faces turned on a lathe get the streaked highlight that turning leaves. Shadows from the key
 *    light widen with distance, and ambient occlusion from a half-size depth pass darkens the gaps between
 *    parts.
 *  - "drawing": flat paper or cyanotype fill, a heavy outline from an inverted hull, and finer ink along the
 *    feature lines the mesh builders record, with hatching on the shaded side: the engineering drawings the
 *    machines were built from.
 *
 * On a slow device the view lowers the resolution (see MachineView); below full scale the ambient occlusion
 * pass and the wide shadow filter are dropped as well.
 */
import { getMesh } from './cache.ts';
import { lookAt, multiply, perspective, mat4, ortho } from './math.ts';
import type { MaterialName, ModelDef } from './model.ts';
import type { MeshData } from './mesh.ts';
import { drawAtlas } from './glyphs.ts';
import { stats } from './stats.ts';

interface Material {
  color: [number, number, number];
  metal: number;
  rough: number;
  /** 0 lit, 1 decal (ink from the atlas). */
  kind: 0 | 1;
  /** Procedural wood grain strength. */
  grain?: number;
  /** Strength of tarnish, smudges and lathe marks on metal. */
  wear?: number;
  /** How strongly the drawing look tints it with its own colour. */
  wash?: number;
}

/** Base colours in linear RGB. */
const MATERIALS: Record<MaterialName, Material> = {
  brass: { color: [0.86, 0.57, 0.23], metal: 1, rough: 0.27, kind: 0, wear: 1 },
  darkBrass: { color: [0.56, 0.36, 0.14], metal: 1, rough: 0.36, kind: 0, wear: 1 },
  steel: { color: [0.6, 0.61, 0.63], metal: 1, rough: 0.24, kind: 0, wear: 0.7 },
  iron: { color: [0.14, 0.14, 0.15], metal: 0.75, rough: 0.5, kind: 0, wear: 0.5 },
  wood: { color: [0.17, 0.075, 0.032], metal: 0, rough: 0.4, kind: 0, grain: 1 },
  ivory: { color: [0.76, 0.69, 0.54], metal: 0, rough: 0.38, kind: 0 },
  paper: { color: [0.9, 0.86, 0.76], metal: 0, rough: 0.9, kind: 0 },
  ink: { color: [0.03, 0.03, 0.04], metal: 0, rough: 0.5, kind: 0 },
  red: { color: [0.56, 0.05, 0.03], metal: 0, rough: 0.26, kind: 0, wash: 0.42 },
  blue: { color: [0.05, 0.17, 0.46], metal: 0, rough: 0.28, kind: 0, wash: 0.42 },
  green: { color: [0.05, 0.32, 0.14], metal: 0, rough: 0.28, kind: 0, wash: 0.42 },
  glass: { color: [0.7, 0.8, 0.85], metal: 0, rough: 0.1, kind: 0 },
  decal: { color: [0.02, 0.02, 0.03], metal: 0, rough: 1, kind: 1 },
  decalLight: { color: [0.95, 0.92, 0.85], metal: 0, rough: 1, kind: 1 },
  decalRed: { color: [0.7, 0.05, 0.03], metal: 0, rough: 1, kind: 1 },
};

const VS = /* glsl */ `#version 300 es
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNor;
layout(location=2) in vec2 aUv;
layout(location=3) in vec4 aM0;
layout(location=4) in vec4 aM1;
layout(location=5) in vec4 aM2;
layout(location=6) in vec4 aM3;
layout(location=7) in vec4 aTint;
uniform mat4 uViewProj;
uniform vec3 uEye;
uniform float uOutline;
out vec3 vObj;
out vec3 vObjN;
out vec3 vPos;
out vec3 vNor;
out vec2 vUv;
out vec4 vTint;
void main() {
  mat4 m = mat4(aM0, aM1, aM2, aM3);
  vec4 wp = m * vec4(aPos, 1.0);
  vec3 n = normalize(mat3(m) * aNor);
  // Outline > 0: the inverted hull, pushed out along the normal. Outline < 0: feature lines, pulled towards the eye.
  if (uOutline > 0.0) wp.xyz += n * uOutline * length(wp.xyz - uEye);
  else if (uOutline < 0.0) wp.xyz += (wp.xyz - uEye) * uOutline;
  vObj = aPos;
  vObjN = aNor;
  vPos = wp.xyz;
  vNor = n;
  vUv = aUv;
  vTint = aTint;
  gl_Position = uViewProj * wp;
}`;

/** Depth from the light, for shadows: the same instanced layout, nothing but position. */
const DEPTH_VS = /* glsl */ `#version 300 es
layout(location=0) in vec3 aPos;
layout(location=3) in vec4 aM0;
layout(location=4) in vec4 aM1;
layout(location=5) in vec4 aM2;
layout(location=6) in vec4 aM3;
uniform mat4 uLightVP;
void main() {
  gl_Position = uLightVP * (mat4(aM0, aM1, aM2, aM3) * vec4(aPos, 1.0));
}`;
const DEPTH_FS = /* glsl */ `#version 300 es
precision mediump float;
out vec4 frag;
void main() { frag = vec4(1.0); }`;

const SHADOW_SIZE = 1536;

/** A triangle that covers the screen, for the ambient occlusion passes. */
const SCREEN_VS = /* glsl */ `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

/** Ambient occlusion from the depth prepass: how much of the hemisphere above each point is blocked nearby. */
const AO_FS = /* glsl */ `#version 300 es
precision highp float;
uniform highp sampler2D uDepth;
uniform vec4 uProj;   // proj[0], proj[5], proj[10], proj[14]
uniform vec2 uSize;
uniform float uRadius;
out vec4 frag;
vec3 at(ivec2 t) {
  t = clamp(t, ivec2(0), ivec2(uSize) - 1);
  float d = uProj.w / (texelFetch(uDepth, t, 0).r * 2.0 - 1.0 + uProj.z);
  vec2 ndc = (vec2(t) + 0.5) / uSize * 2.0 - 1.0;
  return vec3(ndc * d / uProj.xy, -d);
}
void main() {
  ivec2 t = ivec2(gl_FragCoord.xy);
  if (texelFetch(uDepth, t, 0).r >= 1.0) { frag = vec4(1.0); return; }
  vec3 p = at(t);
  // The normal from whichever neighbour is nearer in depth, so that edges do not smear.
  vec3 r = at(t + ivec2(1, 0)) - p, l = p - at(t - ivec2(1, 0));
  vec3 u = at(t + ivec2(0, 1)) - p, d = p - at(t - ivec2(0, 1));
  vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(d.z) ? u : d));
  float px = min(uRadius * uProj.y * uSize.y * 0.5 / -p.z, uSize.y * 0.18);
  float spin = float((t.x & 3) * 4 + (t.y & 3)) * 0.3927 + float((t.x ^ t.y) & 3) * 0.1;
  float sum = 0.0;
  const int N = 12;
  for (int i = 0; i < N; i++) {
    float a = (float(i) + 0.5) / float(N);
    float th = a * 6.2832 * 5.0 + spin;
    vec3 q = at(t + ivec2(vec2(cos(th), sin(th)) * max(a * px, 1.5))) - p;
    float vv = dot(q, q), vn = dot(q, n);
    float f = max(uRadius * uRadius - vv, 0.0) / (uRadius * uRadius);
    sum += f * f * max(vn / sqrt(vv + 1e-6) - 0.12, 0.0);
  }
  frag = vec4(clamp(1.0 - sum * 2.6 / float(N), 0.0, 1.0));
}`;

/** A 4 × 4 average that removes the pattern of the pass above, without crossing depth edges. */
const BLUR_FS = /* glsl */ `#version 300 es
precision highp float;
uniform highp sampler2D uDepth;
uniform sampler2D uAo;
uniform vec4 uProj;
out vec4 frag;
float lin(ivec2 t) { return uProj.w / (texelFetch(uDepth, t, 0).r * 2.0 - 1.0 + uProj.z); }
void main() {
  ivec2 t = ivec2(gl_FragCoord.xy), hi = textureSize(uAo, 0) - 1;
  float d0 = lin(t), s = 0.0, w = 0.0;
  for (int y = -2; y < 2; y++)
    for (int x = -2; x < 2; x++) {
      ivec2 q = clamp(t + ivec2(x, y), ivec2(0), hi);
      float k = max(1e-3, 1.0 - abs(lin(q) - d0) * 40.0 / d0);
      s += texelFetch(uAo, q, 0).r * k;
      w += k;
    }
  frag = vec4(s / w);
}`;

const FS = /* glsl */ `#version 300 es
precision highp float;
in vec3 vPos;
in vec3 vNor;
in vec3 vObj;
in vec3 vObjN;
in vec2 vUv;
in vec4 vTint;
uniform mat4 uLightVP;
uniform highp sampler2DShadow uShadow;
uniform highp sampler2D uShadowRaw;
uniform sampler2D uAo;
uniform int uQuality;   // 0 no shadows (drawing), 1 fast, 2 full
uniform vec2 uScreen;
uniform vec3 uBg;
uniform vec3 uFloorC;   // floor centre x, z and fade radius
uniform vec4 uScene;    // centre and radius of the machine
uniform vec3 uColor;
uniform float uMetal;
uniform float uRough;
uniform float uGrain;
uniform float uWear;
uniform float uWash;
uniform vec3 uAxis;     // the longest axis of the mesh, along which wood is cut
uniform int uKind;      // 0 lit, 1 decal, 2 floor
uniform int uLook;      // 0 brass, 1 drawing fill, 2 outline, 3 feature line
uniform vec3 uEye;
uniform vec3 uPaper;
uniform vec3 uLine;
uniform sampler2D uAtlas;
out vec4 frag;

const vec3 KEY = normalize(vec3(0.45, 1.0, 0.55));

float hash(vec3 p) {
  p = fract(p * 0.3183 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float noise(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}

// One soft box, in units of the machine's radius: how much of the reflected ray's blurred footprint it fills.
float box(float t, vec2 q, vec2 halfSize, float blur) {
  float b = blur * t;
  vec2 d = abs(q) - halfSize;
  return t <= 0.0 ? 0.0 : (1.0 - smoothstep(-b, b, d.x)) * (1.0 - smoothstep(-b, b, d.y));
}

// The studio seen from p in direction r, blurred by roughness: table, horizon, and four soft boxes.
vec3 studio(vec3 p, vec3 r, float rough) {
  float blur = 0.03 + rough * 0.75;
  // On a dark page the machine still stands on a pale table: engraving is read against bright metal.
  vec3 table = max(pow(uBg, vec3(2.2)) * 0.6, vec3(0.3, 0.3, 0.31));
  vec3 wall = mix(vec3(0.46, 0.44, 0.41), vec3(0.13, 0.13, 0.14), smoothstep(-0.02, 0.75, r.y));
  vec3 c = mix(table, wall, smoothstep(-0.06 - rough * 0.5, 0.06 + rough * 0.5, r.y));
  float t = (2.4 - p.y) / max(r.y, 1e-3);
  c += vec3(3.3, 3.15, 2.9) * box(t, (p + r * t).xz - vec2(0.35, 0.3), vec2(1.7, 0.6), blur);
  // A pale screen behind the machine, which lids and table tops reflect towards the eye.
  t = (3.2 + p.z) / max(-r.z, 1e-3);
  c += vec3(1.35, 1.3, 1.2) * box(t, (p + r * t).xy - vec2(0.5, 2.6), vec2(2.4, 1.5), blur + 0.12);
  t = (2.6 - p.z) / max(r.z, 1e-3);
  c += vec3(1.9, 1.85, 1.75) * box(t, (p + r * t).xy - vec2(-0.9, 1.1), vec2(0.75, 0.8), blur);
  t = (2.6 + p.x) / max(-r.x, 1e-3);
  c += vec3(1.35, 1.45, 1.6) * box(t, (p + r * t).yz - vec2(0.9, -0.8), vec2(0.9, 0.5), blur);
  return c;
}

vec3 aces(vec3 x) {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}

// Shadow of the key light, wider the further the blocker is from the surface.
float shadowAt(vec3 n) {
  if (uQuality == 0) return 1.0;
  vec4 lp = uLightVP * vec4(vPos + n * uScene.w * 0.004, 1.0);
  vec3 p = lp.xyz / lp.w * 0.5 + 0.5;
  if (p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0 || p.z > 1.0) return 1.0;
  float z = p.z - 0.0006;
  const float T = 1.0 / ${SHADOW_SIZE}.0;
  float s = 0.0;
  if (uQuality == 1) {
    for (int i = -1; i <= 1; i++)
      for (int j = -1; j <= 1; j++) s += texture(uShadow, vec3(p.xy + vec2(float(i), float(j)) * 1.8 * T, z));
    return s / 9.0;
  }
  float a0 = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2832;
  float blockers = 0.0, depth = 0.0;
  for (int i = 0; i < 8; i++) {
    float a = a0 + float(i) * 2.39996, r = sqrt((float(i) + 0.5) / 8.0) * 14.0 * T;
    float d = texture(uShadowRaw, p.xy + vec2(cos(a), sin(a)) * r).r;
    if (d < z) { blockers += 1.0; depth += d; }
  }
  if (blockers < 0.5) return 1.0;
  float wide = clamp((z - depth / blockers) * 150.0, 1.3, 13.0) * T;
  // A wider filter reaches further across a slanted surface: allow for it, or the surface shadows itself.
  z -= wide * mix(1.4, 0.25, max(dot(n, KEY), 0.0));
  for (int i = 0; i < 16; i++) {
    float a = a0 + float(i) * 2.39996, r = sqrt((float(i) + 0.5) / 16.0) * wide;
    s += texture(uShadow, vec3(p.xy + vec2(cos(a), sin(a)) * r, z));
  }
  return s / 16.0;
}

void main() {
  if (uLook == 2) { frag = vec4(uLine, 1.0); return; }
  if (uLook == 3) { frag = vec4(uLine, 0.62); return; }
  float ao = uQuality == 2 ? texture(uAo, gl_FragCoord.xy / uScreen).r : 1.0;
  if (uKind == 2) {
    // The table: the page colour, darkened by shadow and by the machine's own weight, fading out at the edge.
    float d = length(vPos.xz - uFloorC.xy) / uFloorC.z;
    float fade = smoothstep(1.0, 0.25, d);
    vec3 c = uBg * mix(1.0, (0.97 - 0.03 * (1.0 - d)) * mix(0.6, 1.0, shadowAt(vec3(0, 1, 0))) * mix(0.55, 1.0, ao), fade);
    frag = vec4(c, 1.0);
    return;
  }
  vec3 n = normalize(vNor);
  vec3 v = normalize(uEye - vPos);
  if (dot(n, v) < 0.0) n = -n;
  if (uKind == 1) {
    // Glyphs: sharp when magnified, smoothly averaged when small.
    float raw = texture(uAtlas, vUv).a;
    float w = max(fwidth(raw), 1e-3);
    float texels = max(length(dFdx(vUv)), length(dFdy(vUv))) * float(textureSize(uAtlas, 0).x);
    float a = mix(clamp((raw - 0.5) / w + 0.5, 0.0, 1.0), min(raw * 1.35, 1.0), smoothstep(0.6, 1.6, texels));
    if (a < 0.01) discard;
    vec3 c = uLook == 1 ? uLine : pow(uColor * mix(1.0, (0.35 + 0.65 * max(dot(n, KEY), 0.0) * shadowAt(n)) * ao, 0.75), vec3(1.0 / 2.2));
    frag = vec4(c, a);
    return;
  }
  if (uLook == 1) {
    // Drawing: flat fill, tints for highlighted parts, and hatching on the shaded side.
    float lit = dot(n, normalize(vec3(0.35, 0.8, 0.5)));
    float shade = 0.93 + 0.07 * lit;
    // Draughtsmen washed the parts that matter in colour.
    vec3 fill = mix(uPaper, pow(uColor, vec3(1.0 / 2.2)), uWash) * shade;
    fill = mix(fill, vTint.rgb, vTint.a * 0.55);
    float px = uScreen.y / 420.0;
    float line = abs(fract((gl_FragCoord.x + gl_FragCoord.y) / (5.0 * max(1.0, px))) - 0.5) * 2.0;
    fill = mix(fill, uLine, smoothstep(0.62, 0.86, line) * smoothstep(0.12, -0.35, lit) * 0.42);
    frag = vec4(fill, 1.0);
    return;
  }

  vec3 base = uColor;
  float rough = uRough;
  if (uGrain > 0.0) {
    // Wood: growth rings about an axis beside the board, stretched along its length, with fine dark pores.
    float along = dot(vObj, uAxis);
    vec3 across = vObj - uAxis * along;
    vec3 q = across + vec3(1.7, 2.9, 1.1) * (1.0 - uAxis) + 0.35 * vec3(noise(vec3(along * 0.35, across.yz)), noise(vec3(along * 0.3 + 9.0, across.xz)), 0.0);
    float ring = length(q) * 4.2 + noise(across * 1.5 + uAxis * along * 0.25) * 1.6;
    ring = fract(ring);
    ring = smoothstep(0.0, 0.7, ring) * (1.0 - smoothstep(0.86, 1.0, ring));
    vec3 pq = across * 30.0 + uAxis * along * 1.4;
    float pores = mix(noise(pq), 0.5, smoothstep(0.25, 0.8, length(fwidth(pq))));
    base *= mix(1.12, 0.8, ring) * mix(0.78, 1.14, pores);
    rough += 0.18 * (1.0 - pores);
  }
  float turned = step(0.5, vUv.x) * step(0.9, abs(vObjN.z)) * uMetal;
  if (uWear > 0.0) {
    // Handling: slow changes of tone and polish, and concentric lathe marks on turned faces.
    float slow = noise(vObj * 2.3 + 3.1), fine = noise(vObj * 9.0);
    base *= mix(1.0, 0.78 + 0.34 * slow, 0.7 * uWear);
    rough += uWear * (0.13 * (slow - 0.4) + 0.05 * (fine - 0.5));
    if (turned > 0.0) {
      float r = length(vObj.xy) * 46.0;
      float marks = noise(vec3(r, 0.5, 0.5)) - 0.5;
      base *= 1.0 + 0.16 * uWear * marks * (1.0 - smoothstep(0.3, 1.0, fwidth(r)));
    }
  }
  rough = clamp(rough, 0.08, 1.0);

  float sh = shadowAt(n);
  vec3 f0 = mix(vec3(0.04), base, uMetal);
  float nv = max(dot(n, v), 1e-3);
  vec3 p = (vPos - uScene.xyz) / uScene.w;

  // Radial direction on a turned face: the grooves scatter light along it.
  vec3 radial = vec3(0.0);
  if (turned > 0.0) {
    vec2 rd = vObj.xy / max(length(vObj.xy), 1e-4);
    vec3 dx = dFdx(vPos), dy = dFdy(vPos);
    vec2 ox = dFdx(vObj.xy), oy = dFdy(vObj.xy);
    float det = ox.x * oy.y - ox.y * oy.x;
    if (abs(det) > 1e-12) radial = (dx * (rd.x * oy.y - rd.y * oy.x) + dy * (rd.y * ox.x - rd.x * ox.y)) / det;
  }

  // Reflection of the studio; on turned faces, averaged over normals rocked along the radius.
  vec3 refl;
  if (turned > 0.0) {
    refl = vec3(0.0);
    for (int i = 0; i < 5; i++) {
      float k = (float(i) - 2.0) * 0.13;
      refl += studio(p, reflect(-v, normalize(n + radial * k)), rough * 0.7) * (i == 2 ? 0.28 : 0.18);
    }
  } else refl = studio(p, reflect(-v, n), rough);
  // Split-sum approximation of the specular lobe (Karis).
  vec4 k0 = rough * vec4(-1.0, -0.0275, -0.572, 0.022) + vec4(1.0, 0.0425, 1.04, -0.04);
  float a004 = min(k0.x * k0.x, exp2(-9.28 * nv)) * k0.x + k0.y;
  vec2 ab = vec2(-1.04, 1.04) * a004 + k0.zw;
  float occ = mix(ao, 1.0, 0.1) * mix(0.62, 1.0, sh);
  vec3 c = refl * (f0 * ab.x + ab.y) * occ * occ;

  // The key light: GGX, stretched along the grooves of a turned face.
  float nl = max(dot(n, KEY), 0.0);
  vec3 h = normalize(KEY + v);
  float nh = max(dot(n, h), 0.0);
  float al = rough * rough;
  float D;
  if (turned > 0.0) {
    float ax = max(al * 3.2, 0.12), ay = max(al, 0.02);
    vec3 tang = cross(n, radial);
    float x = dot(h, radial) / ax, y = dot(h, tang) / ay;
    float q = x * x + y * y + nh * nh;
    D = 1.0 / (3.1416 * ax * ay * q * q);
  } else {
    float q = nh * nh * (al * al - 1.0) + 1.0;
    D = al * al / (3.1416 * q * q);
  }
  vec3 F = f0 + (1.0 - f0) * pow(1.0 - max(dot(v, h), 0.0), 5.0);
  float vis = 0.25 / mix(nv * nl + 0.05, 1.0, al);
  c += F * min(D * vis, 12.0) * nl * sh * 1.5;

  // Diffuse light for everything that is not metal: key, sky and the bounce from the table.
  vec3 table = max(pow(uBg, vec3(2.2)), vec3(0.2));
  vec3 amb = mix(table * 0.3, vec3(0.44, 0.43, 0.42), n.y * 0.5 + 0.5) * ao + vec3(0.1) * max(dot(n, normalize(vec3(-0.5, 0.3, 0.8))), 0.0);
  c += base * (1.0 - uMetal) * (amb + vec3(1.05, 1.0, 0.92) * nl * sh * 1.05);

  c += vTint.rgb * vTint.a * 0.5;
  frag = vec4(pow(aces(c * 1.02), vec3(1.0 / 2.2)), 1.0);
}`;

interface GpuMesh {
  vao: WebGLVertexArrayObject;
  count: number;
  type: number;
  vbo: WebGLBuffer;
  ibo: WebGLBuffer;
  /** Feature lines: positions only, two per segment. */
  ebo: WebGLBuffer | null;
  edgeCount: number;
  axis: [number, number, number];
}

interface Batch {
  mesh: string;
  material: Material;
  nodes: number[];
  /** First instance index in the shared instance buffer. */
  first: number;
  vao: WebGLVertexArrayObject;
  count: number;
  type: number;
  /** Model-space bounding sphere of the mesh. */
  bounds: [number, number, number, number];
  axis: [number, number, number];
  edgeVao: WebGLVertexArrayObject | null;
  edgeCount: number;
}

export type Look = 'brass' | 'drawing';

export interface Palette {
  bg: [number, number, number];
  paper: [number, number, number];
  line: [number, number, number];
}

const FLOATS_PER_INSTANCE = 20;

/** A unit square in the xz plane, facing up (scaled and placed per frame). */
const FLOOR: MeshData = {
  positions: new Float32Array([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1]),
  normals: new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]),
  uvs: new Float32Array(8),
  indices: new Uint32Array([0, 3, 2, 0, 2, 1]),
  bounds: [0, 0, 0, 1.5],
};

export class Renderer {
  readonly gl: WebGL2RenderingContext;
  private prog: WebGLProgram;
  private u: Record<string, WebGLUniformLocation | null> = {};
  private meshes = new Map<string, GpuMesh>();
  private batches: Batch[] = [];
  private instanceBuf: WebGLBuffer;
  private instanceData = new Float32Array(0);
  private atlas: WebGLTexture;
  private viewProj = mat4();
  private proj = mat4();
  private view = mat4();
  private eye = new Float32Array(3);
  private model: ModelDef<never> | null = null;
  private depthProg: WebGLProgram;
  private uDepthVP: WebGLUniformLocation | null;
  private shadowTex: WebGLTexture;
  private shadowFb: WebGLFramebuffer;
  private lightVP = mat4();
  private lightView = mat4();
  private lightProj = mat4();
  /** Scene extent, measured on the first frame: centre, radius and the lowest point. */
  private extent: { cx: number; cy: number; cz: number; r: number; floor: number } | null = null;
  private floorBatch: Batch | null = null;
  private rawSampler: WebGLSampler;
  private aoProg: WebGLProgram;
  private blurProg: WebGLProgram;
  private uAoP: Record<string, WebGLUniformLocation | null> = {};
  private uBlurP: Record<string, WebGLUniformLocation | null> = {};
  /** Half-size targets for ambient occlusion: depth, raw occlusion, blurred occlusion. */
  private half: { w: number; h: number; depth: WebGLTexture; depthFb: WebGLFramebuffer; ao: WebGLTexture[]; aoFb: WebGLFramebuffer[] } | null = null;
  private emptyVao: WebGLVertexArrayObject;
  triangles = 0;

  constructor(readonly canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, premultipliedAlpha: false, powerPreference: 'default', preserveDrawingBuffer: false });
    if (!gl) throw new Error('WebGL2 is not available');
    this.gl = gl;
    this.prog = this.program(VS, FS);
    for (const name of ['uViewProj', 'uEye', 'uOutline', 'uColor', 'uMetal', 'uRough', 'uKind', 'uLook', 'uPaper', 'uLine', 'uAtlas', 'uLightVP', 'uShadow', 'uShadowRaw', 'uAo', 'uQuality', 'uScreen', 'uScene', 'uBg', 'uFloorC', 'uGrain', 'uWear', 'uWash', 'uAxis']) this.u[name] = gl.getUniformLocation(this.prog, name);
    this.depthProg = this.program(DEPTH_VS, DEPTH_FS);
    this.uDepthVP = gl.getUniformLocation(this.depthProg, 'uLightVP');
    this.aoProg = this.program(SCREEN_VS, AO_FS);
    this.blurProg = this.program(SCREEN_VS, BLUR_FS);
    for (const name of ['uDepth', 'uProj', 'uSize', 'uRadius']) this.uAoP[name] = gl.getUniformLocation(this.aoProg, name);
    for (const name of ['uDepth', 'uProj', 'uAo']) this.uBlurP[name] = gl.getUniformLocation(this.blurProg, name);
    this.emptyVao = gl.createVertexArray()!;
    // The shadow map is read two ways: compared (soft edges) and raw (how far away the blocker is).
    this.rawSampler = gl.createSampler()!;
    gl.samplerParameteri(this.rawSampler, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.samplerParameteri(this.rawSampler, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.samplerParameteri(this.rawSampler, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.samplerParameteri(this.rawSampler, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.samplerParameteri(this.rawSampler, gl.TEXTURE_COMPARE_MODE, gl.NONE);
    this.shadowTex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.shadowTex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SHADOW_SIZE, SHADOW_SIZE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    this.shadowFb = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowFb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.shadowTex, 0);
    gl.drawBuffers([gl.NONE]);
    gl.readBuffer(gl.NONE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.instanceBuf = gl.createBuffer()!;
    this.atlas = gl.createTexture()!;
    this.loadAtlas();
    const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
  }

  /** (Re)upload the glyph atlas: again once the web font has arrived, if it was drawn before. */
  loadAtlas(): void {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.atlas);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, drawAtlas());
    gl.generateMipmap(gl.TEXTURE_2D);
  }

  /** Textures and framebuffers for the ambient occlusion passes, at half the canvas size. */
  private halfTargets(w: number, h: number) {
    if (this.half && this.half.w === w && this.half.h === h) return this.half;
    const gl = this.gl;
    if (this.half) {
      gl.deleteTexture(this.half.depth);
      gl.deleteFramebuffer(this.half.depthFb);
      this.half.ao.forEach((t) => gl.deleteTexture(t));
      this.half.aoFb.forEach((f) => gl.deleteFramebuffer(f));
    }
    const tex = (format: number, filter: number) => {
      const t = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texStorage2D(gl.TEXTURE_2D, 1, format, w, h);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    };
    const depth = tex(gl.DEPTH_COMPONENT24, gl.NEAREST);
    const depthFb = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, depthFb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0);
    gl.drawBuffers([gl.NONE]);
    gl.readBuffer(gl.NONE);
    const ao = [tex(gl.R8, gl.NEAREST), tex(gl.R8, gl.LINEAR)];
    const aoFb = ao.map((t) => {
      const f = gl.createFramebuffer()!;
      gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      return f;
    });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.half = { w, h, depth, depthFb, ao, aoFb };
    return this.half;
  }

  private program(vs: string, fs: string): WebGLProgram {
    const gl = this.gl;
    const sh = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
      return s;
    };
    const p = gl.createProgram()!;
    gl.attachShader(p, sh(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p) ?? 'link');
    return p;
  }

  private upload(key: string, data: MeshData): GpuMesh {
    const gl = this.gl;
    const vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    const n = data.positions.length / 3;
    const inter = new Float32Array(n * 8);
    for (let k = 0; k < n; k++) {
      inter.set(data.positions.subarray(k * 3, k * 3 + 3), k * 8);
      inter.set(data.normals.subarray(k * 3, k * 3 + 3), k * 8 + 3);
      inter[k * 8 + 6] = data.uvs[k * 2]!;
      inter[k * 8 + 7] = data.uvs[k * 2 + 1]!;
    }
    const vbo = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, inter, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 32, 12);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 32, 24);
    const ibo = gl.createBuffer()!;
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    const small = n < 65536;
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, small ? new Uint16Array(data.indices) : data.indices, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    let ebo: WebGLBuffer | null = null;
    const edges = data.edges;
    if (edges?.length) {
      ebo = gl.createBuffer()!;
      gl.bindBuffer(gl.ARRAY_BUFFER, ebo);
      gl.bufferData(gl.ARRAY_BUFFER, edges, gl.STATIC_DRAW);
    }
    // The mesh's longest axis: the way wood is cut.
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let k = 0; k < data.positions.length; k++) {
      lo[k % 3] = Math.min(lo[k % 3]!, data.positions[k]!);
      hi[k % 3] = Math.max(hi[k % 3]!, data.positions[k]!);
    }
    const size = [0, 1, 2].map((a) => hi[a]! - lo[a]!);
    const long = size.indexOf(Math.max(...size));
    const axis: [number, number, number] = [long === 0 ? 1 : 0, long === 1 ? 1 : 0, long === 2 ? 1 : 0];
    const m: GpuMesh = { vao, count: data.indices.length, type: small ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT, vbo, ibo, ebo, edgeCount: (edges?.length ?? 0) / 3, axis };
    this.meshes.set(key, m);
    return m;
  }

  /** Prepare a model: build (or fetch cached) meshes, upload them, and group nodes into batches. */
  setModel<S>(model: ModelDef<S>): void {
    const gl = this.gl;
    this.model = model as unknown as ModelDef<never>;
    const groups = new Map<string, { mesh: string; material: MaterialName; nodes: number[] }>();
    model.nodes.forEach((node, i) => {
      for (const p of node.parts) {
        const k = `${p.mesh}|${p.material}`;
        let g = groups.get(k);
        if (!g) groups.set(k, (g = { mesh: p.mesh, material: p.material, nodes: [] }));
        g.nodes.push(i);
      }
    });
    // Opaque parts first, decals last (they sit just above surfaces).
    const list = [...groups.values()].sort((a, b) => MATERIALS[a.material].kind - MATERIALS[b.material].kind);
    let first = 0;
    this.triangles = 0;
    this.batches = list.map((g) => {
      const key = `${model.key}:${g.mesh}`;
      const build = model.meshes[g.mesh];
      if (!build) throw new Error(`${model.key}: no mesh "${g.mesh}"`);
      const data = getMesh(key, build);
      const gm = this.meshes.get(key) ?? this.upload(key, data);
      this.triangles += (gm.count / 3) * g.nodes.length;
      // A VAO per batch: the mesh's attributes plus instance attributes at this batch's offset.
      const vao = gl.createVertexArray()!;
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, gm.vbo);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 32, 12);
      gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 32, 24);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gm.ibo);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.instanceBuf);
      for (let a = 0; a < 5; a++) {
        gl.enableVertexAttribArray(3 + a);
        gl.vertexAttribPointer(3 + a, 4, gl.FLOAT, false, FLOATS_PER_INSTANCE * 4, first * FLOATS_PER_INSTANCE * 4 + a * 16);
        gl.vertexAttribDivisor(3 + a, 1);
      }
      let edgeVao: WebGLVertexArrayObject | null = null;
      if (gm.ebo && MATERIALS[g.material].kind === 0) {
        edgeVao = gl.createVertexArray()!;
        gl.bindVertexArray(edgeVao);
        gl.bindBuffer(gl.ARRAY_BUFFER, gm.ebo);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 12, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.instanceBuf);
        for (let a = 0; a < 5; a++) {
          gl.enableVertexAttribArray(3 + a);
          gl.vertexAttribPointer(3 + a, 4, gl.FLOAT, false, FLOATS_PER_INSTANCE * 4, first * FLOATS_PER_INSTANCE * 4 + a * 16);
          gl.vertexAttribDivisor(3 + a, 1);
        }
      }
      gl.bindVertexArray(null);
      const b: Batch = { mesh: key, material: MATERIALS[g.material], nodes: g.nodes, first, vao, count: gm.count, type: gm.type, bounds: data.bounds, axis: gm.axis, edgeVao, edgeCount: gm.edgeCount };
      first += g.nodes.length;
      return b;
    });
    // The floor: one more instance, a unit square scaled to the scene each frame.
    const floorKey = '__floor';
    const floorMesh = this.meshes.get(floorKey) ?? this.upload(floorKey, FLOOR);
    const fvao = gl.createVertexArray()!;
    gl.bindVertexArray(fvao);
    gl.bindBuffer(gl.ARRAY_BUFFER, floorMesh.vbo);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 32, 12);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 32, 24);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, floorMesh.ibo);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.instanceBuf);
    for (let a = 0; a < 5; a++) {
      gl.enableVertexAttribArray(3 + a);
      gl.vertexAttribPointer(3 + a, 4, gl.FLOAT, false, FLOATS_PER_INSTANCE * 4, first * FLOATS_PER_INSTANCE * 4 + a * 16);
      gl.vertexAttribDivisor(3 + a, 1);
    }
    gl.bindVertexArray(null);
    this.floorBatch = { mesh: floorKey, material: MATERIALS.paper, nodes: [], first, vao: fvao, count: floorMesh.count, type: floorMesh.type, bounds: [0, 0, 0, 1], axis: [1, 0, 0], edgeVao: null, edgeCount: 0 };
    this.extent = null;
    first += 1;
    this.instanceData = new Float32Array(first * FLOATS_PER_INSTANCE);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.instanceBuf);
    gl.bufferData(gl.ARRAY_BUFFER, this.instanceData.byteLength, gl.DYNAMIC_DRAW);
  }

  /**
   * Draw a frame. `matrices` holds 16 floats per node; `tints` 4 per node (rgb, strength).
   * `cam` gives eye and target in world space.
   */
  render(matrices: Float32Array, tints: Float32Array, eye: ArrayLike<number>, target: ArrayLike<number>, fov: number, look: Look, pal: Palette, viewId: string, scale: number): void {
    const gl = this.gl;
    const t0 = performance.now();
    const w = this.canvas.width, h = this.canvas.height;
    gl.viewport(0, 0, w, h);
    gl.clearColor(pal.bg[0], pal.bg[1], pal.bg[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (!this.model) return;
    const r = Math.hypot(eye[0]! - target[0]!, eye[1]! - target[1]!, eye[2]! - target[2]!);
    perspective(this.proj, fov, w / Math.max(1, h), Math.max(0.05, r * 0.02), r * 20);
    lookAt(this.view, eye, target);
    multiply(this.viewProj, this.proj, this.view);
    this.eye[0] = eye[0]!; this.eye[1] = eye[1]!; this.eye[2] = eye[2]!;

    // Fill the instance buffer: matrix then tint, batch by batch.
    const data = this.instanceData;
    let o = 0, instances = 0;
    for (const b of this.batches) {
      for (const i of b.nodes) {
        // A plain loop: subarray() would allocate a view per instance per frame.
        for (let k = 0, src = i * 16; k < 16; k++) data[o + k] = matrices[src + k]!;
        data[o + 16] = tints[i * 4]!;
        data[o + 17] = tints[i * 4 + 1]!;
        data[o + 18] = tints[i * 4 + 2]!;
        data[o + 19] = tints[i * 4 + 3]!;
        o += FLOATS_PER_INSTANCE;
        instances++;
      }
    }
    if (!this.extent) this.measure(matrices);
    const ex = this.extent!;
    // Floor instance: a square of side 6r under the scene.
    const fs = ex.r * 3;
    data.fill(0, o, o + FLOATS_PER_INSTANCE);
    data[o] = fs; data[o + 5] = 1; data[o + 10] = fs; data[o + 15] = 1;
    data[o + 12] = ex.cx; data[o + 13] = ex.floor; data[o + 14] = ex.cz;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.instanceBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, data);

    let calls = 0;
    const lit = look === 'brass';
    // Full quality only at full resolution: a view that has had to shed pixels sheds the extra passes too.
    const quality = !lit ? 0 : scale < 1 ? 1 : 2;
    const half = quality === 2 ? this.halfTargets(Math.max(1, w >> 1), Math.max(1, h >> 1)) : null;
    if (lit) {
      // Depth from the light into the shadow map (opaque parts only).
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowFb);
      gl.viewport(0, 0, SHADOW_SIZE, SHADOW_SIZE);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(this.depthProg);
      gl.uniformMatrix4fv(this.uDepthVP, false, this.lightVP);
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(2, 3);
      gl.disable(gl.CULL_FACE);
      for (const b of this.batches) {
        if (b.material.kind !== 0) continue;
        gl.bindVertexArray(b.vao);
        gl.drawElementsInstanced(gl.TRIANGLES, b.count, b.type, 0, b.nodes.length);
        calls++;
      }
      gl.enable(gl.CULL_FACE);
      gl.disable(gl.POLYGON_OFFSET_FILL);
      if (half) calls += this.occlusion(half, ex.r);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, w, h);
    }

    gl.useProgram(this.prog);
    gl.uniformMatrix4fv(this.u.uLightVP!, false, this.lightVP);
    gl.uniform1i(this.u.uQuality!, quality);
    gl.uniform2f(this.u.uScreen!, w, h);
    gl.uniform4f(this.u.uScene!, ex.cx, ex.cy, ex.cz, ex.r);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.shadowTex);
    gl.uniform1i(this.u.uShadow!, 1);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, this.shadowTex);
    gl.bindSampler(2, this.rawSampler);
    gl.uniform1i(this.u.uShadowRaw!, 2);
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D, half ? half.ao[1]! : null);
    gl.uniform1i(this.u.uAo!, 3);
    gl.uniform3f(this.u.uBg!, pal.bg[0], pal.bg[1], pal.bg[2]);
    gl.uniform3f(this.u.uFloorC!, ex.cx, ex.cz, fs);
    gl.uniformMatrix4fv(this.u.uViewProj!, false, this.viewProj);
    gl.uniform3fv(this.u.uEye!, this.eye);
    gl.uniform3f(this.u.uPaper!, pal.paper[0], pal.paper[1], pal.paper[2]);
    gl.uniform3f(this.u.uLine!, pal.line[0], pal.line[1], pal.line[2]);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.atlas);
    gl.uniform1i(this.u.uAtlas!, 0);
    const pass = (lookId: number, outline: number, kind: 0 | 1) => {
      gl.uniform1i(this.u.uLook!, lookId);
      gl.uniform1f(this.u.uOutline!, outline);
      for (const b of this.batches) {
        if (b.material.kind !== kind) continue;
        if (lookId === 3) {
          if (!b.edgeVao) continue;
          gl.bindVertexArray(b.edgeVao);
          gl.drawArraysInstanced(gl.LINES, 0, b.edgeCount, b.nodes.length);
          calls++;
          continue;
        }
        gl.uniform3fv(this.u.uColor!, b.material.color);
        gl.uniform1f(this.u.uMetal!, b.material.metal);
        gl.uniform1f(this.u.uRough!, b.material.rough);
        gl.uniform1i(this.u.uKind!, b.material.kind);
        gl.uniform1f(this.u.uGrain!, b.material.grain ?? 0);
        gl.uniform1f(this.u.uWear!, b.material.wear ?? 0);
        gl.uniform1f(this.u.uWash!, b.material.wash ?? 0);
        gl.uniform3fv(this.u.uAxis!, b.axis);
        gl.bindVertexArray(b.vao);
        gl.drawElementsInstanced(gl.TRIANGLES, b.count, b.type, 0, b.nodes.length);
        calls++;
      }
    };
    if (look === 'drawing') {
      gl.cullFace(gl.FRONT);
      pass(2, 0.0022, 0);
      gl.cullFace(gl.BACK);
      pass(1, 0, 0);
      this.blend(true);
      pass(3, -0.0012, 0);
      pass(1, 0, 1);
      this.blend(false);
    } else {
      gl.cullFace(gl.BACK);
      pass(0, 0, 0);
      this.blend(true);
      pass(0, 0, 1);
      this.blend(false);
      // The floor last: it is behind everything, and only covers the background.
      const fb = this.floorBatch!;
      gl.uniform1i(this.u.uKind!, 2);
      gl.bindVertexArray(fb.vao);
      gl.drawElementsInstanced(gl.TRIANGLES, fb.count, fb.type, 0, 1);
      calls++;
    }
    gl.bindSampler(2, null);
    gl.bindVertexArray(null);
    const v = (stats.views[viewId] ??= { drawCalls: 0, instances: 0, triangles: 0, frames: 0, cpuMs: 0, scale: 1 });
    v.drawCalls = calls;
    v.instances = instances;
    v.triangles = this.triangles;
    v.frames++;
    v.cpuMs = performance.now() - t0;
    v.scale = scale;
  }

  /** Decals and fine lines are blended over the parts they lie on, and leave the depth buffer alone. */
  private blend(on: boolean): void {
    const gl = this.gl;
    if (on) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    } else gl.disable(gl.BLEND);
    gl.depthMask(!on);
  }

  /** Depth at half size, then ambient occlusion and its blur. Returns the number of draw calls. */
  private occlusion(half: NonNullable<Renderer['half']>, radius: number): number {
    const gl = this.gl;
    let calls = 3;
    gl.viewport(0, 0, half.w, half.h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, half.depthFb);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(this.uDepthVP, false, this.viewProj);
    for (const b of this.batches) {
      if (b.material.kind !== 0) continue;
      gl.bindVertexArray(b.vao);
      gl.drawElementsInstanced(gl.TRIANGLES, b.count, b.type, 0, b.nodes.length);
      calls++;
    }
    const fb = this.floorBatch!;
    gl.bindVertexArray(fb.vao);
    gl.drawElementsInstanced(gl.TRIANGLES, fb.count, fb.type, 0, 1);
    gl.disable(gl.DEPTH_TEST);
    gl.bindVertexArray(this.emptyVao);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, half.depth);
    gl.bindFramebuffer(gl.FRAMEBUFFER, half.aoFb[0]!);
    gl.useProgram(this.aoProg);
    gl.uniform1i(this.uAoP.uDepth!, 0);
    gl.uniform4f(this.uAoP.uProj!, this.proj[0]!, this.proj[5]!, this.proj[10]!, this.proj[14]!);
    gl.uniform2f(this.uAoP.uSize!, half.w, half.h);
    gl.uniform1f(this.uAoP.uRadius!, radius * 0.11);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, half.aoFb[1]!);
    gl.useProgram(this.blurProg);
    gl.uniform1i(this.uBlurP.uDepth!, 0);
    gl.uniform4f(this.uBlurP.uProj!, this.proj[0]!, this.proj[5]!, this.proj[10]!, this.proj[14]!);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, half.ao[0]!);
    gl.uniform1i(this.uBlurP.uAo!, 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.DEPTH_TEST);
    return calls;
  }

  /** Measure the scene (bounding spheres of every part as posed now) and aim the shadow camera at it. */
  private measure(matrices: Float32Array): void {
    let lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (const b of this.batches) {
      const [bx, by, bz, br] = b.bounds;
      for (const i of b.nodes) {
        const o = i * 16;
        const sc = Math.hypot(matrices[o]!, matrices[o + 1]!, matrices[o + 2]!);
        if (sc < 1e-6) continue;
        const x = matrices[o]! * bx + matrices[o + 4]! * by + matrices[o + 8]! * bz + matrices[o + 12]!;
        const y = matrices[o + 1]! * bx + matrices[o + 5]! * by + matrices[o + 9]! * bz + matrices[o + 13]!;
        const z = matrices[o + 2]! * bx + matrices[o + 6]! * by + matrices[o + 10]! * bz + matrices[o + 14]!;
        const r = br * sc;
        lo = [Math.min(lo[0]!, x - r), Math.min(lo[1]!, y - r), Math.min(lo[2]!, z - r)];
        hi = [Math.max(hi[0]!, x + r), Math.max(hi[1]!, y + r), Math.max(hi[2]!, z + r)];
      }
    }
    if (!Number.isFinite(lo[0]!)) lo = hi = [0, 0, 0];
    const cx = (lo[0]! + hi[0]!) / 2, cy = (lo[1]! + hi[1]!) / 2, cz = (lo[2]! + hi[2]!) / 2;
    const r = Math.max(0.5, Math.hypot(hi[0]! - lo[0]!, hi[1]! - lo[1]!, hi[2]! - lo[2]!) / 2);
    // Bounding spheres overestimate; nudge the floor a little below the lowest true extent.
    this.extent = { cx, cy, cz, r, floor: this.lowest(matrices) - 0.02 };
    const L = [0.45, 1.0, 0.55], ll = Math.hypot(L[0]!, L[1]!, L[2]!);
    const eye = [cx + (L[0]! / ll) * r * 3, cy + (L[1]! / ll) * r * 3, cz + (L[2]! / ll) * r * 3];
    lookAt(this.lightView, eye, [cx, cy, cz]);
    ortho(this.lightProj, -r * 1.15, r * 1.15, -r * 1.15, r * 1.15, r * 0.5, r * 6);
    multiply(this.lightVP, this.lightProj, this.lightView);
  }

  /** Lowest y of any vertex as posed now (meshes are cached on the CPU, so this is exact). */
  private lowest(matrices: Float32Array): number {
    let min = Infinity;
    if (!this.model) return 0;
    const model = this.model;
    model.nodes.forEach((node, i) => {
      const o = i * 16;
      for (const p of node.parts) {
        const build = model.meshes[p.mesh];
        if (!build) continue;
        const mesh = getMesh(`${model.key}:${p.mesh}`, build);
        const pos = mesh.positions;
        for (let k = 0; k < pos.length; k += 3) {
          const y = matrices[o + 1]! * pos[k]! + matrices[o + 5]! * pos[k + 1]! + matrices[o + 9]! * pos[k + 2]! + matrices[o + 13]!;
          if (y < min) min = y;
        }
      }
    });
    return Number.isFinite(min) ? min : 0;
  }

  /** The view-projection matrix of the last frame (for projecting labels and picking). */
  get lastViewProj(): Float32Array {
    return this.viewProj;
  }

  dispose(): void {
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}

/** Parse a CSS colour (#rgb, #rrggbb or rgb()) into linear-ish 0–1 floats for clear colours. */
export function cssColor(c: string, fallback: [number, number, number]): [number, number, number] {
  c = c.trim();
  let m = /^#([0-9a-f]{6})$/i.exec(c);
  if (m) {
    const n = parseInt(m[1]!, 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }
  m = /^#([0-9a-f]{3})$/i.exec(c);
  if (m) return [...m[1]!].map((h) => parseInt(h + h, 16) / 255) as [number, number, number];
  const r = /rgba?\(([^)]+)\)/.exec(c);
  if (r) {
    const [a, b, d] = r[1]!.split(/[ ,]+/).map(Number);
    return [a! / 255, b! / 255, d! / 255];
  }
  return fallback;
}
