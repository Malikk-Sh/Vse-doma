import * as T from 'three';
// Sun only. Leave point-light and depth sampling code untouched. Keep the
// existing single PCF pass. Shadow intensity reaches zero BEFORE the PCF
// kernel touches the clamp-to-edge border of the texture.
const pars = T.ShaderChunk.shadowmap_pars_fragment;
const tail = 'return mix( 1.0, shadow, shadowIntensity );';
if (!pars.includes(tail)) throw new Error('Review directional shadow shader after Three.js upgrade');
T.ShaderChunk.shadowmap_pars_fragment = pars.replace(
  tail,
  `
 vec2 rim=abs(shadowCoord.xy - 0.5);
 float penumbra = 1.0 - smoothstep(0.38,0.492,max(rim.x,rim.y));
 #ifdef SHADOW_BOUNDS
    return (abs(max(rim.x,rim.y)-0.49)<0.003) ? 0. : mix(1., shadow, shadowIntensity*penumbra);
 #else
    return mix(1., shadow, shadowIntensity*penumbra);
 #endif
`,
);
const dir = new T.Vector3(),
  right = new T.Vector3(),
  up = new T.Vector3(),
  vertical = new T.Vector3(0, 1, 0);
export function steadyShadow(sun) {
  const target = sun.target.position,
    c = sun.shadow.camera;
  dir.subVectors(sun.position, target).normalize();
  right.crossVectors(vertical, dir).normalize();
  up.crossVectors(dir, right);
  for (const axis of [right, up]) {
    const pitch =
      axis === right ? (c.right - c.left) / sun.shadow.mapSize.x : (c.top - c.bottom) / sun.shadow.mapSize.y;
    const u = axis.dot(target);
    target.addScaledVector(axis, Math.round(u / pitch) * pitch - u);
  }
  sun.position.copy(target).addScaledVector(dir, 20);
}
