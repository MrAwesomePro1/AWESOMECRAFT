const ENDPOINT='https://robox-public-rooms.jburnworth.chatgpt.site/api/rooms?resource=studio';
const clone=v=>JSON.parse(JSON.stringify(v));
const canonical=v=>v&&typeof v==='object'?(Array.isArray(v)?'['+v.map(canonical).join(',')+']':'{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}'):JSON.stringify(v);
export function diff(before,after){
  const ops=[];for(const key of ['name','description','theme','size','creator','contributors'])if(canonical(before[key])!==canonical(after[key]))ops.push({type:'field',key,before:before[key]??'',after:after[key]??''});
  const a=new Map(before.objects.map(o=>[o.id,o])),b=new Map(after.objects.map(o=>[o.id,o]));
  for(const id of new Set([...a.keys(),...b.keys()]))if(canonical(a.get(id)||null)!==canonical(b.get(id)||null))ops.push({type:'object',id,before:a.get(id)||null,after:b.get(id)||null});return ops;
}
export function replay(world,ops){const copy=clone(world),map=new Map(copy.objects.map(o=>[o.id,o]));for(const op of ops){if(op.type==='field')copy[op.key]=op.after;else if(op.after)map.set(op.id,clone(op.after));else map.delete(op.id);}copy.objects=[...map.values()];return copy;}
export class TeamProject {
  constructor(hooks){this.hooks=hooks;this.access=null;this.base=null;this.sending=false;this.epoch=0;this.timer=setInterval(()=>this.sync(),2200);}
  async request(action,extra={},access=this.access){const response=await fetch(ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...access,action,...extra}),signal:AbortSignal.timeout(12000)});const result=await response.json();if(!response.ok){const e=new Error(result.error||'Team connection failed.');e.status=response.status;throw e;}return result;}
  attach(access,base){this.epoch++;this.access={...access,blocked:false};this.base=base?clone(base):null;this.hooks.status('Connecting to shared project…');}
  detach(){this.epoch++;this.access=null;this.base=null;this.hooks.status('Local project');}
  async create(world,name){const r=await this.request('create',{world,name},null);const access={projectId:r.projectId,memberId:r.memberId,token:r.token,role:r.role};this.attach(access,r.world);this.hooks.receive(r.world,r);return access;}
  async join(invite,name){const r=await this.request('join',{invite,name},null);const access={projectId:r.projectId,memberId:r.memberId,token:r.token,role:r.role};this.attach(access,null);await this.sync();return access;}
  async sync(){
    if(!this.access||this.access.blocked||this.sending||this.hooks.paused())return;
    const epoch=this.epoch,access={...this.access},sent=clone(this.hooks.world()),base=this.base?clone(this.base):null;
    this.sending=true;
    try{
      const operations=base?diff(base,sent):[];const r=await this.request('sync',{operations},access);
      if(epoch!==this.epoch)return;
      const current=clone(this.hooks.world());
      if(r.conflicts?.length){this.hooks.backup(current);this.base=clone(r.world);this.access.role=r.role;this.hooks.receive(r.world,r);this.hooks.status('Overlapping edit: your version was saved as a local conflict copy. Shared version loaded.');return;}
      const later=base?diff(sent,current):[];this.base=clone(r.world);this.access.role=r.role;
      const merged=replay(r.world,later);const changed=canonical(current)!==canonical(merged);
      if(changed||!base)this.hooks.receive(merged,r);else this.hooks.members(r);
      this.hooks.status(later.length?'Sending edits…':'Shared project synced');this.hooks.save();
    }catch(e){if(epoch!==this.epoch)return;if(e.status===403||e.status===404){
      this.hooks.backup(this.hooks.world());
      try{const r=await this.request('sync',{operations:[]},access);if(epoch!==this.epoch)return;this.base=clone(r.world);this.access.role=r.role;this.hooks.receive(r.world,r);this.hooks.status('Permissions changed. Your previous edits were saved in a local copy.');}
      catch{if(epoch!==this.epoch)return;this.access.role='viewer';this.access.blocked=true;this.hooks.locked(e.message);this.hooks.status(e.message);this.hooks.save();}
    }else this.hooks.status('Connection interrupted. Edits stay on this device and retry when connected.');}
    finally{this.sending=false;}
  }
}
