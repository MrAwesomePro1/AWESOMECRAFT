import {setupStalls} from './stall.js?v=33-shops';
import {catalog,cleanWorld,cleanObject,cleanPart,packWorld,partCount,uid} from './model.js?v=33-shops';
import {StudioScene} from './engine.js?v=33-shops';
import {TeamProject} from './team.js?v=33-shops';
const $=id=>document.getElementById(id), clone=value=>JSON.parse(JSON.stringify(value));
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}};
const params=new URLSearchParams(location.search);let incoming=null;
try{incoming=JSON.parse(sessionStorage.getItem(params.get('from')||params.get('play'))||'null');}catch{}
// A wallet session is tab-local and consumed once. It never goes into drafts or world exports.
if(params.has('play')&&incoming?.market?.session){try{
  const copy={...incoming,market:{...incoming.market,session:null}};
  sessionStorage.setItem(params.get('play'),JSON.stringify(copy));
}catch{incoming.market.session=null;}}
const avatar=incoming?.avatar||read('robox-account',null)?.profile||{name:'Builder'};
const namespace=`robox-studio-v28-${String(avatar.name||'local').toLowerCase()}`;
let projects=read(namespace+'-projects',[]),customAssets=read(namespace+'-assets',[]);
if(!Array.isArray(projects))projects=[];if(!Array.isArray(customAssets))customAssets=[];
customAssets=customAssets.filter(a=>a&&typeof a.name==='string'&&Array.isArray(a.parts)).slice(0,100).map(a=>({...a,parts:a.parts.slice(0,80).map(cleanPart)}));
let world={name:'Untitled world',description:'Made in BlockVerse Studio',theme:'grass',size:32,creator:avatar.name||'Builder',contributors:'',studioMode:true,objects:[]},projectId=uid(),sourceId=null,sourceOwner=null;
let team=null,resumeTeam=null,roomId=null,playRoom=null,nearDoor=null,returnSpot=null;
const visiting=params.has('play'),owner=()=>!visiting&&(!team?.access||(!team.access.blocked&&team.access.role==='owner'));
const room=()=>world.objects.find(o=>o.kind==='base' && o.id===roomId);
const items=()=>room()?.furniture||world.objects;
const removeItems=ids=>{const list=items();for(let n=list.length-1;n>=0;n--)if(ids.includes(list[n].id))list.splice(n,1);};
const view=base=>base?{name:base.name+' · Inside',theme:world.theme,size:12,inside:true,objects:base.furniture}:world;
document.body.classList.toggle('visit-mode',visiting);
const canEdit=()=>!visiting&&(!team?.access||(!team.access.blocked&&team.access.role!=='viewer'));
const teamState=()=>team?.access?{access:team.access,base:team.base}:null;
let selected=[],activeAsset=null,category='All',tool='select',past=[],future=[],scene,dirty=false;
function notice(text){$('notice').textContent=text;}
function persist(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true;}catch{notice('Storage is full or unavailable. Export a world file to keep your changes.');$('saveState').textContent='Not saved — export a file';return false;}}
const snapshot=()=>JSON.stringify(world);
function checkpoint(){past.push(snapshot());if(past.length>40)past.shift();future=[];}
function autosave(){if(visiting)return;dirty=true;if(persist(namespace+'-draft',{world,projectId,sourceId,sourceOwner,teamState:teamState()})){dirty=false;$('saveState').textContent=team?.access?'Saved here · shared sync active':'Saved on this device';}}
function change(fn){if(scene?.playing)return;if(!owner()&&(room()||items().some(o=>selected.includes(o.id)&&o.kind==='base'))){notice('Only the owner can change a base.');return;}if(!canEdit()){notice('This shared project is view-only. Ask the owner for editing permission.');return;}checkpoint();fn();refresh();autosave();}
function allAssets(){return [...catalog,...customAssets];}
function renderAssets(){
  const q=$('search').value.trim().toLowerCase();const available=allAssets().filter(a=>(!room()||a.kind!=='base')&&(category==='All'||a.category===category)&&a.name.toLowerCase().includes(q));
  $('assetCount').textContent=allAssets().length+' items';$('assets').replaceChildren();$('noAssets').hidden=!!available.length;
  for(const a of available){const b=document.createElement('button');b.className='asset-card'+(activeAsset?.id===a.id?' active':'');b.title='Place '+a.name;b.setAttribute('aria-label','Place '+a.name);const icon=document.createElement('span');icon.className='asset-icon';icon.textContent=a.icon||'✦';const title=document.createElement('span');title.textContent=a.name;b.append(icon,title);b.onclick=()=>{activeAsset=a;setTool('place');renderAssets();notice(`${a.name} selected. Click or tap the platform to place it.`);};$('assets').append(b);}
}
for(const c of ['All','Bases','Shops','Food','Animals','NPCs','Nature','Props','Parts','Custom']){const b=document.createElement('button');b.textContent=c;b.classList.toggle('active',c==='All');b.onclick=()=>{category=c;for(const btn of $('categories').children)btn.classList.toggle('active',btn===b);renderAssets();};$('categories').append(b);}
$('search').oninput=renderAssets;
function setTool(next){tool=next;document.querySelectorAll('[data-tool]').forEach(b=>b.classList.toggle('active',b.dataset.tool===tool));
  const hints={select:'Click to select · Drag to orbit · Shift-drag to pan',place:activeAsset?`Place ${activeAsset.name}: click, right-click, or tap the platform`:'Choose an item from the Toolbox first.',move:'Select an object, then click the platform to move it.',erase:'Click or tap an object to delete it.'};$('toolHint').textContent=hints[tool];}
document.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>setTool(b.dataset.tool));
function pick({id,point,right,multi}){
  if(!canEdit() && (right||tool!=='select'))return;
  const protectedTarget=world.objects.some(o=>o.kind==='base' && (tool==='erase'?o.id===id:selected.includes(o.id)));
  if(!owner()&&(room()||((tool==='place'||right)&&activeAsset?.kind==='base')||(['erase','move'].includes(tool)&&protectedTarget))){notice('Only the project owner can change a base.');return;}
  if(room()&&activeAsset?.kind==='base'&&(tool==='place'||right)){notice('Choose a furnishing, not another base.');return;}
  if((tool==='place'||right)&&activeAsset&&point){
    if(room() && items().length>=32){notice('A base holds up to 32 furnishings.');return;}
    if(!room()&&world.objects.length>=400){notice('This world has 400 objects. Delete a few to add more.');return;}
    if(world.objects.reduce((n,o)=>n+partCount(o),0)+partCount(activeAsset)>6000){notice('This world reached the 6,000 model-part limit.');return;}
    const bound=room()?5.5:world.size/2;if(Math.abs(point.x)>bound||Math.abs(point.z)>bound){notice('Place inside the platform, or expand it first.');return;}
    change(()=>{const o=cleanObject({...activeAsset,x:Math.round(point.x*2)/2,z:Math.round(point.z*2)/2,dialogue:activeAsset.dialogue||(activeAsset.category==='NPCs'?'Hello! Welcome to my world.':'')});items().push(o);selected=[o.id];});notice(`${activeAsset.name} added.`);return;
  }
  if(tool==='erase'&&id){change(()=>{removeItems([id]);selected=selected.filter(s=>s!==id);});return;}
  if(tool==='move'&&selected.length&&point){const first=items().find(o=>o.id===selected[0]);const dx=Math.round(point.x*2)/2-first.x,dz=Math.round(point.z*2)/2-first.z;change(()=>items().filter(o=>selected.includes(o.id)).forEach(o=>{o.x=Math.max(room()?-5.5:-5000,Math.min(room()?5.5:5000,o.x+dx));o.z=Math.max(room()?-5.5:-5000,Math.min(room()?5.5:5000,o.z+dz));}));setTool('select');return;}
  selected=id?(multi?(selected.includes(id)?selected.filter(s=>s!==id):[...selected,id]):[id]):[];renderSelection();
}
function renderSelection(){
  selected=selected.filter(id=>items().some(o=>o.id===id));scene?.select(selected);$('selectionCount').textContent=`${selected.length} selected`;
  $('explorer').replaceChildren();
  if(!items().length){const p=document.createElement('p');p.className='muted';p.textContent='Your objects will appear here.';$('explorer').append(p);}
  for(const o of items()){const row=document.createElement('div');row.className='explorer-row'+(selected.includes(o.id)?' selected':'');const cb=document.createElement('input');cb.type='checkbox';cb.checked=selected.includes(o.id);cb.setAttribute('aria-label','Select '+o.name);cb.onchange=()=>{selected=cb.checked?[...selected,o.id]:selected.filter(id=>id!==o.id);renderSelection();};const b=document.createElement('button');b.textContent=o.name;b.onclick=()=>{selected=[o.id];setTool('select');renderSelection();};row.append(cb,b);$('explorer').append(row);}
  const o=items().find(o=>o.id===selected[0]);$('decorateBase').hidden=!owner()||o?.kind!=='base';$('manageStall').hidden=!owner()||selected.length!==1||o?.category!=='Shops';$('exitEditorBase').hidden=!room();$('properties').hidden=!o;$('nothingSelected').hidden=!!o;
  if(o){for(const [id,key] of Object.entries({objectName:'name',posX:'x',posY:'y',posZ:'z',rotation:'rotation',scale:'scale',behavior:'behavior',dialogue:'dialogue'}))$(id).value=o[key];$('tint').value=o.tint||o.parts[0]?.color||'#9f8aff';}
  for(const id of ['duplicate','delete','focus','makeAsset'])$(id).disabled=!o;
}
function refresh(){if(roomId&&!room())roomId=null;scene?.load(view(room()));$('worldName').value=world.name;$('sceneLabel').textContent=view(room()).name;$('theme').value=world.theme;$('worldSize').value=world.size;$('creator').value=world.creator||'';$('contributors').value=world.contributors||'';$('creditLine').textContent=[world.creator?'By '+world.creator:'',world.contributors?'With '+world.contributors:''].filter(Boolean).join(' · ');$('objectCount').textContent=`${items().length} ${room()?'furnishings':'objects'}`;$('emptyHint').hidden=world.objects.length>0||scene?.playing;$('undo').disabled=!past.length;$('redo').disabled=!future.length;renderSelection();applyPermissions();}
function loadProject(record){roomId=null;team?.detach();world=cleanWorld(record.world);projectId=record.projectId||uid();sourceId=record.sourceId||null;sourceOwner=record.sourceOwner||null;resumeTeam=record.teamState||null;if(team&&resumeTeam)team.attach(resumeTeam.access,resumeTeam.base);selected=[];past=[];future=[];refresh();scene?.home();autosave();}
try{scene=new StudioScene($('viewport'),pick,text=>$('playMessage').textContent=text);
  const draft=read(namespace+'-draft',null);
  if(incoming?.world)loadProject({world:incoming.world,sourceId:incoming.sourceId,sourceOwner:incoming.owner});else if(!visiting&&draft?.world)loadProject(draft);else{refresh();scene.home();}
}catch(e){notice('The 3D view could not start. Enable WebGL in your browser and reload. '+e.message);$('emptyHint').innerHTML='<h2>3D graphics unavailable</h2><p>Try a browser with WebGL 2 enabled.</p>';document.querySelectorAll('button').forEach(b=>b.disabled=true);}
$('properties').onsubmit=e=>e.preventDefault();
for(const [id,key] of Object.entries({objectName:'name',posX:'x',posY:'y',posZ:'z',rotation:'rotation',scale:'scale',behavior:'behavior',dialogue:'dialogue',tint:'tint'}))$(id).onchange=()=>{const numeric=['x','y','z','rotation','scale'].includes(key);if(!$(id).checkValidity()){notice('Check the number entered.');return;}change(()=>{for(const o of items().filter(o=>selected.includes(o.id))){o[key]=numeric?(room()&&['x','z'].includes(key)?Math.max(-5.5,Math.min(5.5,Number($(id).value))):Number($(id).value)):$(id).value;}});};
$('resetTint').onclick=()=>change(()=>items().filter(o=>selected.includes(o.id)).forEach(o=>o.tint=''));
$('worldName').onchange=()=>change(()=>world.name=$('worldName').value.trim()||'Untitled world');
$('creator').onchange=()=>change(()=>world.creator=$('creator').value.trim());
$('contributors').onchange=()=>change(()=>world.contributors=$('contributors').value.trim());
$('theme').onchange=()=>change(()=>world.theme=$('theme').value);
$('worldSize').onchange=()=>{if(!$('worldSize').checkValidity()){notice('Choose a platform size from 12 to 10,000.');return;}change(()=>world.size=Number($('worldSize').value));};
$('expand').onclick=()=>change(()=>world.size=Math.min(10000,world.size+16));
$('delete').onclick=()=>change(()=>{removeItems(selected);selected=[];});
$('duplicate').onclick=()=>{const copies=items().filter(o=>selected.includes(o.id));if(items().length+copies.length>(room()?32:400)||world.objects.reduce((n,o)=>n+partCount(o),0)+copies.reduce((n,o)=>n+partCount(o),0)>6000){notice('Too many objects or model parts to duplicate.');return;}change(()=>{selected=copies.map(o=>{const copy=cleanObject({...o,x:room()?Math.min(5.5,o.x+1):o.x+1,z:room()?Math.min(5.5,o.z+1):o.z+1});items().push(copy);return copy.id;});});};
$('undo').onclick=()=>{if(!past.length||scene?.playing||!canEdit())return;future.push(snapshot());world=JSON.parse(past.pop());refresh();autosave();};
$('redo').onclick=()=>{if(!future.length||scene?.playing||!canEdit())return;past.push(snapshot());world=JSON.parse(future.pop());refresh();autosave();};
$('focus').onclick=()=>scene?.focus(selected[0]);$('zoomIn').onclick=()=>scene?.zoom(.8);$('zoomOut').onclick=()=>scene?.zoom(1.25);$('resetCamera').onclick=()=>scene?.home();
$('newWorld').onclick=()=>{if(world.objects.length&&!confirm('Start a blank world? Save or export this project first if you want to keep it.'))return;loadProject({world:{name:'Untitled world',theme:'grass',size:32,objects:[]}});notice('A blank world, ready for your ideas.');};
function saveProject(){if(visiting||!scene||scene.playing)return false;const record={projectId,sourceId,sourceOwner,world:clone(world),teamState:teamState(),savedAt:new Date().toISOString()};const next=[record,...projects.filter(p=>p.projectId!==projectId)];if(persist(namespace+'-projects',next)){projects=next;notice('Project saved on this device. Export a file for a portable backup.');autosave();return true;}return false;}
$('saveProject').onclick=saveProject;
$('openProject').onclick=()=>{const list=$('projectList');list.replaceChildren();if(!projects.length){list.textContent='No saved projects yet. Use Save to keep your first world.';}
  for(const p of projects){const row=document.createElement('div');row.className='project-row';const open=document.createElement('button');open.textContent=p.world?.name||'Saved world';const small=document.createElement('small');small.textContent=new Date(p.savedAt).toLocaleString();open.append(small);open.onclick=()=>{if(world.objects.length&&!confirm('Open this project? Save or export the current world first to keep it.'))return;try{loadProject(p);$('projectDialog').close();notice('Project opened.');}catch(e){notice(e.message);}};const del=document.createElement('button');del.textContent='Delete';del.setAttribute('aria-label','Delete saved project '+p.world?.name);del.onclick=()=>{if(!confirm('Delete this saved project?'))return;const next=projects.filter(x=>x.projectId!==p.projectId);if(persist(namespace+'-projects',next)){projects=next;row.remove();}};row.append(open,del);list.append(row);}$('projectDialog').showModal();};
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>$(b.dataset.close).close());
$('exportWorld').onclick=()=>{try{const blob=new Blob([JSON.stringify(packWorld(world),null,2)],{type:'application/json'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=(world.name.replace(/[^a-z0-9_-]+/gi,'-')||'world')+'.roboxworld';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);notice('World file downloaded, including every custom model.');}catch(e){notice(e.message);}};
$('importWorld').onclick=()=>$('fileInput').click();
$('fileInput').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{if(f.size>4_000_000)throw new Error('Use a file smaller than 4 MB.');const w=cleanWorld(JSON.parse(await f.text()));if(world.objects.length&&!confirm('Import this world? Save or export your current world first to keep it.'))return;loadProject({world:w});notice('World imported. All of its models are ready to edit.');}catch(error){notice('Could not import: '+error.message);}finally{e.target.value='';}};
$('makeAsset').onclick=()=>{if(!selected.length)return;$('assetDialog').showModal();$('assetName').focus();};
$('assetForm').onsubmit=e=>{e.preventDefault();const items=items().filter(o=>selected.includes(o.id));if(!items.length)return;const count=items.reduce((n,o)=>n+o.parts.length,0);if(count>80){notice('Select up to 80 model parts for one reusable asset.');return;}if(customAssets.length>=100){notice('Your Toolbox has 100 custom assets.');return;}
  const center={x:items.reduce((n,o)=>n+o.x,0)/items.length,y:Math.min(...items.map(o=>o.y)),z:items.reduce((n,o)=>n+o.z,0)/items.length};
  const parts=items.flatMap(o=>o.parts.map(p=>{const a=o.rotation*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return cleanPart({...p,x:o.x-center.x+(p.x*c+p.z*s)*o.scale,y:o.y-center.y+p.y*o.scale,z:o.z-center.z+(-p.x*s+p.z*c)*o.scale,sx:p.sx*o.scale,sy:p.sy*o.scale,sz:p.sz*o.scale,ry:p.ry+o.rotation,color:o.tint||p.color});}));
  const asset={id:uid(),name:$('assetName').value.trim()||'Custom asset',category:'Custom',icon:'✦',parts,behavior:'idle'};const next=[...customAssets,asset];if(persist(namespace+'-assets',next)){customAssets=next;activeAsset=asset;category='Custom';$('search').value='';[...$('categories').children].forEach(b=>b.classList.toggle('active',b.textContent==='Custom'));setTool('place');renderAssets();$('assetDialog').close();notice(`${asset.name} is now in your Custom Toolbox.`);}
};
function transferWorld(publish){if(visiting||(publish&&!owner())||!saveProject())return;try{const token='robox-studio-transfer-'+uid();localStorage.setItem(token,JSON.stringify({package:packWorld(world),sourceId,owner:sourceOwner,publish,projectKey:projectId}));location.href='../blockverse/?studioImport='+encodeURIComponent(token);}catch(e){notice('Could not send this world. Export a file and import it in BlockVerse.');}}
$('sendWorld').onclick=()=>transferWorld(false);$('publishWorld').onclick=()=>transferWorld(true);
function togglePlay(){if(!scene)return;if(visiting&&scene.playing)return;const play=!scene.playing;if(play){playRoom=room()||null;returnSpot=null;scene.start(avatar);notice('Play test started. Changes during play are reset when you stop.');}else{scene.stop();playRoom=null;nearDoor=null;refresh();scene.home();renderSelection();notice('Back in the editor. Your objects are unchanged.');}
  document.body.classList.toggle('playing',play);$('play').textContent=play?'■ Stop test':'▶ Play test';$('playHud').hidden=!play;$('touchPad').hidden=!play;$('sceneTag').textContent=play?(visiting?'VISITING':'PLAY TEST'):'EDIT MODE';$('emptyHint').hidden=play||world.objects.length>0;$('playerLabel').textContent=(avatar.name||'Builder')+(visiting?' · Exploring':' · Play test');
  for(const id of ['openProject','saveProject','sendWorld','publishWorld','newWorld','importWorld','exportWorld','undo','redo','worldName','teamButton'])$(id).disabled=play;if(!play){$('undo').disabled=!past.length;$('redo').disabled=!future.length;applyPermissions();}scene.resize();
}
$('play').onclick=togglePlay;
for(const b of document.querySelectorAll('[data-key]')){b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);scene?.keys.add(b.dataset.key);};b.onpointerup=b.onpointercancel=()=>scene?.keys.delete(b.dataset.key);}
window.addEventListener('keydown',e=>{if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;if(document.querySelector('dialog[open]'))return;if(e.key==='Escape'&&scene?.playing){togglePlay();return;}if(e.ctrlKey||e.metaKey){if(e.key.toLowerCase()==='z'){e.preventDefault();$(e.shiftKey?'redo':'undo').click();}if(e.key.toLowerCase()==='s'){e.preventDefault();saveProject();}}else if(e.key==='Delete')$('delete').click();});
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});
function applyPermissions(){
  const editable=canEdit(),owner=!team?.access||team.access.role==='owner';document.body.classList.toggle('team-readonly',!editable);
  for(const input of document.querySelectorAll('#properties input,#properties select,#properties textarea,.world-settings input,.world-settings select'))input.disabled=!editable;
  for(const id of ['creator','contributors'])$(id).disabled=!editable||!owner;
  $('worldName').disabled=!editable;for(const id of ['expand','duplicate','delete'])$(id).disabled=!editable||(['duplicate','delete'].includes(id)&&!selected.length);
  $('publishWorld').disabled=!editable||!owner||!!scene?.playing;
  $('teamOwner').hidden=!team?.access||!owner||team.access.blocked;$('startTeam').hidden=!!team?.access;$('leaveTeam').hidden=!team?.access;$('deleteShared').hidden=!team?.access||!owner||team.access.blocked;
}
let sharedLibrary=read(namespace+'-shared',[]);if(!Array.isArray(sharedLibrary))sharedLibrary=[];
function rememberShared(){if(!team?.access)return;const record={access:clone(team.access),name:world.name};sharedLibrary=[record,...sharedLibrary.filter(p=>p.access.projectId!==record.access.projectId)];persist(namespace+'-shared',sharedLibrary);}
function backupConflict(w){const record={projectId:uid(),world:clone(w),savedAt:new Date().toISOString()};record.world.name=(record.world.name+' (conflict copy)').slice(0,32);const next=[record,...projects];if(persist(namespace+'-projects',next))projects=next;else throw new Error('Cannot store conflict copy. Export your world before reconnecting.');}
function renderMembers(r){
  const host=$('teamMembers');host.replaceChildren();for(const m of r.members||[]){const row=document.createElement('div');row.className='member-row';const name=document.createElement('span');name.textContent=m.name;const state=document.createElement('small');state.textContent=m.role+' · '+(Date.now()-m.lastSeen<15000?'online':'away');name.append(state);row.append(name);
    if(team?.access?.role==='owner'&&m.role!=='owner'){const sel=document.createElement('select');sel.setAttribute('aria-label','Permission for '+m.name);for(const [value,label]of [['editor','Can edit'],['viewer','Can view'],['remove','Remove']]){const option=document.createElement('option');option.value=value;option.textContent=label;sel.append(option);}sel.value=m.role;sel.onchange=async()=>{try{await team.request('permission',{targetId:m.id,role:sel.value});await team.sync();}catch(e){notice(e.message);}};row.append(sel);}host.append(row);}
  applyPermissions();rememberShared();
}
team=new TeamProject({world:()=>world,paused:()=>!!scene?.playing||$('assetDialog').open||!!document.activeElement?.closest('#properties,.world-settings,.world-title'),
  status:text=>{$('teamStatus').textContent=text;$('teamMessage').textContent=text;},
  backup:backupConflict,save:()=>{autosave();rememberShared();},locked:message=>{notice(message);applyPermissions();},members:renderMembers,
  receive:(next,r)=>{world=cleanWorld(next);past=[];future=[];refresh();renderMembers(r);autosave();}
});
if(resumeTeam){team.attach(resumeTeam.access,resumeTeam.base);team.sync();}
$('teamName').value=avatar.name||'Builder';
let pendingInvite=new URLSearchParams(location.hash.slice(1)).get('invite');
if(pendingInvite){history.replaceState(null,'',location.pathname+location.search);$('joinTeam').hidden=false;$('teamDialog').showModal();$('teamMessage').textContent='You have an invitation. Choose your display name and accept to join.';}
$('teamButton').onclick=()=>{applyPermissions();const host=$('sharedProjects');host.replaceChildren();for(const saved of sharedLibrary){const b=document.createElement('button');b.textContent=saved.name;b.onclick=async()=>{if(team?.access&&team.access.projectId!==saved.access.projectId)saveProject();else if(!team?.access&&world.objects.length)saveProject();sourceId=null;sourceOwner=null;projectId=uid();team.attach(saved.access,null);await team.sync();};host.append(b);}$('teamDialog').showModal();team.sync();};
async function teamAction(button,fn){button.disabled=true;try{await fn();}catch(e){notice(e.message);$('teamMessage').textContent=e.message;}finally{button.disabled=false;applyPermissions();}}
$('startTeam').onclick=()=>teamAction($('startTeam'),async()=>{saveProject();world=cleanWorld(world);if(!world.creator)world.creator=$('teamName').value.trim()||'Builder';await team.create(world,$('teamName').value);rememberShared();autosave();await team.sync();});
$('joinTeam').onclick=()=>teamAction($('joinTeam'),async()=>{if(world.objects.length)saveProject();sourceId=null;sourceOwner=null;projectId=uid();await team.join(pendingInvite,$('teamName').value);pendingInvite=null;$('joinTeam').hidden=true;rememberShared();autosave();});
$('createInvite').onclick=()=>teamAction($('createInvite'),async()=>{const r=await team.request('invite',{role:$('inviteRole').value});const url=new URL('./',location.href);url.hash=new URLSearchParams({invite:r.invite}).toString();$('inviteLink').value=url.href;});
$('copyInvite').onclick=async()=>{if(!$('inviteLink').value)return;try{await navigator.clipboard.writeText($('inviteLink').value);$('teamMessage').textContent='Invite link copied. Send it to one helper.';}catch{$('inviteLink').select();$('teamMessage').textContent='Select and copy the invite link.';}};
$('cancelInvites').onclick=()=>teamAction($('cancelInvites'),async()=>{await team.request('cancelInvites');$('inviteLink').value='';$('teamMessage').textContent='All unused invites cancelled.';});
$('leaveTeam').onclick=()=>{team.detach();projectId=uid();sourceId=null;sourceOwner=null;past=[];future=[];refresh();autosave();notice('Working on a local copy. Shared project is unchanged.');};
$('deleteShared').onclick=()=>{if(!confirm('Delete the shared project for everyone? Your current world will remain as a local copy.'))return;teamAction($('deleteShared'),async()=>{const id=team.access.projectId;await team.request('delete');sharedLibrary=sharedLibrary.filter(x=>x.access.projectId!==id);persist(namespace+'-shared',sharedLibrary);$('leaveTeam').click();});};
renderAssets();setTool('select');if(scene) {
  const selectedShop=()=>{const o=items().find(x=>x.id===selected[0]);return o?.category==='Shops'?o:null;};
  const live=visiting&&incoming?.market?.world===incoming?.world?.id&&!!incoming?.market?.world;
  const stalls=setupStalls({$,catalog,selectedShop,assets:allAssets,canManage:()=>owner()&&canEdit()&&!scene.playing,
    live,session:live?incoming.market.session:null,context:()=>({world:incoming?.market?.world,base:playRoom?.id||''}),carry:item=>scene.carry(item),
    saveStock:stock=>{const shop=selectedShop();if(!shop||!owner()||!canEdit()||scene.playing)return false;
      const before=(shop.stock||[]).reduce((a,i)=>a+i.parts.length,0),after=stock.reduce((a,i)=>a+i.parts.length,0);
      if(world.objects.reduce((n,i)=>n+partCount(i),0)-before+after>6000)return false;
      change(()=>{if(stock.length)shop.stock=stock;else delete shop.stock;});return true;}});
  scene.onStall=i=>stalls.near(i);
  window.addEventListener('keydown',e=>{if(scene.playing&&e.code==='KeyF'&&!e.repeat&&!document.querySelector('dialog[open]'))stalls.visit();});
  scene.onDoor=d=>{nearDoor=d;const b=$('baseDoor');b.hidden=!d;b.textContent=d?(d.exit?'Go outside':'Enter '+d.name)+' (E)':'';};
  function travel(){
    if(!scene.playing||!nearDoor)return;
    if(nearDoor.exit){playRoom=null;scene.load(world);scene.start(avatar);if(returnSpot)scene.player.position.copy(returnSpot);returnSpot=null;}
    else{const base=nearDoor;returnSpot=scene.player.position.clone();playRoom=base;scene.load(view(base));scene.start(avatar);scene.player.position.set(0,0,3.6);}
    nearDoor=null;$('baseDoor').hidden=true;scene.keys.clear();scene.target.copy(scene.player.position);$('sceneLabel').textContent=view(playRoom).name;
    $('playMessage').textContent=playRoom?'Inside '+playRoom.name+'. Walk to the green mat to go outside.':'Back outside.';
  }
  $('baseDoor').onclick=travel;
  window.addEventListener('keydown',e=>{if(!document.querySelector('dialog[open]')&&e.code==='KeyE'&&!e.repeat&&!/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))travel();});
  $('decorateBase').onclick=()=>{const base=items().find(o=>o.id===selected[0]&&o.kind==='base');if(!base||!owner())return;roomId=base.id;selected=[];activeAsset=null;category='All';$('categories').firstChild.click();$('search').value='';setTool('select');refresh();renderAssets();scene.home();notice('Choose an item, then tap the floor inside your base.');};
  $('exitEditorBase').onclick=()=>{selected=[roomId];roomId=null;refresh();renderAssets();scene.home();};
  if(visiting)togglePlay();
}
if('serviceWorker' in navigator&&location.protocol!=='file:'){
  navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>$('offlineState').textContent='Ready for offline use').catch(()=>$('offlineState').textContent='Offline setup unavailable');
}else $('offlineState').textContent='Open the public link to enable offline use';
window.addEventListener('offline',()=>$('offlineState').textContent='Offline · building still works');
