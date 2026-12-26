// Exposures of the rigged WebGL scene for browsers without a 3D context.
// Times are shared with the baker in tools/atlas.js. Neither movement nor
// the decision to enter the doorway is encoded in the images.
export const cellW = 704,
  cellH = 496;
export const boards = {
  wake: [0.49, 1.05, 1.352, 1.504, 1.935, 2.52, 3.346, 4.216],
  doorstep: [0.08, 1.781, 2.155, 2.554, 2.778, 2.974, 3.194],
  boarding: [0.282, 0.773, 1.372, 1.794, 2.147, 2.813],
  voyage: [0.199, 0.825, 1.492, 2.418, 3.185, 4.302, 5.121, 5.924],
  room: [0.325, 1.028, 1.468, 1.989, 2.969, 4.051],
};

// A portrait crop and a landscape crop share the same projection. Keep the
// existing cell coordinates for the movable dog, print and threshold.
export const tallH = 1008;
export const plateH = (name) => (['wake', 'doorstep', 'boarding', 'room'].includes(name) ? tallH : cellH);
export const earFrames = [2.41, 2.624, 2.804, 2.986, 3.124, 3.297, 3.49, 3.74];
export const patchSize = 192;
export const listeningPatch = { x: 738, y: 881 };

export function project(shot, x, y, z) {
  const dx = x - shot.x,
    dz = z - shot.z,
    a = Math.sin(shot.yaw),
    b = Math.cos(shot.yaw);
  return {
    x: dx * b - dz * a,
    y: (shot.y - y) * Math.cos(shot.pitch) + (dx * a + dz * b) * Math.sin(shot.pitch),
  };
}
