import { ShaderMaterial, GreaterDepth, Mesh } from 'three';

// Draw a warm hatch only on pixels hidden by solid scenery. Run after
// the town and before the visible dog, so the far ear cannot show
// through the near one. No render target, stencil buffer or readback.
export function silhouette(root) {
  const hatch = new ShaderMaterial({
    depthFunc: GreaterDepth,
    depthWrite: false,
    vertexShader: `
      void main() {
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      void main() {
        if (mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y), 4.) < 1.) discard;
        gl_FragColor = vec4(1., .71, .31, 1.);
        #include <colorspace_fragment>
      }`,
  });
  const rig = [];
  root.traverse((part) => {
    if (part.isGroup) part.renderOrder = 5;
    if (part.isMesh && !part.material.transparent) rig.push(part);
  });
  for (const part of rig) {
    const ink = new Mesh(part.geometry, hatch);
    ink.renderOrder = -1;
    part.add(ink);
  }
  return hatch;
}
