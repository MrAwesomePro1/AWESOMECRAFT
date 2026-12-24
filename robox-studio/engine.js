import * as THREE from './vendor/three.module.min.js';
import {person} from './model.js?v=33-shops';
const rad = Math.PI/180;
export class StudioScene {
  constructor(host, onPick, onMessage) {
    this.host=host; this.onPick=onPick; this.onMessage=onMessage; this.models=new Map(); this.keys=new Set(); this.selected=[];
    this.renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});
    this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.8)); this.renderer.shadowMap.enabled=true;
    this.renderer.shadowMap.type=THREE.PCFSoftShadowMap; host.append(this.renderer.domElement);
    this.scene=new THREE.Scene(); this.scene.background=new THREE.Color('#c5e4f0');
    this.camera=new THREE.PerspectiveCamera(48,1,.1,20000); this.target=new THREE.Vector3(0,0,0);
    this.yaw=.65; this.pitch=.85; this.distance=32;
    this.scene.add(new THREE.HemisphereLight('#ffffff','#66837b',2.3));
    const sun=new THREE.DirectionalLight('#fff5de',3); sun.position.set(12,24,10); sun.castShadow=true;
    sun.shadow.mapSize.set(1024,1024); Object.assign(sun.shadow.camera,{left:-30,right:30,top:30,bottom:-30});
    sun.shadow.bias=-.001; this.scene.add(sun);
    this.ray=new THREE.Raycaster(); this.groundPlane=new THREE.Plane(new THREE.Vector3(0,1,0),0);
    this.player=new THREE.Group(); this.player.visible=false; this.scene.add(this.player);
    this.abort=new AbortController(); const opt={signal:this.abort.signal}; const canvas=this.renderer.domElement;
    canvas.addEventListener('contextmenu',e=>e.preventDefault(),opt);
    canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);this.drag={x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,button:e.button,shift:e.shiftKey,moved:false};},opt);
    canvas.addEventListener('pointermove',e=>{
      if(!this.drag)return; const d=this.drag; const dx=e.clientX-d.x,dy=e.clientY-d.y;
      if(Math.hypot(e.clientX-d.startX,e.clientY-d.startY)>5)d.moved=true;
      if(d.moved){
        if(d.button===1||d.shift){const k=this.distance*.0015;this.target.x-=dx*Math.cos(this.yaw)*k+dy*Math.sin(this.yaw)*k;this.target.z+=dx*Math.sin(this.yaw)*k-dy*Math.cos(this.yaw)*k;}
        else {this.yaw-=dx*.007;this.pitch=Math.max(.12,Math.min(1.5,this.pitch+dy*.006));}
      }
      d.x=e.clientX;d.y=e.clientY;
    },opt);
    canvas.addEventListener('pointerup',e=>{
      const d=this.drag;this.drag=null;if(!d||d.moved||this.playing)return;
      const rect=canvas.getBoundingClientRect();this.ray.setFromCamera(new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1),this.camera);
      const hit=this.ray.intersectObjects([...this.models.values()],true)[0]; let root=hit?.object;
      while(root&&!root.userData.id)root=root.parent;
      const point=new THREE.Vector3();const found=this.ray.ray.intersectPlane(this.groundPlane,point);
      this.onPick({id:root?.userData.id,point:found?{x:point.x,z:point.z}:null,right:e.button===2,multi:e.shiftKey});
    },opt);
    canvas.addEventListener('pointercancel',()=>this.drag=null,opt);
    canvas.addEventListener('wheel',e=>{e.preventDefault();this.zoom(e.deltaY>0?1.12:.89);},{...opt,passive:false});
    window.addEventListener('keydown',e=>{if(document.querySelector('dialog[open]')||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;this.keys.add(e.code);if(this.playing&&['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();},opt);
    window.addEventListener('keyup',e=>this.keys.delete(e.code),opt);
    window.addEventListener('blur',()=>this.keys.clear(),opt);
    this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(host);
    this.last=performance.now();this.time=0;this.frame=this.frame.bind(this);this.raf=requestAnimationFrame(this.frame);
  }
  resize(){const w=this.host.clientWidth,h=this.host.clientHeight;if(!w||!h)return;this.renderer.setSize(w,h);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();}
  zoom(multiplier){this.distance=Math.max(4,Math.min(1500,this.distance*multiplier));}
  home(){this.target.set(0,0,0);this.yaw=.65;this.pitch=.85;this.distance=Math.min(90,this.world.size*1.05);}
  disposeGroup(g){g.traverse(m=>{m.geometry?.dispose();if(Array.isArray(m.material))m.material.forEach(x=>x.dispose());else m.material?.dispose();});g.removeFromParent();}
  makeModel(item){
    const group=new THREE.Group();
    for(const p of item.parts){let geometry;
      if(p.shape==='sphere')geometry=new THREE.SphereGeometry(.5,12,8);
      else if(p.shape==='cone')geometry=new THREE.ConeGeometry(.5,1,12);
      else if(p.shape==='cylinder')geometry=new THREE.CylinderGeometry(.5,.5,1,12);
      else if(p.shape==='torus')geometry=new THREE.TorusGeometry(.35,.15,8,18);
      else geometry=new THREE.BoxGeometry(1,1,1);
      const mesh=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color:item.tint||p.color,roughness:.78}));
      mesh.position.set(p.x,p.y,p.z);mesh.rotation.set(p.rx*rad,p.ry*rad,p.rz*rad);mesh.scale.set(p.sx,p.sy,p.sz);mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);
    }
    group.position.set(item.x||0,item.y||0,item.z||0);group.rotation.y=(item.rotation||0)*rad;group.scale.setScalar(item.scale||1);group.userData={id:item.id,item};return group;
  }
  load(world){
    this.world=world;this.stop();for(const model of this.models.values())this.disposeGroup(model);this.models.clear();
    if(this.shell){this.disposeGroup(this.shell);this.shell=null;}if(this.floor)this.disposeGroup(this.floor);if(this.grid)this.disposeGroup(this.grid);
    const colors={grass:'#9bc5a0',desert:'#e9cf9c',ice:'#d8eaf0',neon:'#3d415f'};
    this.floor=new THREE.Mesh(new THREE.BoxGeometry(world.size,.5,world.size),new THREE.MeshStandardMaterial({color:world.inside?'#d7b88d':colors[world.theme]||colors.grass,roughness:1}));
    this.floor.position.y=-.26;this.floor.receiveShadow=true;this.scene.add(this.floor);
    this.grid=new THREE.GridHelper(Math.min(world.size,100),Math.min(Math.round(world.size),100),'#7a9b8e','#8aab98');this.grid.position.y=.005;this.scene.add(this.grid);
    if(world.inside){
      this.shell=new THREE.Group();this.scene.add(this.shell);
      const wall=(x,y,z,w,h,d,c)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color:c}));m.position.set(x,y,z);this.shell.add(m);};
      wall(0,1.4,-6,12,2.8,.2,'#749da5');wall(-6,.65,0,.2,1.3,12,'#a6c4bd');wall(6,.65,0,.2,1.3,12,'#a6c4bd');
      wall(-3.8,.3,6,4.4,.6,.2,'#9bb8ac');wall(3.8,.3,6,4.4,.6,.2,'#9bb8ac');wall(0,.02,5.25,2.3,.04,1.3,'#538b81');
    }
    for(const item of world.objects){const model=this.makeModel(item);this.models.set(item.id,model);this.scene.add(model);}this.select([]);
  }
  select(ids){for(const b of this.selected)this.disposeGroup(b);this.selected=ids.map(id=>this.models.get(id)).filter(Boolean).map(m=>{const b=new THREE.BoxHelper(m,'#6d4aff');this.scene.add(b);return b;});}
  focus(id){const model=this.models.get(id);if(model){this.target.copy(model.position);this.distance=9;if(model.userData.item.category==='Shops'){this.target.y+=1.55*model.scale.y;this.yaw=model.rotation.y+.22;this.pitch=.19;this.distance=8*model.scale.x;}}}
  start(avatar={}){
    this.stop();this.playing=true;this.grid.visible=false;this.select([]);this.collected=0;
    for(const child of [...this.player.children])this.disposeGroup(child);
    const model=this.makeModel({parts:person(avatar.shirt,avatar.skin,avatar.pants)});this.player.add(model);this.hand=null;this.carry(this.held||null);this.player.visible=true;this.player.position.set(0,0,Math.min(this.world.size/2-1,5));this.vy=0;this.distance=10;this.pitch=.5;
    this.onMessage('Play test: collect food, meet NPCs, and walk with animals.');
  }
  carry(item){
    this.held=item;if(this.hand){this.disposeGroup(this.hand);this.hand=null;}if(!item)return;
    this.hand=this.makeModel({parts:item.parts});const bounds=new THREE.Box3().setFromObject(this.hand),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
    const k=1/Math.max(.01,size.x,size.y,size.z);this.hand.scale.setScalar(k);this.hand.position.set(.92-center.x*k,1.0-center.y*k,.3-center.z*k);this.player.add(this.hand);
  }
  stop(){this.playing=false;this.onStall?.(null);this.keys.clear();if(this.player)this.player.visible=false;if(this.grid)this.grid.visible=true;
    for(const model of this.models.values()){const i=model.userData.item;model.position.set(i.x,i.y,i.z);model.rotation.y=i.rotation*rad;model.visible=true;}}
  tick(dt){
    const p=this.player.position;const k=this.keys;
    let x=(k.has('KeyD')||k.has('ArrowRight')?1:0)-(k.has('KeyA')||k.has('ArrowLeft')?1:0);
    let z=(k.has('KeyS')||k.has('ArrowDown')?1:0)-(k.has('KeyW')||k.has('ArrowUp')?1:0);
    const len=Math.hypot(x,z)||1;x/=len;z/=len;
    const dx=(x*Math.cos(this.yaw)+z*Math.sin(this.yaw))*dt*5,dz=(-x*Math.sin(this.yaw)+z*Math.cos(this.yaw))*dt*5;
    const bound=this.world.size/2-.5;p.x=Math.max(-bound,Math.min(bound,p.x+dx));p.z=Math.max(-bound,Math.min(bound,p.z+dz));
    if(x||z)this.player.rotation.y=Math.atan2(dx,dz);
    if(k.has('Space')&&p.y===0)this.vy=6;this.vy-=16*dt;p.y=Math.max(0,p.y+this.vy*dt);if(p.y===0)this.vy=0;
    let near=null,stall=null,closest=Infinity;
    for(const model of this.models.values()){
      const i=model.userData.item;
      if(i.kind==='base')continue;
      if(i.behavior==='wander'){model.position.x=Math.max(-bound,Math.min(bound,i.x+Math.sin(this.time*.5+i.x)*1.6));model.position.z=Math.max(-bound,Math.min(bound,i.z+Math.cos(this.time*.5+i.x)*1.6));model.rotation.y=this.time*.5+i.x+Math.PI/2;}
      if(i.behavior==='follow'){const v=new THREE.Vector3().subVectors(p,model.position);v.y=0;if(v.length()>2){v.normalize();model.position.addScaledVector(v,dt*2.2);model.rotation.y=Math.atan2(v.x,v.z);}}
      const distance=model.position.distanceTo(p);
      if(i.behavior==='collect'&&model.visible&&distance<1.3){model.visible=false;this.collected++;this.onMessage(`Collected ${i.name}! ${this.collected} items collected.`);}
      if(i.category==='Shops'&&distance<=2+2*i.scale&&distance<closest){stall=i;closest=distance;}
      if(i.dialogue&&distance<2.5)near=i;
    }
    let door=null,best=Infinity;
    if(this.world.inside){if(Math.hypot(p.x,p.z-5.25)<2.2)door={exit:true};}
    else for(const i of this.world.objects){if(i.kind!=='base')continue;const a=i.rotation*rad;
      const ox=p.x-i.x,oz=p.z-i.z,lx=(ox*Math.cos(a)-oz*Math.sin(a))/i.scale,lz=(ox*Math.sin(a)+oz*Math.cos(a))/i.scale;
      const dist=Math.hypot(Math.max(0,Math.abs(lx)-2.3),Math.max(0,Math.abs(lz)-1.95))*i.scale;
      if(Math.abs(p.y-i.y)<3+i.scale && dist<2.2 && dist<best){door=i;best=dist;}
    }
    this.onStall?.(stall);this.onDoor?.(door);
    if(near&&this.lastNpc!==near.id){this.lastNpc=near.id;this.onMessage(`${near.name}: ${near.dialogue}`);}if(!near)this.lastNpc=null;
    this.target.lerp(new THREE.Vector3(p.x,p.y+1,p.z),.12);
  }
  frame(now){this.raf=requestAnimationFrame(this.frame);const dt=Math.min((now-this.last)/1000,.04);this.last=now;this.time+=dt;if(this.playing)this.tick(dt);
    const cp=Math.cos(this.pitch);this.camera.position.set(this.target.x+Math.sin(this.yaw)*cp*this.distance,this.target.y+Math.sin(this.pitch)*this.distance,this.target.z+Math.cos(this.yaw)*cp*this.distance);this.camera.lookAt(this.target);this.renderer.render(this.scene,this.camera);}
  dispose(){cancelAnimationFrame(this.raf);this.abort.abort();this.observer.disconnect();this.scene.traverse(m=>{m.geometry?.dispose();m.material?.dispose?.();});this.renderer.dispose();this.renderer.domElement.remove();}
}
