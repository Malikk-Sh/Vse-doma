import * as T from 'three';
import { paintModel } from './paint.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const ink = 0x20243d,
  black = 0x191b32,
  milk = 0xfff1d4,
  red = 0xff4430,
  gold = 0xffbd30;
const materials = new Map();
export function mat(color) {
  if (typeof color === 'object') return color;
  if (!materials.has(color)) materials.set(color, new T.MeshLambertMaterial({ color }));
  return materials.get(color);
}
function put(p, o, x, y, z) {
  p.add(o);
  o.position.set(x, y, z);
  return o;
}
export function group(p, x = 0, y = 0, z = 0) {
  return put(p, new T.Group(), x, y, z);
}
export function shape(p, g, c, x = 0, y = 0, z = 0) {
  const o = put(p, new T.Mesh(g, mat(c)), x, y, z);
  o.castShadow = true;
  o.receiveShadow = true;
  return o;
}
const sphere = new T.SphereGeometry(1, 10, 7),
  cube = new T.BoxGeometry();
export function ell(p, c, x, y, z, w, h, d) {
  const b = shape(p, sphere, c, x, y, z);
  b.scale.set(w / 2, h / 2, d / 2);
  return b;
}
export function box(p, c, x, y, z, w, h, d, r = 0) {
  if (r) return shape(p, new RoundedBoxGeometry(w, h, d, 1, r), c, x, y, z);
  const b = shape(p, cube, c, x, y, z);
  b.scale.set(w, h, d);
  return b;
}
export function cyl(p, c, x, y, z, top, bottom, h, n = 12) {
  return shape(p, new T.CylinderGeometry(top, bottom, h, n), c, x, y, z);
}
export function ring(p, c, x, y, z, r, thick, arc = Math.PI * 2) {
  return shape(p, new T.TorusGeometry(r, thick, 7, 28, arc), c, x, y, z);
}
export function tube(p, c, points, r, n = 10) {
  const curve = new T.CatmullRomCurve3(points.map((x) => new T.Vector3(...x)));
  return shape(p, new T.TubeGeometry(curve, n, r, 7, false), c);
}
export function prism(p, c, pts, x, y, z, depth, bevel = 0.02) {
  const path = new T.Shape(pts.map(([u, v]) => new T.Vector2(u, v)));
  const geo = new T.ExtrudeGeometry(path, {
    depth,
    bevelEnabled: !!bevel,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
  });
  return shape(p, geo, c, x, y, z - depth / 2);
}
const packed = new T.MeshLambertMaterial({ vertexColors: true, map: paintModel(), flatShading: true });
// Bake only non-moving, solid-colour parts into a single draw call per joint.
export function bake(root) {
  const positions = [],
    normals = [],
    colors = [],
    uvs = [],
    indices = [];
  root.updateWorldMatrix(true, true);
  const inv = root.matrixWorld.clone().invert(),
    pos = new T.Vector3(),
    norm = new T.Vector3();
  root.traverse((m) => {
    if (!m.isMesh) return;
    const transform = new T.Matrix4().multiplyMatrices(inv, m.matrixWorld);
    const normal = new T.Matrix3().getNormalMatrix(transform);
    const {
      index,
      attributes: { position: p, normal: n, color: t },
    } = m.geometry;
    const c = m.material.color;
    // Keep an indexed source indexed. A shared vertex gets its transform
    // and brush UV once. Hard edges and material seams remain separate.
    const first = positions.length / 3;
    if (index) {
      for (let i = 0; i < index.count; i++) indices.push(first + index.getX(i));
    } else {
      for (let i = 0; i < p.count; i++) indices.push(first + i);
    }
    for (let k = 0; k < p.count; k++) {
      pos.fromBufferAttribute(p, k).applyMatrix4(transform);
      norm.fromBufferAttribute(n, k).applyNormalMatrix(normal);
      positions.push(pos.x, pos.y, pos.z);
      uvs.push((pos.x + pos.z * 0.19) * 0.38, (pos.y - pos.z * 0.83) * 0.39);
      normals.push(norm.x, norm.y, norm.z);
      if (t) colors.push(t.getX(k), t.getY(k), t.getZ(k));
      else colors.push(c.r, c.g, c.b);
    }
  });
  const g = new T.BufferGeometry();
  for (const [name, arr] of [
    ['position', positions],
    ['normal', normals],
    ['color', colors],
  ]) {
    g.setAttribute(name, new T.Float32BufferAttribute(arr, 3));
  }
  g.setIndex(indices);
  g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
  root.clear();
  shape(root, g, packed);
  return root;
}
const shadowMat = new T.MeshBasicMaterial({
  transparent: true,
  opacity: 0.39,
  color: 0x221f35,
  depthWrite: false,
});
export function shade(p, w, d, y = 0.018) {
  const s = shape(p, new T.CircleGeometry(1, 24), shadowMat, 0, y, 0);
  s.scale.set(w / 2, d / 2, 1);
  s.rotation.x = -Math.PI / 2;
  s.castShadow = s.receiveShadow = false;
  return s;
}

// A small billboard in front of each light avoids a full-screen bloom pass.
let glowMap;
export function glow(parent, x, y, z, width) {
  if (!glowMap) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,244,181,0.82)');
    g.addColorStop(0.21, 'rgba(255,183,71,0.38)');
    g.addColorStop(0.57, 'rgba(239,128,49,0.13)');
    g.addColorStop(1, 'rgba(246,108,38,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    glowMap = new T.CanvasTexture(c);
    glowMap.colorSpace = T.SRGBColorSpace;
  }
  const material = new T.SpriteMaterial({
    map: glowMap,
    blending: T.AdditiveBlending,
    depthWrite: false,
    transparent: true,
  });
  const sprite = put(parent, new T.Sprite(material), x, y, z);
  sprite.scale.set(width, width, 1);
  sprite.renderOrder = 3;
  return sprite;
}

// Project the dog's position onto a foreground facade. Only soften the
// area immediately around him, keeping the roof and the frame intact.
export function cutaway(m, centre, radius = 1) {
  const copy = m.clone();
  copy.transparent = true;
  copy.onBeforeCompile = (shader) => {
    shader.uniforms.cutaway = { value: centre };
    shader.uniforms.cutRadius = { value: radius };
    shader.fragmentShader =
      'uniform vec3 cutaway; uniform float cutRadius;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `if (opacity < 1.) {
            vec3 eye = -(viewMatrix * vec4(cutaway, 1.)).xyz;
            vec2 delta = eye.xy * vViewPosition.z / max(.1,eye.z) - vViewPosition.xy;
            diffuseColor.a = mix(opacity, 1., smoothstep(.44, 1.24, length(delta * vec2(.93, 1.14)) / cutRadius));
          }
          #include <opaque_fragment>`,
      );
  };
  return copy;
}
