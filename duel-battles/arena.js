/* Original Switchyard arena and deterministic duel rules. Distances are grid cells. */
(function(root){
 const map=[
 '33333333333333333',
 '3...............3',
 '3...11.....22...3',
 '3...11.....22...3',
 '3.......3.......3',
 '3..2..1...2..1..3',
 '3..2.........1..3',
 '3...............3',
 '3..1.........2..3',
 '3..1..2...1..2..3',
 '3.......3.......3',
 '3...22.....11...3',
 '3...22.....11...3',
 '3...............3',
 '33333333333333333'];
 const TAU=2*Math.PI,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),clamp=(n,l,h)=>Math.max(l,Math.min(h,n)),tile=(x,y)=>map[Math.floor(y)]?.[Math.floor(x)]||'3',wall=(x,y)=>tile(x,y)!=='.';
 const specs={pulse:{damage:24,delay:.30},comet:{damage:52,delay:.83}};
 const spawn=(seat,kit)=>({x:seat?14.5:2.5,y:7.5,a:seat?Math.PI:0,hp:100,cd:0,dash:0,shot:0,hit:0,kit:kit==='comet'?'comet':'pulse'});
 function fresh(k0='pulse',k1='pulse'){return {phase:'ready',time:2.4,round:1,score:[0,0],win:-1,ot:false,p:[spawn(0,k0),spawn(1,k1)]}}
 function open(x,y){return !wall(x-.21,y-.21)&&!wall(x+.21,y-.21)&&!wall(x-.21,y+.21)&&!wall(x+.21,y+.21)}
 function slide(p,dx,dy){if(open(p.x+dx,p.y))p.x+=dx;if(open(p.x,p.y+dy))p.y+=dy}
 function move(p,u,dt){p.a=Number.isFinite(u.a)?wrap(u.a):p.a;const f=clamp(u.f||0,-1,1),s=clamp(u.s||0,-1,1),n=Math.max(1,Math.hypot(f,s)),c=Math.cos(p.a),t=Math.sin(p.a);
   const dx=(c*f-t*s)/n,dy=(t*f+c*s)/n;slide(p,dx*dt*3,dy*dt*3);
   if(u.dash&&p.dash<=0){for(let k=0;k<10;k++)slide(p,(f||s?dx:c)*.13,(f||s?dy:t)*.13);p.dash=3.5}
 }
 function cast(x,y,dx,dy){let ix=Math.floor(x),iy=Math.floor(y);const sx=dx<0?-1:1,sy=dy<0?-1:1,ax=Math.abs(1/(dx||1e-12)),ay=Math.abs(1/(dy||1e-12));let tx=(dx<0?x-ix:ix+1-x)*ax,ty=(dy<0?y-iy:iy+1-y)*ay;
 for(let k=0;k<46;k++){let d,side;if(tx<ty){d=tx;tx+=ax;ix+=sx;side=0}else{d=ty;ty+=ay;iy+=sy;side=1}const type=tile(ix,iy);if(type!=='.'){const v=side?x+d*dx:y+d*dy;return {d:Math.max(.01,d),side,type,u:v-Math.floor(v)}}}return {d:40,side:0,type:'3',u:0}}
 function shot(p,t){if(p.cd>0)return 0;p.cd=specs[p.kit].delay;p.shot++;
 const dx=t.x-p.x,dy=t.y-p.y,c=Math.cos(p.a),s=Math.sin(p.a),along=dx*c+dy*s,off=Math.abs(dx*s-dy*c);
 if(along>0&&off<.37&&along-Math.sqrt(.37*.37-off*off)<cast(p.x,p.y,c,s).d){p.hit++;return specs[p.kit].damage}return 0}
 function closeRound(g,i){g.win=i;if(i>=0)g.score[i]++;g.phase=g.score.some(n=>n===5)?'end':'round';g.time=2.2}
 function tick(g,u,v,dt){dt=clamp(dt,0,.06);if(g.phase==='end')return;
 if(g.phase!=='live'){g.time-=dt;if(g.time>0)return;if(g.phase==='round'){g.round++;g.p=[spawn(0,g.p[0].kit),spawn(1,g.p[1].kit)];g.phase='ready';g.time=1.65;g.ot=false;g.win=-1;}else{g.phase='live';g.time=45}return}
 const us=[u||{},v||{}];g.p.forEach((p,i)=>{p.cd=Math.max(0,p.cd-dt);p.dash=Math.max(0,p.dash-dt);move(p,us[i],dt)});
 const a=us[0].fire?shot(g.p[0],g.p[1]):0,b=us[1].fire?shot(g.p[1],g.p[0]):0;g.p[0].hp=Math.max(0,g.p[0].hp-b);g.p[1].hp=Math.max(0,g.p[1].hp-a);
 if(!g.p[0].hp||!g.p[1].hp){closeRound(g,g.p[0].hp?0:g.p[1].hp?1:-1);return}
 if(!g.ot){g.time=Math.max(0,g.time-dt);if(!g.time){if(g.p[0].hp!==g.p[1].hp)closeRound(g,g.p[0].hp>g.p[1].hp?0:1);else{g.ot=true;g.p.forEach(p=>p.hp=1)}}}
 }
 function pathTo(p,t){const start=[p.x|0,p.y|0],goal=[t.x|0,t.y|0],key=(x,y)=>y*32+x,q=[[...start,null]],seen=new Set([key(...start)]);for(let i=0;i<q.length;i++){const [x,y,first]=q[i];if(x===goal[0]&&y===goal[1])return first;for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const xx=x+a,yy=y+b,k=key(xx,yy);if(!seen.has(k)&&!wall(xx,yy)){seen.add(k);q.push([xx,yy,first||[xx+.5,yy+.5]])}}}return null}
 function bot(g,clock,dt){const p=g.p[1],t=g.p[0],dx=t.x-p.x,dy=t.y-p.y,dist=Math.hypot(dx,dy),visible=cast(p.x,p.y,dx/(dist||1),dy/(dist||1)).d>dist-.2;let aim=Math.atan2(dy,dx);
 if(!visible){const next=pathTo(p,t);if(next)aim=Math.atan2(next[1]-p.y,next[0]-p.x)}else aim+=.068*Math.sin(clock*2.5)+.035*Math.cos(clock*5.4);
 const diff=wrap(aim-p.a);return {a:wrap(p.a+clamp(diff,-2.35*dt,2.35*dt)),f:visible?(dist>7?.65:dist<2?-.45:0):Math.abs(diff)<1?.8:0,s:visible?.6*Math.sin(clock*1.4):0,fire:visible&&Math.abs(diff)<.14&&Math.sin(clock*2)>-.35&&g.time<44.1};
 }
 const api={map,TAU,wrap,clamp,tile,cast,move,open,fresh,tick,bot,specs};root.DuelArena=api;if(typeof module==='object')module.exports=api;
})(globalThis);
