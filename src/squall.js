import * as T from 'three';
import { smooth } from './motion.js';

// A bank of backlit sea mist above the southern skerries. The water still
// writes depth in front of this plane. One texture, no extra render pass.
export function southernSky(scene) {
  const panel = document.createElement('canvas');
  panel.width = 1536;
  panel.height = 512;
  const c = panel.getContext('2d');
  const g = c.createLinearGradient(0, 0, 0, 512);
  for (const [p, color] of [
    [0, '#527698'],
    [0.46, '#94b4c6'],
    [0.71, '#e6caaa'],
    [0.8, '#efc29c'],
    [1, '#879db5'],
  ])
    g.addColorStop(p, color);
  c.fillStyle = g;
  c.fillRect(0, 0, 1536, 512);
  for (let i = 0; i < 35; i++) {
    const x = (i * 419.7) % 1552,
      y = 195 + 173 * (0.5 + 0.5 * Math.cos(i * 3.741)),
      w = 43 + 102 * (0.5 + 0.5 * Math.sin(i * 2.293));
    c.fillStyle = i % 2 ? '#ffdab754' : '#ffe6c655';
    c.beginPath();
    c.moveTo(x - w, y);
    c.lineTo(x - w * 0.4, y - 4);
    c.bezierCurveTo(x - w * 0.27, y - 5, x - w * 0.31, y - 12, x - w * 0.07, y - 11);
    c.bezierCurveTo(x + w * 0.14, y - 11, x + w * 0.07, y - 22, x + w * 0.39, y - 4);
    c.lineTo(x + w, y);
    c.fill();
  }
  const map = new T.CanvasTexture(panel);
  map.colorSpace = T.SRGBColorSpace;
  const sky = new T.Mesh(
    new T.PlaneGeometry(207, 69),
    new T.MeshBasicMaterial({ map, fog: false, depthWrite: false }),
  );
  sky.rotation.y = Math.PI;
  sky.position.set(26, 21, 65);
  sky.renderOrder = -5;
  scene.add(sky);
  return (look, rain) => {
    sky.visible = !!look;
    if (look) sky.material.color.setScalar(1 - 0.39 * smooth(rain / 0.6));
  };
}
