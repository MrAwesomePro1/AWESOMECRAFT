(() => {
'use strict';
const A=DuelArena,$=id=>document.getElementById(id),canvas=$('view'),keys=new Set(),kit=()=>document.querySelector('input[name=kit]:checked').value;
const local=['localhost','127.0.0.1'].includes(location.hostname),endpoint=(local?'http://127.0.0.1:4896':'https://robox-public-rooms.jburnworth.chatgpt.site')+'/api/duels';
let mode='lobby',g=A.fresh(),seat=0,angle=0,room=null,epoch=0,timer=0,remote={},joy=[0,0],held=false,fireTap=false,dashTap=false,paused=false,didEnd=false,lastRound=0,lastTime=0,lastHit=0,hitUntil=0,lastNet=0,swipe=null,stick=null,guestPrev=null,sampleAt=0;
const touch=matchMedia('(pointer: coarse)').matches||navigator.maxTouchPoints>0;document.body.classList.toggle('touchMode',touch);
const active=()=>['practice','host','guest'].includes(mode),free=()=>active()&&!paused&&!didEnd;
function set(id,t){if($(id).textContent!==String(t))$(id).textContent=t}
function release(){keys.clear();held=fireTap=dashTap=false;joy=[0,0];swipe=stick=null;$('pad').firstElementChild.style.transform=''}
function unlock(){if(document.pointerLockElement)document.exitPointerLock?.()}
function leave(notice=''){const old=room;room=null;epoch++;clearTimeout(timer);if(old)send({action:'leave',code:old.code,token:old.token},true).catch(()=>{});
 release();unlock();mode='lobby';g=A.fresh();seat=0;angle=0;paused=didEnd=false;lastRound=0;guestPrev=null;document.body.classList.remove('play');$('lobby').hidden=false;for(const id of ['hud','waiting','overlay'])$(id).hidden=true;busy(false);set('status',notice)}
function busy(on){$('play').disabled=$('host').disabled=$('joinForm').querySelector('button').disabled=on}
function start(type,state,which){mode=type;g=state;seat=which;angle=g.p[seat].a;paused=didEnd=false;$('toLobby').hidden=false;lastRound=g.round;lastHit=g.p[seat].hit;remote={};guestPrev=null;release();$('lobby').hidden=$('waiting').hidden=$('overlay').hidden=true;$('hud').hidden=false;document.body.classList.add('play');set('hint',touch?'Swipe to look · FIRE to tag':'Click to aim · WASD to move · Space to fire')}
async function send(p,keep=false){const c=new AbortController(),limit=setTimeout(()=>c.abort(),6000);try{const res=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(p),signal:c.signal,keepalive:keep,cache:'no-store',credentials:'omit'});const out=await res.json();if(!res.ok){const e=new Error(out.error||'Room unavailable.');e.status=res.status;throw e}return out}finally{clearTimeout(limit)}}
function read(){return {f:+(keys.has('KeyW')||keys.has('ArrowUp'))-+(keys.has('KeyS')||keys.has('ArrowDown'))-joy[1],s:+keys.has('KeyD')-+keys.has('KeyA')+joy[0],a:angle,fire:held||keys.has('Space')||fireTap,dash:dashTap}}
let memoryPlayer='';
function playerId(){const key='bv-duels-browser';try{const old=localStorage.getItem(key);if(old&&/^[0-9a-f-]{36}$/i.test(old))return old;const id=crypto.randomUUID();localStorage.setItem(key,id);return id}catch{return memoryPlayer||(memoryPlayer=crypto.randomUUID())}}
function waitingView(isPublic,guest){
 const w=$('waiting');$('lobby').hidden=true;w.hidden=false;w.toggleAttribute('data-search',isPublic);set('channel',isPublic?'PUBLIC MATCHMAKING':'PRIVATE CHANNEL');
 $('codeDisplay').hidden=isPublic;$('copy').hidden=isPublic||guest;
 w.querySelector('h2').textContent=isPublic?(guest?'Opponent found':'Finding a player…'):(guest?'Joining match':'Room ready');
 w.querySelector('h2+p').textContent=isPublic?(guest?'Connecting you to the Switchyard.':'Keep this page open. Your duel starts when another player presses Play.'):(guest?'Your seat is reserved. Keep this page open.':'Send this invite to one friend. The match begins when they join.');
 set('waitNote',isPublic?(guest?'Starting the duel…':'Waiting for a real opponent. No bots.'):(guest?'Connected. Waiting for the host to start…':'Waiting for a friend…'));set('cancel',isPublic?(guest?'Leave match':'Cancel search'):(guest?'Leave room':'Close room'));$('cancel').focus();
}
async function connect(join,isPublic=false){if(location.protocol==='file:'||!navigator.onLine){set('status','Online play needs internet and the public game link. Practice vs bot still works offline.');return}
 const code=$('roomCode').value.trim().toUpperCase();if(join&&!/^[A-HJ-NP-Z2-9]{8}$/.test(code)){set('status','Enter the eight-character code from your friend.');return}
 const mark=++epoch;busy(true);set('status',join?'Joining room…':'Opening room…');let session;if(isPublic)waitingView(true,false);
 try{session=await send(isPublic?{action:'match',player:playerId(),kit:kit()}:join?{action:'join',code,kit:kit()}:{action:'create'});if(mark!==epoch){send({action:'leave',code:session.code,token:session.token},true).catch(()=>{});return}room={...session,isPublic};const guest=session.seat===1;mode=guest?'guest-wait':'host-wait';if(!isPublic)set('codeDisplay',room.code);waitingView(isPublic,guest);lastNet=performance.now();poll(mark)}
 catch(e){if(mark===epoch){leave(e.status?e.message:'Could not reach online play. Check your connection and try again.')}}}
async function poll(mark){if(mark!==epoch||!room)return;const host=room.seat===0,input=paused?{a:angle}:read(),base={token:room.token,code:room.code};
 let ft=fireTap,dt=dashTap;if(!host){fireTap=dashTap=false}
 try{const r=await send(host?{...base,action:'host',state:mode==='host'?g:null}:{...base,action:'guest',input});
 if(mark!==epoch)return;lastNet=performance.now();
 if(host){if(mode==='host-wait'&&r.joined)start('host',A.fresh(kit(),r.kit),0);remote=r.input||{}}
 else if(r.state){if(mode==='guest-wait')start('guest',r.state,1);else{guestPrev=g;sampleAt=performance.now();g=r.state}}}
 catch(e){if(mark!==epoch)return;if(!host){fireTap=fireTap||ft;dashTap=dashTap||dt}if(e.status||performance.now()-lastNet>15000){if(didEnd){room=null;return}leave(e.status?e.message:'Connection lost. Press Play to search again, or create a friend room.');return}set(mode.endsWith('wait')?'waitNote':'hint','Reconnecting…')}
 if(mark===epoch)timer=setTimeout(()=>poll(mark),mode==='host-wait'&&room?.isPublic?1400:mode.endsWith('wait')?450:130)}
$('play').onclick=()=>connect(false,true);$('host').onclick=()=>connect(false);$('joinForm').onsubmit=e=>{e.preventDefault();connect(true)};$('practice').onclick=()=>{leave();start('practice',A.fresh(kit(),'pulse'),0)};
$('cancel').onclick=()=>leave();$('copy').onclick=async()=>{const u=new URL(location.href);u.search='';u.hash='';u.searchParams.set('room',room.code);try{await navigator.clipboard.writeText(u.href);set('waitNote','Invite copied. Send it to one friend.')}catch{set('waitNote','Share this room code: '+room.code)}};
const invite=new URLSearchParams(location.search).get('room');if(invite){$('roomCode').value=invite.slice(0,8).toUpperCase();set('status','Got an invite? Select a loadout, then choose Join room.')}
function menu(){if(!active()||didEnd)return;paused=!paused;release();unlock();$('overlay').hidden=!paused;if(paused){set('overline','MATCH MENU');set('overTitle',mode==='practice'?'Paused':'Match menu');set('overCopy',mode==='practice'?'Your practice match is paused.':'Your opponent is still playing. The match clock keeps running.');set('again','Resume match')}}
function finish(){if(didEnd)return;didEnd=true;paused=false;release();unlock();$('overlay').hidden=false;set('overline','FINAL SCORE  /  CYAN '+g.score[0]+' : '+g.score[1]+' EMBER');set('overTitle',g.win===seat?'Victory!':'Match complete');set('overCopy',g.win===seat?'You took five rounds in the Switchyard.':(mode==='practice'?'The practice bot':'Your opponent')+' took five rounds.');set('again',mode==='practice'?'Play again':'Return to lobby');$('toLobby').hidden=mode!=='practice'}
$('toLobby').onclick=()=>{leave()};$('again').onclick=()=>{if(!didEnd)return menu();if(mode==='practice')start('practice',A.fresh(kit(),'pulse'),0);else leave()};$('exit').onclick=()=>{$('toLobby').hidden=false;menu()};
const controls=['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','ShiftLeft','ShiftRight'];
window.addEventListener('keydown',e=>{if(e.code==='Escape'&&active()&&!e.repeat){menu();return}if(!free()||!controls.includes(e.code))return;e.preventDefault();keys.add(e.code);if(!e.repeat&&e.code.startsWith('Shift'))dashTap=true;if(!e.repeat&&e.code==='Space')fireTap=true});window.addEventListener('keyup',e=>keys.delete(e.code));
function aim(dx){angle=A.wrap(angle+Math.max(-160,Math.min(160,dx))*.0036)}
canvas.onpointerdown=e=>{if(!free())return;if(e.pointerType==='mouse'){if(e.button!==0)return;held=fireTap=true;if(!document.pointerLockElement){swipe={id:e.pointerId,x:e.clientX};try{const p=canvas.requestPointerLock?.();p?.catch?.(()=>{})}catch{}}}else{swipe={id:e.pointerId,x:e.clientX};canvas.setPointerCapture(e.pointerId)}};
document.addEventListener('pointermove',e=>{if(!free())return;if(document.pointerLockElement===canvas){aim(e.movementX);return}if(swipe?.id===e.pointerId){aim(e.clientX-swipe.x);swipe.x=e.clientX}});
function up(e){if(e.pointerType==='mouse'||e.target===$('fire'))held=false;if(swipe?.id===e.pointerId)swipe=null;if(stick===e.pointerId){stick=null;joy=[0,0];$('pad').firstElementChild.style.transform=''}}
document.addEventListener('pointerup',up);document.addEventListener('pointercancel',up);window.addEventListener('blur',()=>{release();if(mode==='practice'&&free())menu()});
function moveStick(e){if(stick!==e.pointerId)return;const b=$('pad').getBoundingClientRect(),x=(e.clientX-b.left-b.width/2)/(b.width*.38),y=(e.clientY-b.top-b.height/2)/(b.height*.38),n=Math.max(1,Math.hypot(x,y));joy=[x/n,y/n];$('pad').firstElementChild.style.transform='translate('+joy[0]*b.width*.30+'px,'+joy[1]*b.height*.30+'px)'}
$('pad').onpointerdown=e=>{if(!free()||stick!==null)return;stick=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);moveStick(e)};$('pad').onpointermove=moveStick;$('fire').onpointerdown=e=>{if(free()){e.currentTarget.setPointerCapture(e.pointerId);held=fireTap=true}};$('dash').onpointerdown=e=>{if(free())dashTap=true};
function hud(){const p=g.p[seat];set('pointsA',g.score[0]);set('pointsB',g.score[1]);set('clock',g.ot?'OT':g.phase==='live'?'0:'+String(Math.ceil(g.time)).padStart(2,'0'):'R'+g.round);set('pilot',seat?'EMBER PILOT':'CYAN PILOT');set('shield',p.hp+' SHIELD');$('bar').value=p.hp;set('gear',p.kit.toUpperCase());set('dashText',p.dash>0?'DASH '+p.dash.toFixed(1)+'s':'DASH READY');
 set('announce',g.phase==='ready'?'ROUND '+g.round+'  /  '+Math.max(1,Math.ceil(g.time)):g.phase==='round'?(g.win<0?'DRAW':g.win===seat?'ROUND WON':'ROUND LOST'):g.phase==='live'&&g.ot?'SUDDEN DEATH':'');
 if(p.hit>lastHit)hitUntil=performance.now()+180;lastHit=p.hit;set('cross',performance.now()<hitUntil?'×':'＋');if(g.phase==='end')finish()}
function frame(t){const dt=Math.min(.06,(t-(lastTime||t))/1000);lastTime=t;
 if(active()){if(g.round!==lastRound){angle=g.p[seat].a;lastRound=g.round;release();lastHit=0}
 if(free())angle=A.wrap(angle+((+keys.has('ArrowRight'))-(+keys.has('ArrowLeft')))*2.35*dt);
 if(mode==='practice'&&!paused){A.tick(g,read(),A.bot(g,t/1000,dt),dt);fireTap=dashTap=false}
 if(mode==='host'){A.tick(g,paused?{a:angle}:read(),remote,dt);fireTap=dashTap=false}
 let shown=g;if(mode==='guest'&&guestPrev?.round===g.round&&guestPrev.phase==='live'&&g.phase==='live'){const k=A.clamp((t-sampleAt)/145,0,1);shown={...g,p:g.p.map((v,i)=>({...v,x:guestPrev.p[i].x+(v.x-guestPrev.p[i].x)*k,y:guestPrev.p[i].y+(v.y-guestPrev.p[i].y)*k}))}}
 DuelView.draw(shown,seat,t/1000,false,angle);hud()}else DuelView.draw(g,0,t/1000,true);requestAnimationFrame(frame)}
window.addEventListener('pagehide',()=>{if(room){const old=room;room=null;send({action:'leave',token:old.token,code:old.code},true).catch(()=>{})}});
window.addEventListener('pageshow',e=>{if(e.persisted)leave()});
if('serviceWorker'in navigator&&['https:','http:'].includes(location.protocol))navigator.serviceWorker.register('./sw.js').catch(()=>{});requestAnimationFrame(frame);
})();
