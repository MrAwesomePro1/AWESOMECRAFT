window.blockverseCommunity=function(api,{onState,onWear,onJoin,onAccountLock,worldScope}){
 const endpoint=api?new URL('/api/community',api).href:'';
 let selectedName="",selectedProfile=null,searchId=0;let auth=null,state=null,page=0,serial=0,authEpoch=0,active=false;
 const el=id=>document.getElementById(id),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 async function post(p){if(!endpoint||location.protocol==='file:')throw Error('Open the public BlockVerse site to go online.');
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),18000);
 let r;try{r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(p),signal:controller.signal})}catch{throw Object.assign(Error('Cannot reach BlockVerse. Check your internet connection.'),{offline:true})}finally{clearTimeout(timeout)};const v=await r.json().catch(()=>({}));if(!r.ok&&r.status===403&&v.error?.startsWith('This BlockVerse account is banned.')&&p.token&&p.token===auth?.token&&active){onAccountLock?.(v.error)}if(!r.ok)throw Object.assign(Error(v.error||'The server could not complete this request.'),{status:r.status});return v}
 const social=window.blockverseSocial({session:()=>active?auth:null,state:()=>state,post,refresh});let searchTimer;const club=window.blockverseClub({api,session:()=>active?auth:null,state:()=>state,post,refresh,worldScope});let checking=false;
 async function heartbeat(){const s=auth;if(checking||!active||!s)return;checking=true;try{await post({action:'accountCheck',token:s.token})}catch(e){if(s===auth&&active&&(e.offline||e.status===401))onAccountLock?.('Online sign-in is required to use your account. You can still play offline as a guest.')}finally{checking=false}}
 setInterval(heartbeat,15000);window.addEventListener('offline',()=>{if(active)onAccountLock?.('Connection lost. Play offline as a guest, or reconnect to sign in.')});
 function clear(){writingFollow=null;profileRead++;profileNote('');club.reset();social.reset();clearTimeout(searchTimer);selectedName='';selectedProfile=null;searchId++;el('bvResults').replaceChildren();el('bvPlayer').replaceChildren();for(const id of ['bvQuery','bvFriendMessage','bvMessage']){const e=el(id);if(id==='bvQuery')e.value='';else e.textContent=''}authEpoch++;const old=auth;auth=null;active=false;state=null;page=0;serial++;if(old)post({action:'logout',token:old.token}).catch(()=>{});render()}
 async function authenticate(action,name,password,birthdate,code){const mark=++authEpoch;const v=await post({action,name,password,birthdate,code});if(mark!==authEpoch){post({action:'logout',token:v.token}).catch(()=>{});throw Error('Account changed. Please try again.')}auth=v;return v}
 async function refresh(wear=false){const s=auth;if(!s||!active)return;const n=++serial;const v=await post({action:'state',token:s.token,offset:page*25});if(n!==serial||s!==auth)return;state=v;onState(v.friends.filter(f=>f.accepted).map(f=>({id:f.name.toLowerCase(),name:f.name,room:f.room,world:f.world,adminBadge:!!f.adminBadge,program:!!f.program,verified:!!f.verified})),v.verified,v.balance,v.kidtopia,!!v.claimed,!!v.program,!!v.adminBadge);if(wear)for(const id of [v.hat,v.outfit]){const i=v.wardrobe.find(x=>x.id===id);if(i)onWear(i)}render()}
 async function act(action,p={}){const s=auth;if(!s||!active)throw Error('Sign in with your password to use online features.');const v=await post({...p,action,token:s.token});if(s!==auth)throw Error('Account changed.');await refresh(action==='equip');return v}
 const styles={hat:['cap','spikes'],outfit:['classic','stripe','hoodie','cyber']};
 function preview(i){const a=/^#[\da-f]{6}$/i.test(i.color)?i.color:'#846aff',b=/^#[\da-f]{6}$/i.test(i.accent)?i.accent:'#61dfed';const shapes={cap:'<path d="M14 36 Q14 14 33 14 Q51 14 51 36Z"/><path fill="'+b+'" d="M13 35h43q5 2 0 5H12z"/>',spikes:'<path d="M9 22l13 8 10-18 10 18 13-8-5 26H14z"/><path fill="'+b+'" d="M14 42h36v5H14z"/>',classic:'',stripe:'<path fill="'+b+'" d="M21 32h22v5H21z"/>',cyber:'<path fill="'+b+'" d="M35 23l-9 13h8l-6 12 14-18h-9z"/>',hoodie:'<path fill="'+b+'" d="M23 20q9 19 18 0l-4-5H27z"/>'};const shape=i.kind==='hat'?shapes[i.style]:'<path d="M22 17l-15 9 7 12 7-4v18h22V34l7 4 7-12-15-9q-9 7-20 0z"/>'+shapes[i.style];return '<svg aria-hidden="true" viewBox="0 0 64 64" fill="'+a+'">'+(shape||'')+'</svg>'}
 function btn(label,action,value=''){return '<button type="button" data-bv="'+action+'" data-value="'+esc(value)+'">'+esc(label)+'</button>'}
 function render(){
 club.render();social.render();const rows=el('bvRequests');if(!rows)return;
 const ready=!!auth&&active,req=state?.friends.filter(f=>!f.accepted)||[];
 rows.innerHTML=(!ready?'Sign in to send or accept friend requests.':req.length?req.map(f=>'<div><b>'+esc(f.name)+'</b> · '+(f.outgoing?'Request sent '+btn('Cancel','remove',f.name):'Wants to be friends '+btn('Accept','accept',f.name)+btn('Decline','remove',f.name))+'</div>').join(''):'No pending requests.');
 el('bvBalance').textContent=ready&&state?state.balance.toLocaleString()+' Box Money':'Sign in to shop';
 el('bvDaily').disabled=!ready||!!state?.claimed;el('bvDaily').textContent=state?.claimed?'Daily bonus claimed':'Claim 25 Box Money';
 const cards=(items,closet)=>items.map(i=>'<article>'+preview(i)+'<div><strong>'+esc(i.title)+'</strong><small>'+esc(i.kind)+' by '+esc(i.creator)+'</small><small>'+esc(i.price)+' Box Money</small></div>'+(i.owned||closet?btn(state?.[i.kind]===i.id?'Wearing':'Wear','equip',i.id):btn('Buy','buy',i.id))+'</article>').join('');
 el('bvListings').innerHTML=cards(state?.items||[],false)||'No designs on this page.';el('bvWardrobe').innerHTML=cards(state?.wardrobe||[],true)||'Your creations and purchases will appear here.';
 el('bvPrev').disabled=!page;el('bvNext').disabled=(state?.items.length||0)<25;
 }

 const badge='<span class="bv-badge" aria-label="Verified: at least 100,000 followers" title="Verified: at least 100,000 followers">✓</span>';
 let profileRead=0,liveRead=false,writingFollow=null;
 async function showPlayer(name){
 const who=auth,request=++profileRead;if(!who||!active)return;
 if(selectedName!==name){selectedProfile=null;el('bvPlayer').textContent='Loading profile…';}
 selectedName=name;
 let v;try{v=await post({action:'profile',name,token:who.token})}catch(e){
   if(request===profileRead&&who===auth&&name===selectedName){if(e.status===404){selectedName='';selectedProfile=null;el('bvPlayer').textContent='Player unavailable.';}throw e;}return;
 }
 if(who!==auth||!active||request!==profileRead||name!==selectedName)return;
 if(JSON.stringify(selectedProfile)===JSON.stringify(v))return;
 selectedProfile=v;
 el('bvPlayer').innerHTML='<h3>'+(v.adminBadge?window.bvAdminBadge:'')+(v.program?club.badge:'')+esc(v.name)+(v.verified?' '+badge:'')+'</h3><p>'+Number(v.followers).toLocaleString()+' follower'+(v.followers===1?'':'s')+'</p>'+(v.self?'Your profile':btn(v.following?'Unfollow':'Follow',v.following?'unfollow':'follow',v.name)+' '+(v.relation==='none'?btn('Send friend request','request',v.name):v.relation==='incoming'?btn('Accept friend request','accept',v.name):v.relation==='friends'?'Friends':'Request sent'))+(v.self?'':' <button type="button" data-social="wallet" data-player="'+esc(v.name)+'">Send Box Money</button> <button type="button" data-social="ask" data-player="'+esc(v.name)+'">Request Box Money</button>')+(v.channel?'<p>Viders channel: <a target="_blank" rel="noopener noreferrer" href="../awesome-delvelment/viders/index.html?channel='+encodeURIComponent(v.channel)+'">'+esc(v.channel)+'</a></p>':'')+'<h4>Published worlds</h4>'+(v.worlds.length?v.worlds.map(w=>'<div><b>'+esc(w.name)+'</b> '+esc(w.description||'')+'</div>').join(''):'No public worlds from this account yet.');}
 async function searchPlayers(n){const who=auth,term=el('bvQuery').value.trim().replace(/^@/,'');if(!term)return;
 if(!who||!active){el('bvResults').textContent='Sign in to search registered players.';return}
 if(!/^[a-z0-9_]{1,16}$/i.test(term)){el('bvResults').textContent='Use a BlockVerse username (letters, numbers or underscores).';return}
 try{const v=await post({action:'search',query:term,token:who.token});if(n!==searchId||who!==auth)return;el('bvResults').innerHTML=v.players.map(p=>'<button type="button" data-bv="profile" data-value="'+esc(p.name)+'">'+(p.adminBadge?window.bvAdminBadge:'')+(p.program?club.badge:'')+esc(p.name)+(p.followers>=100000?' ✓':'')+'</button>').join(' ')||'No registered players match that username.'}catch(e){if(n===searchId&&who===auth)el('bvResults').textContent=e.message}}
 function query(now){profileNote('');clearTimeout(searchTimer);const n=++searchId;selectedName='';selectedProfile=null;el('bvPlayer').replaceChildren();el('bvResults').replaceChildren();if(!el('bvQuery').value.trim())return;el('bvResults').textContent='Searching…';if(now)searchPlayers(n);else searchTimer=setTimeout(()=>searchPlayers(n),270)}
 el('bvQuery').addEventListener('input',e=>{if(!e.isComposing)query(false)});el('bvQuery').addEventListener('compositionend',()=>query(false));el('bvSearch').onsubmit=e=>{e.preventDefault();query(true)};
 const profileNote=message=>{el('bvFollowStatus').textContent=message;};
 el('bvMyProfile').onclick=()=>{if(!active||!auth){profileNote('Sign in to see your follower count.');return;}
   el('bvQuery').value='';query(false);showPlayer(auth.name).catch(e=>profileNote(e.message));};
 async function syncOpenProfile(){
   if(liveRead||writingFollow||!active||!selectedName||document.hidden||!el('friendsView').classList.contains('active'))return;
   liveRead=true;try{await showPlayer(selectedName)}catch{/* Keep the last confirmed profile while reconnecting. */}finally{liveRead=false;}
 }
 setInterval(syncOpenProfile,5000);
 document.addEventListener('visibilitychange',syncOpenProfile);
 for(const event of ['focus','online','pageshow'])window.addEventListener(event,syncOpenProfile);
 async function changeFollow(action,name){
   const who=auth;if(!who||!active||writingFollow||name!==selectedName)return;
   const op={who,name};writingFollow=op;profileRead++;
   try{await post({action,name,token:who.token});if(auth!==who||name!==selectedName)return;
     profileNote(action==='follow'?'Following '+name+' on your account.':'You unfollowed '+name+'.');
     await showPlayer(name);
   }catch(e){if(auth===who&&name===selectedName)profileNote(e.message);}
   finally{if(writingFollow===op)writingFollow=null;}
 }
 document.querySelector('[data-focus-player]')?.addEventListener('click',()=>requestAnimationFrame(()=>{el('bvQuery').focus();el('bvQuery').scrollIntoView({block:'center'})}));
 const form=el('bvDesigner'),kind=el('bvKind'),style=el('bvStyle');
 function draft(){return {kind:kind.value,style:style.value,color:el('bvColor').value,accent:el('bvAccent').value,title:el('bvTitle').value.trim(),price:Number(el('bvPrice').value)}}
 function options(){style.replaceChildren(...styles[kind.value].map(v=>new Option(v,v)));el('bvPreview').innerHTML=preview(draft())}
 kind.onchange=options;form.oninput=()=>el('bvPreview').innerHTML=preview(draft());options();
 const notice=(id,s)=>{el(id).textContent=s};
 form.onsubmit=async e=>{e.preventDefault();const b=form.querySelector('button');b.disabled=true;try{await act('list',draft());notice('bvMessage','Published! Buyers pay you the full listed price.');el('bvTitle').value=''}catch(e){notice('bvMessage',e.message)}finally{b.disabled=false}};
 document.addEventListener('click',async e=>{const b=e.target.closest('[data-bv]');if(!b||b.disabled)return;const action=b.dataset.bv,v=b.dataset.value,where=b.closest('#friendsView')?'bvFriendMessage':'bvMessage';b.disabled=true;
 try{if(action==='profile'){profileNote('');await showPlayer(v)}else if(action==='follow'||action==='unfollow'){await changeFollow(action,v)}else if(action==='refresh')await refresh();else if(action==='next'||action==='prev'){page=Math.max(0,page+(action==='next'?1:-1));await refresh()}
 else if(action==='open'){el('bvMarket').showModal();await refresh()}
 else if(action==='close'){el('bvMarket').close()}
 else {await act(action,['accept','remove','request'].includes(action)?{name:v}:{item:v});if(selectedName&&['request','accept','remove'].includes(action))await showPlayer(selectedName);notice(where,({request:'Friend request sent.',buy:'Purchased! The full price was paid to the creator.',equip:'Equipped on your avatar.',accept:'Friend request accepted.',remove:'Removed.',daily:'25 Box Money added.'})[action]||'Saved.')}
 }catch(e){notice(where,e.message)}finally{b.disabled=false;render()}});
 window.addEventListener('focus',()=>{if(active)refresh().catch(()=>{})});
 // Fetch transfers and channel changes made by another signed-in device while this panel is open.
 let syncingSocial=false;async function syncSocial(){if(syncingSocial||!active||document.hidden||!el('bvSocial')?.open)return;syncingSocial=true;try{await refresh()}catch{}finally{syncingSocial=false}}
 setInterval(syncSocial,4500);document.addEventListener('visibilitychange',syncSocial);
 setInterval(()=>{if(active&&!document.hidden)refresh().catch(()=>{})},60000);
 setInterval(()=>{if(active&&!document.hidden&&(el('friendsView').classList.contains('active')||el('bvMarket').open||el('bvSocial')?.open||el('robuxStoreModal')?.classList.contains('show')))refresh().catch(e=>notice(el('bvMarket').open?'bvMessage':'bvFriendMessage',e.message))},10000);
 render();
 return {clear,authenticate,post,act,refresh,session:()=>active?auth?.token:null,id:()=>auth?.id,start(){active=!!auth;state=null;render();refresh(true).catch(e=>notice('bvFriendMessage',e.message))}};
};
