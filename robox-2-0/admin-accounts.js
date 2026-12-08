// Admin secrets live inside one saved profile, never in a browser-wide admin key.
window.createRoboxAdminAccounts = function ({api,getSession,readAccounts,readSavedAccount,saveProfile,onMessage}) {
  const origin=api?new URL(api).origin:'',endpoint=origin+'/api/admin';
  const secret=()=>crypto.randomUUID()+crypto.randomUUID();
  let panel=null,blocked=false;
  const pending=new Set(),deleting=new Set();
  const valid=a=>a&&/^[a-zA-Z0-9_-]{20,80}$/.test(a.id||'')&&/^[a-zA-Z0-9_-]{60,160}$/.test(a.key||'')&&/^[a-zA-Z0-9_-]{60,160}$/.test(a.token||'');
  function current(id){
    const {profile,mode}=getSession(),saved=readSavedAccount();
    if(blocked||mode!=='account'||saved?.username!==profile.name||deleting.has(profile.adminAccess?.id))throw new Error('Sign into the intended BlockVerse account first.');
    if(id&&profile.adminAccess?.id!==id)throw new Error('The account changed. Reopen Admin from the current account.');
    if(id&&readAccounts()[profile.name.toLowerCase()]?.profile?.adminAccess?.id!==id)throw new Error('This account is no longer available.');
    return profile;
  }
  function ensureIdentity(){
    const profile=current();
    if(!valid(profile.adminAccess)){
      const previous=profile.adminAccess;
      profile.adminAccess={id:crypto.randomUUID(),key:secret(),token:secret()};
      try{saveProfile();if(readSavedAccount()?.profile?.adminAccess?.id!==profile.adminAccess.id)throw new Error('Account was not saved.');}
      catch(e){profile.adminAccess=previous;throw new Error('Allow browser storage and save this account before activating admin access.');}
    }
    return profile;
  }
  function close(){
    if(panel){try{panel.window.postMessage({type:'robox-admin-closed',channel:panel.channel},origin);panel.window.close();}catch{}panel=null;}
  }
  async function request(profile,payload){
    const a=profile.adminAccess;if(!valid(a))throw new Error('This account has no saved admin identity.');
    const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...payload,accountId:a.id,accountKey:a.key,accountName:profile.name,token:a.token}),signal:AbortSignal.timeout(15000)});
    const result=await response.json();if(!response.ok)throw new Error(result.error||'Admin request failed.');
    // The panel never receives or retains account credentials.
    const {token,...safe}=result;return safe;
  }
  function open(activation=''){
    try{
      if(!api||location.protocol==='file:')throw new Error('Open the public BlockVerse website to use online admin tools.');
      const profile=ensureIdentity();close();
      const channel=crypto.randomUUID(),target=new URL('/admin',origin);
      target.hash=new URLSearchParams({bridge:channel,origin:location.origin}).toString();
      const child=window.open(target.href,'robox-admin-'+channel);
      if(!child)throw new Error('Allow pop-ups for BlockVerse, then press Open Admin Panel again.');
      panel={window:child,channel,accountId:profile.adminAccess.id,activation};
      onMessage('Admin tools opened for '+profile.name+'. Switching accounts closes this panel.');
    }catch(e){onMessage(e.message);}
  }
  window.addEventListener('message',event=>{
    const active=panel,m=event.data;
    if(!active||event.source!==active.window||event.origin!==origin||!m||m.channel!==active.channel)return;
    const send=message=>{if(panel===active&&!active.window.closed)active.window.postMessage({...message,channel:active.channel},origin);};
    let profile;try{profile=current(active.accountId);}catch{close();return;}
    if(m.type==='robox-admin-ready'){send({type:'robox-admin-init',accountName:profile.name,activation:active.activation});active.activation='';return;}
    if(m.type!=='robox-admin-request'||typeof m.requestId!=='string'||!m.payload||!['status','redeem','bindLegacy','hide','restore','control','release','spawn','ban','unban'].includes(m.payload.action))return;
    const job=request(profile,m.payload);pending.add(job);
    job.then(result=>{try{current(active.accountId);send({type:'robox-admin-response',requestId:m.requestId,result});}catch{close();}})
      .catch(error=>send({type:'robox-admin-response',requestId:m.requestId,error:error.message}))
      .finally(()=>pending.delete(job));
  });
  window.addEventListener('storage',event=>{
    if(['robox-account','robox-accounts',null].includes(event.key)){
      const {profile,mode}=getSession(),saved=readSavedAccount();
      if(mode==='account'&&(saved?.username!==profile.name||saved?.profile?.adminAccess?.id!==profile.adminAccess?.id)){blocked=true;close();}
    }
  });
  window.addEventListener('pagehide',close);
  return {
    open,
    sessionChanged(){close();blocked=false;},
    async revokeForDeletion(account){
      const id=account?.profile?.adminAccess?.id;if(!id)return false;
      if(!valid(account.profile.adminAccess))throw new Error('This account’s admin identity is damaged. Restore its saved data before deleting it.');
      deleting.add(id);if(panel?.accountId===id)close();
      try{
        await Promise.allSettled([...pending]);
        await request(account.profile,{action:'revokeAccount'});
        return true;
      }catch(e){throw new Error('Account not deleted. Connect to the internet so its admin access can be removed. '+e.message);}
      finally{deleting.delete(id);}
    }
  };
};
