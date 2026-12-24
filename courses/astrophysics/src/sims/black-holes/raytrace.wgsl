// Chapter 19 flagship: Schwarzschild ray tracer, one table look-up per ray.
//
// Units: r_s = 2GM/c² = 1, c = 1. Photon sphere at r = 1.5, ISCO at r = 3.
// A ray lies in the plane of the hole, the camera and the line of sight, and its shape u(φ) = 1/r depends only
// on the angle ψ between the line of sight and the direction to the hole. raytable.ts integrates the geodesics
// for about a thousand values of ψ; here each ray looks up where it crosses the disk and which way it escapes.

struct U {
  eye: vec4f,    // xyz camera position, w = tan(fov/2)
  right: vec4f,  // xyz, w = aspect
  up: vec4f,     // xyz, w = time (s)
  fwd: vec4f,    // xyz, w = samples per pixel
  prm: vec4f,    // x = ψ_c (angular radius of the shadow), y = T_peak (K), z = image height (px), w = -
  disk: vec4f,   // x = r_in, y = r_out, z = flux normalisation, w = camera distance
  src: vec4f,    // xyz background-galaxy direction, w = on
  flags: vec4f,  // lensing, disk, doppler, grav. redshift
  flags2: vec4f, // grid sky, stars, -, -
};

@group(0) @binding(0) var<uniform> u: U;
@group(0) @binding(1) var<storage, read> bb: array<vec4f>; // 256-entry blackbody chroma LUT, log T ∈ [1e3, 4e4] K
@group(0) @binding(2) var rays: texture_2d<f32>;           // u(ψ, φ/φ_end); last row = φ_end (raytable.ts)

const PI = 3.14159265;

struct VO { @builtin(position) pos: vec4f, @location(0) ndc: vec2f };

@vertex fn vs(@builtin(vertex_index) i: u32) -> VO {
  var p = array<vec2f, 3>(vec2f(-1.0, -1.0), vec2f(3.0, -1.0), vec2f(-1.0, 3.0));
  var o: VO;
  o.pos = vec4f(p[i], 0.0, 1.0);
  o.ndc = p[i];
  return o;
}

// ---------- noise ----------
fn hash3(p: vec3f) -> f32 {
  var q = fract(p * 0.3183099 + vec3f(0.11, 0.23, 0.37));
  q *= 17.0;
  return fract(q.x * q.y * q.z * (q.x + q.y + q.z));
}
fn vnoise(x: vec3f) -> f32 {
  let i = floor(x);
  let f = fract(x);
  let w = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash3(i), hash3(i + vec3f(1, 0, 0)), w.x), mix(hash3(i + vec3f(0, 1, 0)), hash3(i + vec3f(1, 1, 0)), w.x), w.y),
    mix(mix(hash3(i + vec3f(0, 0, 1)), hash3(i + vec3f(1, 0, 1)), w.x), mix(hash3(i + vec3f(0, 1, 1)), hash3(i + vec3f(1, 1, 1)), w.x), w.y),
    w.z);
}
fn fbm(x: vec3f) -> f32 {
  var s = 0.0; var a = 0.5; var p = x;
  for (var i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + vec3f(1.7, 9.2, 3.1); a *= 0.5; }
  return s;
}

// ---------- colour ----------
fn bbColor(T: f32) -> vec3f {
  let t = clamp((log(T) - 6.9077553) / (10.596635 - 6.9077553), 0.0, 1.0) * 255.0;
  let i = u32(floor(t));
  let j = min(i + 1u, 255u);
  return mix(bb[i].rgb, bb[j].rgb, fract(t));
}

// ---------- background sky ----------
// Stars are points, so each one is drawn as a ~1-pixel spot *in the image*, whatever the lensing does
// to the sky behind it. J = (∂d/∂x, ∂d/∂y) is the screen-space Jacobian of the escaped direction
// (from the neighbouring pixels' rays); solving J·δ = Δ gives the star's offset δ in pixels. Its brightness is multiplied
// by the lensing magnification μ = (unlensed pixel solid angle) / |∂d/∂x × ∂d/∂y|.
struct Foot { jx: vec3f, jy: vec3f, gram: vec3f, idet: f32, mu: f32 };

fn starLayer(d: vec3f, s: f32, ft: Foot) -> vec3f {
  let q = d * s;
  let cell = floor(q);
  let h = hash3(cell);
  if (h < 0.93) { return vec3f(0.0); }
  let jit = vec3f(hash3(cell + 1.7), hash3(cell + 3.1), hash3(cell + 5.3)) - 0.5;
  let c = normalize(cell + 0.5 + jit * 0.6);
  let dl = c - d;
  // least-squares pixel offset: (JᵀJ) δ = Jᵀ Δ
  let rx = dot(ft.jx, dl);
  let ry = dot(ft.jy, dl);
  let a = (ft.gram.z * rx - ft.gram.y * ry) * ft.idet;
  let b = (ft.gram.x * ry - ft.gram.y * rx) * ft.idet;
  let w = exp(-(a * a + b * b) * 1.1);
  let br = pow((h - 0.93) / 0.07, 9.0) * 7.0 + 0.015; // many faint, few bright
  let T = 2800.0 + 22000.0 * pow(hash3(cell + 9.1), 3.0);
  return bbColor(T) * br * w * ft.mu;
}

fn sky(d: vec3f, ft: Foot) -> vec3f {
  if (u.flags2.x > 0.5) {
    // latitude/longitude grid: makes the lensing map obvious
    let phi = atan2(d.y, d.x) / (PI / 12.0);
    let th = acos(clamp(d.z, -1.0, 1.0)) / (PI / 12.0);
    let chk = (i32(floor(phi)) + i32(floor(th))) & 1;
    var c = select(vec3f(0.05, 0.07, 0.12), vec3f(0.10, 0.12, 0.20), chk == 1);
    if (d.z > 0.0) { c *= vec3f(1.3, 0.8, 0.6); }
    let lw = min(abs(fract(phi + 0.5) - 0.5), abs(fract(th + 0.5) - 0.5));
    c += vec3f(0.45, 0.6, 0.9) * (1.0 - smoothstep(0.02, 0.06, lw));
    return c;
  }
  var c = vec3f(0.0);
  if (u.flags2.y > 0.5) {
    let band = exp(-pow(dot(d, normalize(vec3f(0.35, -0.45, 0.82))), 2.0) * 7.0);
    let n1 = fbm(d * 3.0);
    let n2 = fbm(d * 7.0 + 4.0);
    c += (vec3f(0.42, 0.20, 0.55) * n1 * n1 * 1.4 + vec3f(0.10, 0.22, 0.40) * n2 * n2) * band * 0.075;
    c += vec3f(0.0008, 0.001, 0.002);
    // fade the point stars where one pixel covers several star cells (near the shadow edge)
    let fp = max(length(ft.jx), length(ft.jy));
    c += starLayer(d, 70.0, ft) * (1.0 - smoothstep(1.0, 3.0, fp * 70.0));
    c += starLayer(d, 160.0, ft) * 0.55 * (1.0 - smoothstep(1.0, 3.0, fp * 160.0));
    var fz = ft;                                                 // the third layer is rotated (d.zxy): rotate J too
    fz.jx = ft.jx.zxy; fz.jy = ft.jy.zxy;
    c += starLayer(d.zxy, 330.0, fz) * 0.25 * (1.0 - smoothstep(1.0, 3.0, fp * 330.0));
  }
  if (u.src.w > 0.5) {
    // a background galaxy exactly behind the hole → Einstein ring
    let k = dot(d, u.src.xyz);
    c += vec3f(1.0, 0.82, 0.62) * exp((k - 1.0) * 6000.0) * 5.0 + vec3f(0.55, 0.5, 0.95) * exp((k - 1.0) * 700.0) * 0.8;
  }
  return c;
}

// ---------- accretion disk ----------
fn flowTex(r: f32, phi: f32, om: f32) -> f32 {
  // two-phase flow noise: each layer is advected differentially (Kepler shear) and
  // periodically reset, cross-faded so the reset is invisible.
  let P = 8.0;
  let t = u.up.w;
  let f1 = fract(t / P);
  let f2 = fract(t / P + 0.5);
  let w1 = 1.0 - abs(2.0 * f1 - 1.0);
  let lr = log(r) * 13.0;
  let a1 = phi - om * f1 * P * 14.0;
  let a2 = phi - om * f2 * P * 14.0;
  let n1 = fbm(vec3f(cos(a1) * 2.2, sin(a1) * 2.2, lr));
  let n2 = fbm(vec3f(cos(a2) * 2.2, sin(a2) * 2.2, lr) + 13.7);
  return mix(n2, n1, w1);
}

fn diskEmit(pc: vec3f, lam: f32) -> vec4f {
  let r = length(pc.xy);
  let rin = u.disk.x;
  let rout = u.disk.y;
  if (r < rin || r > rout) { return vec4f(0.0); }
  // Novikov–Thorne-like flux F ∝ r⁻³ (1 − √(r_in/r)),  T ∝ F^{1/4}
  let F = max((1.0 - sqrt(rin / r)) / (r * r * r), 0.0) / u.disk.z;
  let T = u.prm.y * pow(F, 0.25);
  let om = sqrt(0.5 / (r * r * r)); // Kepler Ω = √(GM/r³), GM = 1/2
  var g = 1.0;
  if (u.flags.w > 0.5) { g *= sqrt(1.0 - 1.0 / r) / sqrt(1.0 - 1.0 / u.disk.w); }
  if (u.flags.z > 0.5) { g *= sqrt((1.0 - 1.5 / r) / (1.0 - 1.0 / r)) / (1.0 - om * lam); }
  let Tobs = g * T;
  let I = pow(Tobs / u.prm.y, 4.0); // bolometric: I_obs = g⁴ I_emit
  let tex = flowTex(r, atan2(pc.y, pc.x), om);
  let a = clamp(smoothstep(rout, rout * 0.6, r) * smoothstep(rin, rin * 1.03, r) * (0.35 + 0.9 * tex), 0.0, 0.97);
  // fine filaments, sheared along the orbit, on top of the broad clumps
  let glow = 0.12 + 2.4 * tex * tex * tex;
  return vec4f(bbColor(Tobs) * I * glow * a, a);
}

// ---------- geodesics, by table ----------
struct Ray {
  e1: vec3f, e2: vec3f, // orthonormal basis of the ray's plane: e1 towards the camera, e2 the way it sets off
  col: f32,             // column of the table
  psi: f32,             // angle from the hole's direction
  end: f32,             // φ swept when it reaches infinity or the horizon
  escapes: bool,
};

fn column(psi: f32) -> f32 {
  let c = u.prm.x;
  let n = f32(textureDimensions(rays).x / 2u) - 1.0;
  if (psi < c) { return n * (1.0 - pow(1.0 - psi / c, 1.0 / 3.0)); }
  return n + 1.0 + n * pow((psi - c) / (PI - c), 1.0 / 3.0);
}

fn cell(c: f32, row: f32) -> f32 {
  // bilinear, by hand (r32float textures are not filterable everywhere)
  let i = vec2i(vec2f(c, row));
  let f = vec2f(c, row) - vec2f(i);
  let a = textureLoad(rays, i, 0).r;
  let b = textureLoad(rays, i + vec2i(1, 0), 0).r;
  if (f.y == 0.0) { return mix(a, b, f.x); }
  let d = textureLoad(rays, i + vec2i(0, 1), 0).r;
  let e = textureLoad(rays, i + vec2i(1, 1), 0).r;
  return mix(mix(a, b, f.x), mix(d, e, f.x), f.y);
}

fn castRay(n: vec3f) -> Ray {
  var o: Ray;
  o.e1 = u.eye.xyz / u.disk.w;
  let c = dot(n, o.e1);
  let t = n - c * o.e1;
  let s = length(t);
  o.e2 = t / max(s, 1e-7);
  let psi = atan2(s, -c);
  o.psi = psi;
  if (u.flags.x > 0.5) {
    o.col = column(psi);
    o.escapes = psi >= u.prm.x;
    // keep the interpolation on one side of the shadow's edge
    let W = f32(textureDimensions(rays).x);
    o.col = select(min(o.col, W * 0.5 - 1.001), clamp(o.col, W * 0.5, W - 1.001), o.escapes);
    o.end = cell(o.col, f32(textureDimensions(rays).y) - 1.0);
  } else {
    // flat space: straight lines, stopped by the horizon
    let b = u.disk.w * s;
    o.escapes = b > 1.0 || c > 0.0;
    o.end = PI - psi;
    if (!o.escapes) { o.end = asin(b) - psi; } // sin(ψ + φ) = b u
    o.col = b;
  }
  return o;
}

/// 1/r after sweeping an angle φ.
fn uAt(r: Ray, phi: f32) -> f32 {
  if (u.flags.x > 0.5) { return cell(r.col, phi / r.end * (f32(textureDimensions(rays).y) - 2.0)); }
  return sin(r.psi + phi) / r.col;
}

fn exitDir(r: Ray) -> vec3f { return cos(r.end) * r.e1 + sin(r.end) * r.e2; }

fn lineOfSight(ndc: vec2f) -> vec3f {
  return normalize(u.fwd.xyz + ndc.x * u.eye.w * u.right.w * u.right.xyz + ndc.y * u.eye.w * u.up.xyz);
}

@fragment fn fs(in: VO) -> @location(0) vec4f {
  let px = 2.0 / u.prm.z;                      // one pixel, in units of ndc.y
  let dx = vec2f(px / u.right.w, 0.0);
  let dy = vec2f(0.0, px);
  let alpha = sqrt(1.0 - 1.0 / u.disk.w);
  let spp = i32(u.fwd.w);
  // Rotated-grid sample positions: every sample has its own row and column.
  var grid = array<vec2f, 4>(vec2f(-0.125, -0.375), vec2f(0.375, -0.125), vec2f(0.125, 0.375), vec2f(-0.375, 0.125));

  var col = vec3f(0.0);
  var through = 0.0; // share of the pixel's light that comes from the sky
  var out: vec3f;
  for (var k = 0; k < spp; k++) {
    let o = select(grid[k % 4], vec2f(0.0), spp == 1);
    let n = lineOfSight(in.ndc + o.x * dx + o.y * dy);
    let ray = castRay(n);
    var trans = 1.0;
    if (u.flags.y > 0.5) {
      // The ray's plane meets the disk's plane where z = 0: at φ₀, and every half turn after it.
      var phi = atan2(-ray.e1.z, ray.e2.z);
      if (phi < 0.0) { phi += PI; }
      let lam = -cross(u.eye.xyz, n).z / alpha; // the photon's L_z/E, for light travelling towards the camera
      for (var c = 0; c < 4 && phi < ray.end && trans > 0.02; c++) {
        let e = diskEmit((cos(phi) * ray.e1 + sin(phi) * ray.e2) / max(uAt(ray, phi), 1e-4), lam);
        col += trans * e.rgb;
        trans *= 1.0 - e.a;
        phi += PI;
      }
    }
    if (ray.escapes) { through += trans; out = exitDir(ray); }
  }
  col /= f32(spp);
  through /= f32(spp);

  if (through > 0.002) {
    let n = lineOfSight(in.ndc);
    let nx = lineOfSight(in.ndc + dx);
    let ny = lineOfSight(in.ndc + dy);
    let r0 = castRay(n);
    let d = select(out, exitDir(r0), r0.escapes);
    var ft: Foot;
    ft.jx = exitDir(castRay(nx)) - d;
    ft.jy = exitDir(castRay(ny)) - d;
    ft.gram = vec3f(dot(ft.jx, ft.jx), dot(ft.jx, ft.jy), dot(ft.jy, ft.jy));
    ft.idet = 1.0 / max(ft.gram.x * ft.gram.z - ft.gram.y * ft.gram.y, 1e-24);
    ft.mu = clamp(length(cross(nx - n, ny - n)) / max(length(cross(ft.jx, ft.jy)), 1e-12), 0.0, 25.0);
    col += through * sky(d, ft);
  }
  return vec4f(col, 1.0);
}
