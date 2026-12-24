// Published receipts and prices come from BlockVerse. Drafts never move Box Money.
export function setupStalls({$,selectedShop,assets,canManage,saveStock,context,live,session,carry}){
  const fmt=n=>Number(n).toLocaleString(),node=(tag,t)=>Object.assign(document.createElement(tag),{textContent:t}),button=(t,fn)=>{const b=node('button',t);b.type='button';b.onclick=fn;return b;};
  const modal=$('stallDialog'),title=$('stallTitle'),note=$('stallNote'),list=$('stallList'),form=$('stallForm'),sel=$('stallAsset'),price=$('stallPrice');
  let nearby=null,active=null,mode='',epoch=0,page=0,busy=false,editorShop=null;
  window.addEventListener('pagehide',()=>{session=null;epoch++;if(modal.open)modal.close();});
  const msg=t=>note.textContent=t, row=()=>{const r=node('div','');r.className='stall-row';list.append(r);return r};
  const post=async(action,extra={})=>{
    if(!session||!live)throw Error('Sign in to BlockVerse and reopen the published world to use Box Money.');
    const url=new URL('/api/community',window.ROBOX_CONFIG.realtimeApi);
    const res=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:session,action,...extra}),signal:AbortSignal.timeout(15000)});
    const data=await res.json();if(!res.ok)throw Error(data.error||'Could not reach the wallet.');return data;
  };
  function open(which,heading){
    if(busy)return false;mode=which;++epoch;title.textContent=heading;form.hidden=which!=='edit';list.replaceChildren();msg('');
    if(!modal.open)modal.showModal();return true;
  }
  $('stallClose').onclick=()=>{if(!busy)modal.close()};modal.addEventListener('cancel',e=>{if(busy)e.preventDefault()});modal.addEventListener('close',()=>{mode='';epoch++;active=null;editorShop=null;});
  function editList(){
    const shop=selectedShop();if(!canManage()||!shop||shop.id!==editorShop){modal.close();return;}
    list.replaceChildren();const stock=shop.stock||[];
    if(!stock.length)list.append(node('p','No items for sale yet.'));
    for(const entry of stock){const line=row();line.append(node('strong',entry.name),node('span',fmt(entry.price)+' Box Money'),button('Edit price',()=>{sel.value=entry.id;price.value=entry.price;price.focus()}),button('Remove',()=>{saveStock(stock.filter(v=>v.id!==entry.id));editList()}));}
  }
  $('manageStall').onclick=()=>{const shop=selectedShop();if(!shop||!canManage()||!open('edit','Stock your shop'))return;
    editorShop=shop.id;sel.replaceChildren();
    const shelf=new Map(assets().filter(x=>!['Bases','Shops'].includes(x.category)).map(x=>[x.id,x]));for(const i of shop.stock||[])if(!shelf.has(i.id))shelf.set(i.id,i);
    for(const [id,item] of shelf){const opt=node('option',item.name);opt.value=id;sel.append(opt);}
    price.value=(shop.stock||[]).find(v=>v.id===sel.value)?.price||10;editList();msg('Set a price, then publish your world. Your account receives the full sale price.');
  };
  sel.onchange=()=>{price.value=selectedShop()?.stock?.find(v=>v.id===sel.value)?.price||10;};
  form.onsubmit=e=>{e.preventDefault();const shop=selectedShop();if(!canManage()||!shop||shop.id!==editorShop)return;
    const stock=shop.stock||[],previous=stock.find(v=>v.id===sel.value),asset=previous||assets().find(v=>v.id===sel.value);
    const n=price.valueAsNumber;if(!asset||!Number.isSafeInteger(n)||n<1||n>1000000){msg('Choose a whole price from 1 to 1,000,000.');return;}
    if(!previous&&stock.length>=16){msg('Remove an item before adding another. Each shop holds 16 listings.');return;}
    const item={id:asset.id,name:asset.name,price:n,parts:asset.parts.map(p=>({...p}))};
    const next=previous?stock.map(v=>v.id===item.id?item:v):[...stock,item];
    if(saveStock(next)){editList();msg(item.name+' listed for '+fmt(n)+' Box Money. Publish to update the live shop.');}else msg('This world is at its model-part limit; remove an item first.');
  };
  async function browse(feedback=''){
    if(!active)return;const rev=++epoch;list.replaceChildren();msg('Checking shop…');try{
      const online=!!live&&!!session;
      const data=online?await post('stallBrowse',active.scope):{items:(active.shop.stock||[]).map(v=>({...v,item:v.id})),balance:null};
      if(rev!==epoch||!modal.open)return;
      msg([feedback,online?'Your balance: '+fmt(data.balance)+' Box Money.':'Preview only. Sign in and visit the published world to buy.'].filter(Boolean).join(' '));
      if(!data.items.length)list.append(node('p','Nothing for sale at this shop right now.'));
      for(const item of data.items){const line=row(),buy=button(item.owned?'In backpack':item.mine?'Your listing':'Buy',()=>{
        line.replaceChildren(node('span','Buy '+item.name+' from '+item.owner+' for '+fmt(item.price)+' Box Money?'),button('Confirm purchase',()=>checkout(item)),button('Cancel',()=>browse()));
      });buy.disabled=!online||!!item.owned||!!item.mine||data.balance<item.price;
      line.append(node('strong',item.name),node('span',fmt(item.price)+' Box Money'),buy);}
    }catch(e){if(rev===epoch)msg(e.message);}
  }
  async function checkout(item){
    if(busy||!active||!modal.open)return;busy=true;$('stallClose').disabled=true;list.querySelectorAll('button').forEach(b=>b.disabled=true);msg('Checking purchase…');
    let feedback;try{const data=await post('stallBuy',{...active.scope,item:item.item,price:item.price,label:item.name});feedback=data.already?'Already in your backpack. No extra charge.':item.name+' added to your backpack. '+item.owner+' earned '+fmt(data.price)+' Box Money.';}catch(e){feedback=e.message;}finally{busy=false;$('stallClose').disabled=false;}await browse(feedback);
  }
  function visit(){if(!nearby||modal.open)return;if(!open('buy',nearby.name))return;active={shop:nearby,scope:{...context(),stall:nearby.id}};browse();}
  async function bag(){
    if(!open('bag','Your backpack'))return;const rev=epoch;
    try{const data=await post('stallBag',{page});if(rev!==epoch)return;msg('Items you bought stay on your BlockVerse account.');
      if(!data.items.length)list.append(node('p','No purchases here yet. Visit a Market Shop to get your first item.'));
      for(const item of data.items){const line=row();line.append(node('strong',item.name),button('Carry',async()=>{try{const model=await post('stallCarry',{receipt:item.receipt});if(rev!==epoch)return;carry(model);modal.close();}catch(e){if(rev===epoch)msg(e.message)}}));}
      const nav=row();if(page)nav.append(button('Previous',()=>{page--;bag()}));if(data.more)nav.append(button('Next',()=>{page++;bag()}));nav.append(button('Put item away',()=>{carry(null);modal.close();}));
    }catch(e){if(rev===epoch)msg(e.message);}
  }
  $('browseStall').onclick=visit;$('stallBag').onclick=()=>{page=0;bag()};
  return {near(shop){nearby=shop;$('browseStall').hidden=!shop;},visit};
}
