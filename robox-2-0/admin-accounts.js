// Short-lived online sessions never enter URLs or the admin popup.
window.createRoboxAdminAccounts=function({api,getSession,onMessage}){
 const origin=api?new URL(api).origin:'';let panel=null;
 function close(){if(panel){try{panel.child.close()}catch{}panel=null}}
 window.addEventListener('pagehide',close);
 window.addEventListener('storage',e=>{if(e.key==='robox-account'&&panel){try{if(JSON.parse(e.newValue)?.profile?.memberId!==panel.id)close()}catch{close()}}});
 window.addEventListener('message',async e=>{
   const p=panel,m=e.data,s=getSession();
   if(!p||e.origin!==origin||e.source!==p.child||m?.channel!==p.channel)return;
   if(!s.session||s.profile.memberId!==p.id){close();return}
   const send=v=>{if(panel===p&&!p.child.closed)p.child.postMessage({...v,channel:p.channel},origin)};
   if(m.type==='robox-admin-ready'){send({type:'robox-admin-init',accountName:s.profile.name,activation:p.activation});p.activation='';return}
   if(m.type!=='robox-admin-request'||!['redeem','status','hide','restore','control','release','spawn','ban','unban','disableText','enableText','disableVoice','enableVoice','issueLegacy','listAdminSeats','revealAdminCodes','createAdminSeat','replaceOriginalCode'].includes(m.payload?.action))return;
   try{const r=await fetch(origin+'/api/admin',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...m.payload,session:s.session}),signal:AbortSignal.timeout(15000)});const v=await r.json();if(!r.ok)throw Error(v.error||'Admin request failed.');send({type:'robox-admin-response',requestId:m.requestId,result:v})}
   catch(err){send({type:'robox-admin-response',requestId:m.requestId,error:err.message})}
 });
 return {sessionChanged:close,open(activation=''){const s=getSession();if(!origin||!s.session||location.protocol==='file:'){onMessage('Sign in with your password on the public BlockVerse website.');return}
 close();const channel=crypto.randomUUID(),url=new URL('/admin',origin);url.hash=new URLSearchParams({bridge:channel,origin:location.origin});const child=window.open(url,'blockverse-admin-'+channel);if(!child){onMessage('Allow pop-ups, then open Admin again.');return}panel={id:s.profile.memberId,channel,child,activation};onMessage('Admin opened for '+s.profile.name+'.');}};
};
