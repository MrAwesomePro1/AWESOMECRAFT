// Portable world data. No executable scripts are accepted in world files.
export const uid = () => globalThis.crypto?.randomUUID?.() || `item-${Date.now()}-${Math.random().toString(36).slice(2)}`;
const number = (v, fallback, min, max) => Number.isFinite(Number(v)) ? Math.max(min, Math.min(max, Number(v))) : fallback;
export const color = (v, fallback = '#9f8aff') => /^#[0-9a-f]{6}$/i.test(v || '') ? v : fallback;
export function cleanPart(p = {}) {
  return { shape:['box','sphere','cylinder','cone','torus'].includes(p.shape) ? p.shape : 'box',
    x:number(p.x,0,-100,100), y:number(p.y,.5,-100,100), z:number(p.z,0,-100,100),
    sx:number(p.sx,1,.02,100), sy:number(p.sy,1,.02,100), sz:number(p.sz,1,.02,100),
    rx:number(p.rx,0,-360,360), ry:number(p.ry,0,-360,360), rz:number(p.rz,0,-360,360), color:color(p.color) };
}
export function cleanObject(o = {}, child = false) {
  const room = !child && o.kind === 'base' ? {kind:'base', furniture:cleanFurniture(o.furniture)} : {};
  let stock;
  if(o.category==='Shops' && o.stock!==undefined){
    if(!Array.isArray(o.stock)||o.stock.length>16)throw Error('A shop has up to 16 listings.');
    stock=o.stock.map(v=>{if(!v||typeof v.id!=='string'||!/^[a-zA-Z0-9_-]{1,80}$/.test(v.id)||!String(v.name||'').trim()||!Number.isSafeInteger(v.price)||v.price<1||v.price>1000000||!Array.isArray(v.parts)||!v.parts.length||v.parts.length>80)throw Error('Invalid shop item or Box Money price.');
      return {id:v.id,name:String(v.name).trim().slice(0,48),price:v.price,parts:v.parts.map(cleanPart)};});
    if(new Set(stock.map(v=>v.id)).size!==stock.length)throw Error('Duplicate shop item.');
  }
  return { ...room, ...(stock?.length?{stock}:{}), id:uid(), name:String(o.name || 'Object').slice(0,48), category:String(o.category || 'Custom').slice(0,24),
    x:number(o.x,0,-5000,5000), y:number(o.y,0,0,500), z:number(o.z,0,-5000,5000),
    rotation:number(o.rotation,0,-360,360), scale:number(o.scale,1,.1,20), tint:o.tint ? color(o.tint) : '',
    behavior:['idle','wander','follow','collect'].includes(o.behavior) ? o.behavior : 'idle',
    dialogue:String(o.dialogue || '').slice(0,160), parts:(Array.isArray(o.parts) ? o.parts : [{}]).slice(0,80).map(cleanPart) };
}
function cleanFurniture(items = []) {
  if(!Array.isArray(items)||items.length>32) throw new Error('A base can hold up to 32 furnishings.');
  const seen=new Set();
  return items.map(o=>{
    if(!o || o.kind==='base') throw new Error('A base cannot contain another base.');
    const item=cleanObject(o,true); item.id=/^[a-zA-Z0-9_-]{1,80}$/.test(o.id||'')?o.id:uid();
    if(seen.has(item.id))throw new Error('Furniture IDs must be unique.');seen.add(item.id);
    item.x=Math.max(-5.5,Math.min(5.5,item.x));item.z=Math.max(-5.5,Math.min(5.5,item.z));return item;
  });
}
export const partCount=o=>o.parts.length+(o.stock||[]).reduce((n,i)=>n+i.parts.length,0)+(o.furniture||[]).reduce((n,i)=>n+partCount(i),0);
export function cleanWorld(data) {
  const w = data?.format === 'robox-world' ? data.world : data;
  if (!w || typeof w !== 'object' || !Array.isArray(w.objects)) throw new Error('Choose a Studio .roboxworld file with objects.');
  if (w.objects.length > 400) throw new Error('Use up to 400 objects per world.');
  const objects=w.objects.map(o=>({...cleanObject(o),id:/^[a-zA-Z0-9_-]{1,80}$/.test(o.id||'')?o.id:uid()}));
  if(new Set(objects.map(o=>o.id)).size!==objects.length)throw new Error('Object IDs must be unique.');
  if(objects.reduce((n,o)=>n+partCount(o),0)>6000) throw new Error('This world has too many model parts (maximum 6,000).');
  return {name:String(w.name || 'Untitled world').slice(0,32), description:String(w.description || 'Made in BlockVerse Studio').slice(0,100),
    theme:['grass','desert','ice','neon'].includes(w.theme) ? w.theme : 'grass', size:number(w.size,32,12,10000),
    creator:String(w.creator||'').trim().slice(0,48),contributors:String(w.contributors||'').trim().slice(0,240),
    studioMode:true, objects, blocks:[], brainrotMode:false, baseGame:false};
}
export const packWorld = world => ({format:'robox-world', version:1, studioVersion:33, world:cleanWorld(world)});
const part=(shape,x,y,z,sx,sy,sz,c,rz=0)=>cleanPart({shape,x,y,z,sx,sy,sz,color:c,rz});
const box=(x,y,z,sx,sy,sz,c)=>part('box',x,y,z,sx,sy,sz,c);
const ball=(x,y,z,sx,sy,sz,c)=>part('sphere',x,y,z,sx,sy,sz,c);
const eyes=(y,z,x=.18)=>[ball(-x,y,z,.09,.1,.06,'#202638'),ball(x,y,z,.09,.1,.06,'#202638')];
export function person(shirt='#8e77ee', skin='#f6c084', pants='#30384f') {
  return [box(-.23,.35,0,.36,.7,.4,pants),box(.23,.35,0,.36,.7,.4,pants),box(0,1.05,0,.85,.8,.45,shirt),
    box(-.63,1.02,0,.3,.75,.35,skin),box(.63,1.02,0,.3,.75,.35,skin),box(0,1.8,0,.65,.65,.6,skin),...eyes(1.85,.31)];
}
function animal(c, species) {
  const p=[box(0,.7,0,.85,.65,1.25,c),box(0,1.05,.68,.7,.65,.65,c),...eyes(1.15,1.02)];
  for(const x of [-.3,.3])for(const z of [-.4,.4])p.push(box(x,.25,z,.22,.5,.22,c));
  p.push(part('cylinder',0,.95,-.8,.13,.65,.13,c,45));
  if(['cat','fox','wolf','rabbit'].includes(species))for(const x of [-.23,.23])p.push(part('cone',x,1.55,.63,.25,species==='rabbit'?.8:.4,.25,c));
  else for(const x of [-.43,.43])p.push(box(x,1.1,.6,.18,.45,.28,c));
  if(species==='pig')p.push(box(0,.96,1.06,.4,.25,.18,'#f584a0'));
  if(species==='cow'){p.push(box(.43,.85,0,.02,.35,.5,'#30384f'));for(const x of [-.24,.24])p.push(part('cone',x,1.55,.55,.12,.4,.12,'#e4c990'));}
  if(species==='elephant')p.push(box(0,.65,1.1,.24,1,.24,c),box(-.55,1,.5,.45,.9,.16,c),box(.55,1,.5,.45,.9,.16,c));
  if(species==='giraffe'){p.push(box(0,1.55,.65,.35,1.9,.35,c),box(0,2.5,.8,.5,.45,.7,c));}
  return p;
}
const entry=(name,category,icon,parts,behavior='idle')=>({id:name.toLowerCase().replaceAll(' ','-'),name,category,icon,parts,behavior});
const banana=Array.from({length:9},(_,i)=>{const a=(i-4)*.24;return part('cylinder',Math.sin(a)*.85,.9-Math.cos(a)*.65,0,.19,.25,.19,i===0||i===8?'#796138':'#ffdd4a',Math.atan2(.65*Math.sin(a),.85*Math.cos(a))*180/Math.PI-90);});
// A portable mesh sign: the lettering travels with exported worlds, without fonts or textures.
function marketStall(){
  const wood='#a76237',trim='#e5a557',cream='#fff0c3',plum='#9d77b0';
  const parts=[
    box(0,.09,0,3.7,.18,2.35,'#ca8949'),box(0,.6,.78,3.42,.94,.48,wood),
    box(0,1.12,.79,3.64,.17,.7,trim),box(0,.21,1.04,3.44,.13,.09,'#e3a360'),
    ...[-1.61,1.61].flatMap(x=>[-.86,.97].map(z=>box(x,z>0?1.20:1.37,z,.17,z>0?2.21:2.55,.17,wood))),
    box(0,1.52,-.88,3.25,1,.13,'#a36a48'),box(0,1.35,-.75,3.22,.11,.31,trim),
    box(0,2.52,-.79,3.62,.2,.21,wood),
    box(0,3.06,-.54,3.43,.91,.18,'#865637'),box(0,2.65,-.43,3.49,.1,.08,trim)
  ];
  for(let i=0;i<9;i++){const x=(i-4)*.409,c=i%2?plum:cream;
    parts.push({...box(x,2.55,.11,.414,.14,2.48,c),rx:10},box(x,2.27,1.31,.413,.22,.15,c),ball(x,2.16,1.31,.413,.22,.16,c));}
  // Compact block letters, cream on dark timber. Coordinates are strokes in a 3 x 5 grid.
  const letters=[[[0,4,3,1],[0,2,1,2],[0,2,3,1],[2,0,1,2],[0,0,3,1]],
    [[0,0,1,5],[2,0,1,5],[1,2,1,1]],[[0,0,1,5],[2,0,1,5],[1,0,1,1],[1,4,1,1]],
    [[0,0,1,5],[1,4,2,1],[2,2,1,2],[1,2,1,1]]];
  letters.forEach((letter,i)=>letter.forEach(([x,y,w,h])=>parts.push(box((i*4+x+w/2-7.5)*.2,2.78+(y+h/2)*.137,-.423,w*.2,h*.137,.085,cream))));
  parts.push(box(0,1.22,-.04,.69,.65,.43,'#365661'),box(0,1.82,-.04,.52,.53,.51,'#d69759'),
    box(0,2.08,-.04,.55,.12,.54,'#533d34'),box(0,2.02,.2,.53,.11,.1,'#533d34'),
    ...[-.12,.12].map(x=>box(x,1.86,.225,.05,.06,.04,'#392f30')),
    ...[-.42,.42].map(x=>box(x,1.23,.2,.18,.2,.34,'#d69759')),
    box(-1.03,1.35,.76,.42,.28,.38,'#dfa647'),ball(-1.06,1.61,.78,.26,.25,.25,'#c75843'),
    box(.97,1.36,.79,.43,.3,.28,'#a780ae'));
  return parts;
}
export const catalog = [
  {...entry('Market Shop','Shops','🏪',marketStall()),dialogue:'Welcome to my shop! Take a look around.'},
  {...entry('Player Base','Bases','🏡',[
    box(0,.12,0,5,.24,4.3,'#d6b996'),box(0,1.4,-1.9,4.8,2.6,.2,'#5c8795'),
    ...[-2.3,2.3].map(x=>box(x,1.4,0,.2,2.6,4,'#74a8aa')),
    ...[-1.62,1.62].map(x=>box(x,1.4,1.9,1.4,2.6,.2,'#82b8b5')),
    box(0,2.6,1.9,1.9,.35,.24,'#f7dfad'),box(0,2.91,0,5.25,.44,4.45,'#31495c'),
    box(0,.09,2.4,1.85,.18,.9,'#edc988')]),kind:'base',furniture:[]},
  entry('Banana','Food','🍌',banana,'collect'),
  ...[['Apple','🍎','#e85156'],['Orange','🍊','#ff9f39'],['Pear','🍐','#a8cd56'],['Watermelon','🍉','#58ad75']].map(([n,e,c])=>entry(n,'Food',e,[ball(0,.55,0,.85,1,.85,c),box(0,1.1,0,.1,.25,.1,'#6b4d30')],'collect')),
  entry('Pizza','Food','🍕',[part('cylinder',0,.15,0,1.4,.15,1.4,'#e9ad5f'),part('cylinder',0,.24,0,1.2,.05,1.2,'#ffd86f'),...[-.3,.3].map(x=>part('cylinder',x,.28,0,.2,.04,.2,'#d64c4b'))],'collect'),
  entry('Burger','Food','🍔',[ball(0,.65,0,1.1,.5,1.1,'#e8ac62'),part('cylinder',0,.38,0,1,.22,1,'#68432d'),box(0,.52,0,1,.05,1,'#71bc4b'),part('cylinder',0,.18,0,1.05,.15,1.05,'#e8ac62')],'collect'),
  entry('Carrot','Food','🥕',[part('cone',0,.65,0,.45,1.2,.45,'#ff9438',180),box(0,1.35,0,.2,.35,.15,'#59ae61')],'collect'),
  entry('Ice cream','Food','🍦',[part('cone',0,.55,0,.65,1,.65,'#d7a166',180),ball(0,1.1,0,.8,.8,.8,'#f49abb')],'collect'),
  entry('Donut','Food','🍩',[part('torus',0,.5,0,1,1,.65,'#ef9fc2')],'collect'),
  ...[['Dog','🐕','#bd895a'],['Cat','🐈','#d9a35e'],['Cow','🐄','#eee9df'],['Pig','🐖','#ed9db3'],['Rabbit','🐇','#eeeae4'],['Fox','🦊','#db824a'],['Wolf','🐺','#8b9aa7'],['Elephant','🐘','#8995ab'],['Giraffe','🦒','#e8ba55']].map(([n,e,c])=>entry(n,'Animals',e,animal(c,n.toLowerCase()),'wander')),
  entry('Chicken','Animals','🐔',[ball(0,.65,0,.8,.9,1,'#f4eede'),ball(0,1.15,.4,.5,.5,.5,'#f4eede'),part('cone',0,1.15,.75,.25,.35,.25,'#efb74f',90),box(0,1.5,.4,.12,.25,.3,'#e95458'),...eyes(1.22,.64,.12)],'wander'),
  entry('Friendly NPC','NPCs','🧑',person(),'idle'),entry('Explorer NPC','NPCs','🧑‍🚀',person('#61b99a'),'wander'),entry('Robot NPC','NPCs','🤖',person('#74b8d5','#c0d5dc','#4c6882'),'follow'),
  entry('Tree','Nature','🌳',[box(0,1,0,.5,2,.5,'#9b7047'),ball(0,2.5,0,2.5,2.5,2.5,'#59ac79')]),
  entry('Pine tree','Nature','🌲',[box(0,.6,0,.35,1.2,.35,'#8a694b'),part('cone',0,2,0,2.1,3,2.1,'#3f9875')]),
  entry('Rock','Nature','🪨',[ball(0,.5,0,1.5,1,1.2,'#8996a9')]),
  entry('Flower','Nature','🌻',[box(0,.5,0,.1,1,.1,'#68ac68'),ball(0,1,0,.75,.75,.2,'#ffc85c'),ball(0,1,.12,.3,.3,.1,'#936748')]),
  entry('Bench','Props','🪑',[box(0,.65,0,2,.2,.7,'#ba8659'),box(0,1.2,-.35,2,.7,.15,'#ba8659'),box(-.7,.3,0,.15,.6,.6,'#535a72'),box(.7,.3,0,.15,.6,.6,'#535a72')]),
  entry('House','Props','🏠',[box(0,1.5,0,3,3,3,'#f0d0b5'),part('cone',0,3.7,0,4.6,1.8,4.6,'#ba747e'),box(0,.8,1.51,.7,1.6,.05,'#7a604f'),box(-1,2,1.52,.6,.7,.05,'#91d4ed')]),
  entry('Crate','Props','📦',[box(0,.5,0,1,1,1,'#bd915d')]),
  entry('Cube','Parts','▣',[box(0,.5,0,1,1,1,'#a08cf0')]),entry('Sphere','Parts','●',[ball(0,.5,0,1,1,1,'#7ed9ce')]),
  entry('Cylinder','Parts','▥',[part('cylinder',0,.5,0,1,1,1,'#edb568')]),entry('Cone','Parts','▲',[part('cone',0,.5,0,1,1,1,'#ef96ad')]),
  entry('Platform','Parts','▰',[box(0,.15,0,4,.3,4,'#c8d6e5')])
];
