/* Switchyard: original, asset-free perspective renderer. */
(function(){
 const A=DuelArena,canvas=document.getElementById('view'),ctx=canvas.getContext('2d',{alpha:false});
 const inks={1:[[42,119,121],[74,221,187]],2:[[160,85,72],[255,157,104]],3:[[53,78,99],[176,192,166]]};
 const poly=(pts,col)=>{ctx.fillStyle=col;ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill()};
 function draw(g,seat,t,menu,angle){
 const ratio=Math.min(1,1050/Math.max(1,canvas.clientWidth)),w=Math.max(2,Math.round(canvas.clientWidth*ratio)),h=Math.max(2,Math.round(canvas.clientHeight*ratio));
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 const p=menu?{x:2.55,y:7.43,a:-.23+.045*Math.sin(t*.17)}:g.p[seat],a=menu?p.a:angle??p.a,c=Math.cos(a),s=Math.sin(a),lens=w/(2*Math.tan(.62)),cy=h*(menu?.51:.5);
 const sky=ctx.createLinearGradient(0,0,0,cy);sky.addColorStop(0,'#41667c');sky.addColorStop(.60,'#e8a181');sky.addColorStop(1,'#ffe0a2');ctx.fillStyle=sky;ctx.fillRect(0,0,w,cy+2);
 for(let i=-2;i<=2;i++){let sx=w*(.77+(A.wrap(-a)/(Math.PI*2)+i)*3.8);ctx.fillStyle='#ffe6a0';ctx.beginPath();ctx.arc(sx,cy*.44,Math.max(11,h*.068),0,7);ctx.fill()}
 for(let j=0;j<2;j++){let pts=[[0,cy]];for(let i=0;i<=70;i++){let k=a+Math.atan((w*i/70-w/2)/lens);pts.push([i*w/70,cy-h*(.08+.05*Math.sin(k*19+j)+.042*Math.cos(k*8-j)+.021*Math.sin(k*51))*(j?1:1.45)])}pts.push([w,cy]);poly(pts,j?'#ad8789':'#be9693')}
 const floor=ctx.createLinearGradient(0,cy,0,h);floor.addColorStop(0,'#808886');floor.addColorStop(1,'#344756');ctx.fillStyle=floor;ctx.fillRect(0,cy,w,h-cy);
 const proj=(x,y,z)=>{let dx=x-p.x,dy=y-p.y,d=dx*c+dy*s;return [w/2+(-dx*s+dy*c)*lens/d,cy-z*lens/d,d]};
 ctx.strokeStyle='#a0bbb64d';ctx.lineWidth=1;ctx.beginPath();
 function grid(x,y,xx,yy){let u=proj(x,y,-.52),v=proj(xx,yy,-.52);if(u[2]<.1&&v[2]<.1)return;if(u[2]<.1||v[2]<.1){let k=(.1-u[2])/(v[2]-u[2]);let near=proj(x+(xx-x)*k,y+(yy-y)*k,-.52);if(u[2]<.1)u=near;else v=near}ctx.moveTo(u[0],u[1]);ctx.lineTo(v[0],v[1])}
 for(let i=1;i<17;i++)grid(i,1,i,14);for(let i=1;i<15;i++)grid(1,i,16,i);ctx.stroke();
 const step=2,depth=new Float32Array(Math.ceil(w/step));for(let x=0;x<w;x+=step){const k=(x+.5-w/2)/lens,r=A.cast(p.x,p.y,c-s*k,s+c*k),d=r.d;depth[x/step]=d;const b=cy+.52*lens/d,sz=lens*(r.type==='3'?1.4:1.12)/d,top=b-sz,[base,trim]=inks[r.type];
 const shade=(r.side?.78:1)*Math.max(.55,1-.023*d)*(r.u<.035||r.u>.975?.76:1),rgb=(v,n)=>'rgb('+v.map(z=>Math.floor(z*n)).join(',')+')';
 ctx.fillStyle=rgb(base,shade);ctx.fillRect(x,top,step,b-top+1);ctx.fillStyle=rgb(trim,shade);ctx.fillRect(x,top,step,Math.max(1,sz*.04));ctx.fillRect(x,top+sz*.29,step,Math.max(1,sz*.055));
 if(r.type!=='3'&&r.u>.16&&r.u<.84){ctx.fillStyle=rgb(base,shade*.60);ctx.fillRect(x,top+.39*sz,step,.40*sz);if(r.u>.43&&r.u<.56){ctx.fillStyle=rgb(trim,shade);ctx.fillRect(x,top+.44*sz,step,sz*.08)}}
 ctx.fillStyle=rgb(base,shade*.65);ctx.fillRect(x,b-sz*.10,step,sz*.10+1)}
 const enemy=menu?{x:8.4,y:7.7,hp:100}:g.p[1-seat],point=proj(enemy.x,enemy.y,0),d=point[2];
 if(d>.12){let X=point[0],scale=lens/d,Y=cy+.49*scale,body=seat?'#73f4cf':'#ff956b',light='#ffffcd';
 // Paint each slice only if this pilot is in front of that column's cover.
 ctx.save();ctx.beginPath();for(let x=Math.max(0,Math.floor((X-.39*scale)/step)*step);x<Math.min(w,X+.39*scale+step);x+=step)if(depth[x/step]>d-.13)ctx.rect(x,0,step,h);ctx.clip();
 ctx.translate(X,Y);ctx.scale(scale,scale);const rect=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)};
 rect(-.22,-.31,.16,.30,'#1e3542');rect(.05,-.31,.16,.30,'#1e3542');rect(-.26,-.08,.2,.08,body);rect(.04,-.08,.22,.08,body);
 poly([[-.27,-.7],[.2,-.7],[.24,-.38],[.09,-.28],[-.18,-.32]],body);rect(-.145,-.60,.27,.13,'#243746');rect(-.05,-.575,.11,.045,light);
 rect(-.34,-.64,.105,.25,body);rect(.235,-.63,.12,.19,body);rect(.18,-.54,.16,.17,'#324852');rect(.18,-.52,.10,.055,light);
 rect(-.175,-.96,.35,.255,body);rect(-.17,-.895,.34,.095,'#183341');rect(-.12,-.875,.22,.032,'#99fff2');ctx.restore()}
 if(!menu){let kit=g.p[seat].kit,charge=g.p[seat].cd/(A.specs[kit].delay),recoil=Math.max(0,(charge-.69)*3.22),scale=Math.min(w*.42,h*.62),x=w*.72,y=h+scale*.06+recoil*scale*.054;
 ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
 poly([[-.20,0],[-.04,-.28],[.17,-.23],[.37,.04]],'#263947');
 poly([[-.23,-.07],[-.28,-.32],[-.17,-.45],[.06,-.45],[.29,-.24],[.19,-.05]],kit==='pulse'?'#4c948f':'#bd795f');
 poly([[-.28,-.32],[-.17,-.45],[.06,-.45],[.12,-.37],[-.14,-.35]],'#d2debd');
 poly([[-.19,-.32],[.10,-.34],[.21,-.25],[.01,-.12],[-.17,-.17]],'#233e4f');
 poly([[-.12,-.29],[.07,-.30],[.13,-.25],[-.07,-.23]],kit==='pulse'?'#80ffe1':'#ffc096');
 if(recoil>.4){poly([[-.24,-.41],[-.43,-.54],[-.31,-.49],[-.32,-.61],[-.16,-.43]],'#fff3bb')}ctx.restore()}
 }
 window.DuelView={draw};
})();
