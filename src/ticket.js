// One print for the conductor's punch and the little scrap pinned at home.
let paper;
export function ticket() {
  if (paper) return paper;
  paper = document.createElement('canvas');
  paper.width = 360;
  paper.height = 168;
  const c = paper.getContext('2d');
  c.fillStyle = '#ffdc91';
  c.fillRect(0, 0, 360, 168);
  c.fillStyle = '#bf4025';
  c.fillRect(0, 0, 78, 168);
  c.strokeStyle = '#724533';
  c.lineWidth = 4;
  c.strokeRect(90, 11, 257, 146);
  c.fillStyle = '#fff5cd';
  c.font = 'bold 86px sans-serif';
  c.fillText('9', 14, 114);
  c.fillStyle = '#274559';
  c.textAlign = 'center';
  c.font = '900 31px sans-serif';
  c.fillText('ТРАМВАЙ', 219, 47);
  c.fillRect(107, 58, 224, 4);
  c.font = 'bold 37px monospace';
  c.fillText('000009', 180, 114);
  c.fillStyle = '#bf4025';
  c.fillRect(109, 131, 144, 6);
  c.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 18; i++) c.fillRect(74, i * 10, 8, 4);
  for (const [x, y, r] of [
    [0, 84, 12],
    [360, 84, 12],
    [298, 116, 18],
    [272, 99, 8],
    [287, 86, 8],
    [307, 86, 8],
    [323, 98, 8],
  ]) {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
  return paper;
}
