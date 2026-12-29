// Optional development check. Bootstrap an unmodified scene in Chromium and
// count unique CPU-side typed arrays retained by the scene's meshes, including
// hidden objects and index buffers. Excludes GPU copies, textures and audio.
const { chromium } = require('playwright');
const { buildSync } = require('esbuild');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const assert = require('node:assert/strict');
const view = readFileSync('src/view.js', 'utf8');
const selector = 'return { render, onEvent, dispose };';
assert.ok(view.includes(selector), 'Update the diagnostic when the view interface changes');
const js = buildSync({
  stdin: {
    resolveDir: join(process.cwd(), 'src'),
    contents:
      view.replace(selector, 'return {render, scene, renderer, dog};') +
      `
    import {Harbour} from './game.js';
    // Mix indexed geometry with a triangle list. Flatten only this test
    // fixture and compare every corner, including hard edges and colour seams.
    function fixture(flat) {
      const root = new T.Group();
      root.position.set(1,2,-3);
      for (let i=0;i<3;i++) {
        const cube = new T.BoxGeometry(1,1,1);
        const part = shape(root,flat || i===1 ? cube.toNonIndexed() : cube,
          [0xe63312,0x1db1ab,0xffd600][i],i,0,0);
        part.scale.set(1,i+1,0.73);
        part.rotation.y=0.82*i;
      }
      return bake(root).children[0].geometry;
    }
    const shared=fixture(false), expanded=fixture(true);
    if(shared.attributes.position.count!==84 || shared.index?.count!==108)
      throw Error('Unexpected shared vertex or triangle count');
    const actual=shared.toNonIndexed(), reference=expanded.toNonIndexed();
    for(const key of ['position','normal','color','uv']){
      const a=actual.attributes[key].array,b=reference.attributes[key].array;
      if(a.length!==b.length || !a.every((v,i)=>v===b[i]))
        throw Error('Triangle corner mismatch in '+key);
    }
    const canvas=document.createElement('canvas');
    document.body.style.margin=0;
    canvas.style.width='844px';
    canvas.style.height='390px';
    document.body.appendChild(canvas);
    const rig=createView(canvas);
    const g=new Harbour('quay');
    g.enter('port');g.age=3;
    g.water=.656;
    import {zina} from './zina.js';
    import {cord} from './passage.js';
    const cleaner=zina(new T.Group());
    for(const t of [.5,1.8,2.1,2.6,3.2]){
      cleaner.update(g,t);
      const axis=new T.Vector3(0,1,0).applyQuaternion(cleaner.broom.quaternion);
      for(const arm of cleaner.arms){
        const grip=arm.hand.position.clone().sub(cleaner.broom.position);
        if(grip.cross(axis).length()>1e-6)throw Error('Grip missed the handle');
      }
      if(Math.abs(cleaner.brush.position.y-.091)>1e-6)throw Error('Brush left floor');
    }
    const cx=MARKET+cord.x;
    const point=new T.Vector3();
    let top=0,poses=0;
    for(let i=0;i<16;i++)for(let j=-13;j<=13;j++)for(const speed of [0,1]){
      const x=cx+j*.08,z=2.55,t=i*.617;
      rig.dog.update({...g.dog,x,z,yaw:i*Math.PI/8,gait:t,speed},t,i%3?.07:2,0,{crouch:crouch(x,z)});
      rig.dog.root.updateMatrixWorld(true);
      poses++;
      rig.dog.root.traverseVisible(obj=>{
        if(!obj.isMesh)return;
        const pos=obj.geometry.attributes.position;
        for(let v=0;v<pos.count;v++){
          point.fromBufferAttribute(pos,v).applyMatrix4(obj.matrixWorld);
          if(Math.abs(point.x-cx)<.05)top=Math.max(top,point.y);
        }
      });
    }
    const gap=cord.sag-cord.radius-top;
    if(gap<.035)throw Error("Rope intersects moving dog, gap "+gap);
    const shots={};
    for(const [name,x,z] of [['fork',-14,2.55],['garden',-4,-10],['shed',7.4,1.1],['village',17,2.55],['ramp',17,-5.95],['ridge',27.5,-14.45],['descent',38,-6],['tram',27.5,-25.8],['depot',42.5,-32.6],['kitchen',12.5,-31.1],['nest',41.3,18.55],['point',50.81,19.88]]){
      Object.assign(g.dog,{x,z});
      g.port.descent=name==='descent'?1:0;
      if (z<-26) {g.port.tram.stop=x<27?0:2;g.port.tram.x=x;}
      rig.render(g,false,34,1);
      const {triangles,calls}=rig.renderer.info.render;
      shots[name]={triangles,calls};
    }
    const buffers=new Set();
    let vertices=0,bytes=0,triangles=0;
    rig.scene.traverse(m=>{
      const geo=m.geometry;
      if(!geo || buffers.has(geo.attributes.position.array.buffer))return;
      vertices+=geo.attributes.position.count;
      if(m.isMesh)triangles+=(geo.index?.count??geo.attributes.position.count)/3;
      for(const a of [geo.index,...Object.values(geo.attributes)]){
        if(!a || buffers.has(a.array.buffer))continue;
        buffers.add(a.array.buffer);
        bytes+=a.array.buffer.byteLength;
      }
    });
    window.result={poses,top,gap,bytes,vertices,triangles,shots};
  `,
  },
  bundle: true,
  write: false,
  loader: { '.webp': 'dataurl', '.mp3': 'dataurl' },
}).outputFiles[0].text;
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 } });
    page.setDefaultTimeout(150000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addScriptTag({ content: js });
    assert.deepEqual(errors, []);
    console.log(JSON.stringify(await page.evaluate(() => window.result), null, 2));
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
