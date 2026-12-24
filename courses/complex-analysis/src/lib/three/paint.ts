/** The unit sphere carrying the phase portrait of a function (stereographic projection from the north pole). */
import { colourOf } from '$lib/plane/colour';
import { fromSphere, type C } from '$lib/complex/complex';
import { gridMesh, type Paint, type Scene, type V3 } from './gl3d';
import { applyRot, type Rot } from './sphere';

/**
 * `f` repeats the paint's function in JavaScript, for machines where the shader does not compile. With `turn`,
 * the point p of the sphere shows the pattern's colour at turn · p.
 */
export function paintedSphere(scene: Scene, paint: Paint, f: (z: C) => C, turn?: Rot): void {
  const mesh = gridMesh(128, 80, (u, v) => {
    const th = 2 * Math.PI * u;
    const ph = Math.PI * v; // 0 = south pole (z = 0), π = north pole (∞)
    const p: V3 = [Math.sin(ph) * Math.cos(th), Math.sin(ph) * Math.sin(th), -Math.cos(ph)];
    return { p, c: turn ? applyRot(turn, p) : p };
  });
  mesh.normals.set(mesh.positions);
  if (scene.addPainted(mesh, 'sphere', paint)) return;
  for (let k = 0; k < mesh.positions.length; k += 3) {
    const z = fromSphere([mesh.colors[k]!, mesh.colors[k + 1]!, mesh.colors[k + 2]!]);
    mesh.colors.set(colourOf(f(Number.isFinite(z.re) ? z : { re: 1e7, im: 0 }), paint.scheme, paint.enhanced), k);
  }
  scene.addMesh(mesh);
}
