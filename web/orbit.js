// Native perspective 3D scene. No external assets, network requests or inferred contact-contact edges.
const palette={Recruiters:'#ff8b90',Founders:'#d7e8f5',Engineers:'#649bc6',Leaders:'#96c5e6',Other:'#a3b7c9'};
const groups=Object.keys(palette);
const centers=[[-.77,.50,.05],[.76,.54,.1],[-.73,-.48,.05],[.75,-.46,.1],[0,0,-.75]];
function hash(s){let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return (h>>>0)/4294967296;}
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
export function mountOrbit(canvas,contacts,highlight,onSelect){
 const ctx=canvas.getContext('2d');if(!ctx)return ()=>{};
 const chosen=contacts.slice(0,600);let yaw=.22,pitch=.16,zoom=1,drag=null,projected=[],raf=0,pointer=null,width=0,height=0,last=null;
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const nodes=chosen.map(c=>{const g=Math.max(0,groups.indexOf(c.categories[0]));const a=hash(c.id+'a')*Math.PI*2,b=hash(c.id+'b')*2-1,r=.20+hash(c.id+'c')*.37,s=Math.sqrt(1-b*b);const [x,y,z]=centers[g];return {c,x:x+r*s*Math.cos(a),y:y+r*s*Math.sin(a),z:z+r*b,g,active:highlight.has(c.id)};});
 function project(x,y,z){const xx=x*Math.cos(yaw)-z*Math.sin(yaw),zz=x*Math.sin(yaw)+z*Math.cos(yaw),yy=y*Math.cos(pitch)-zz*Math.sin(pitch),depth=y*Math.sin(pitch)+zz*Math.cos(pitch);const scale=Math.min(width,height)*.55*zoom/(1.68+depth*.36);return {x:width/2+xx*scale,y:height/2-yy*scale,z:depth,scale};}
 function line(a,b,color,w=1){ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke();}
 function circle(x,y,r,fill,stroke){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke();}}
 function ring(r,tilt,color,dashed=false){ctx.beginPath();for(let i=0;i<=140;i++){const a=i/140*Math.PI*2,p=project(Math.cos(a)*r,Math.sin(a)*r*Math.sin(tilt),Math.sin(a)*r*Math.cos(tilt));i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y);}ctx.strokeStyle=color;ctx.lineWidth=1;ctx.setLineDash(dashed?[3,7]:[]);ctx.stroke();ctx.setLineDash([]);}
 function draw(time){
  if(last!==null&&!drag&&!motion.matches){
   yaw=(yaw+.17*Math.min((time-last)/1000,.1))%(Math.PI*2);
  }
  last=time;raf=0;const rect=canvas.getBoundingClientRect();width=rect.width;height=rect.height;if(!width||!height)return;const dpr=Math.min(devicePixelRatio||1,2);if(canvas.width!==Math.round(width*dpr)||canvas.height!==Math.round(height*dpr)){canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);}ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,width,height);const o=project(0,0,0),size=Math.min(width,height),core=clamp(size*.078,22,46);
  
  ring(.71,.17,'#8fb9d444');ring(1.09,.17,'#8fb9d455',true);ring(1.43,.17,'#8fb9d433');ring(1.32,1.04,'#8fb9d433');ring(1.32,-.86,'#8fb9d433');
  projected=nodes.map(n=>({...n,...project(n.x,n.y,n.z)})).sort((a,b)=>b.z-a.z);
  const target=pointer?hit(pointer):null;
  const hover=target?.c.id;
  for(const n of projected)line(o,n,n.active?'#f5666c99':hover===n.c.id?'#e1effbdf':'#8fb9d426',n.active?1.15:.7);
  for(const n of projected){const selected=hover===n.c.id,r=clamp((n.active?4.2:2.4)*n.scale/100,1.8,7);ctx.globalAlpha=n.active||selected?1:clamp(.79-n.z*.13,.55,1);ctx.beginPath();ctx.moveTo(n.x,n.y-r*1.25);ctx.lineTo(n.x+r,n.y);ctx.lineTo(n.x,n.y+r*1.25);ctx.lineTo(n.x-r,n.y);ctx.closePath();ctx.fillStyle=n.active?'#f5666c':palette[groups[n.g]];ctx.fill();if(selected||n.active){ctx.strokeStyle=selected?'#ffffff':'#ffb9bc';ctx.lineWidth=1;ctx.stroke();}ctx.globalAlpha=1;}
  const sphere=ctx.createLinearGradient(o.x-core,o.y-core,o.x+core,o.y+core);sphere.addColorStop(0,'#b5d7ed');sphere.addColorStop(.38,'#3e7196');sphere.addColorStop(1,'#09233e');circle(o.x,o.y,core,sphere,'#c4deef');circle(o.x,o.y,core+8,null,'#93bdd782');circle(o.x,o.y,core+16,null,'#93bdd733');
  ctx.save();ctx.translate(o.x,o.y);ctx.rotate(-.43);ctx.beginPath();ctx.ellipse(0,0,core*1.48,core*.35,0,0,Math.PI);ctx.strokeStyle='#c4deef';ctx.lineWidth=1.15;ctx.stroke();ctx.restore();ctx.fillStyle='#fff';ctx.font='700 11px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('YOU',o.x,o.y);ctx.font='10px monospace';ctx.fillStyle='#b5d7ed';ctx.fillText('CORE / 01',o.x,o.y+core+23);
  if(width>=340){ctx.font='11px system-ui';for(let i=0;i<groups.length;i++){if(!nodes.some(n=>n.g===i))continue;const [x,y,z]=centers[i],p=project(x*1.47,y*1.47,z),tx=clamp(p.x,50,width-50),ty=clamp(p.y,19,height-19);ctx.fillStyle=palette[groups[i]];ctx.fillText(groups[i],tx,ty);}}
  if(target){const label=target.c.name.slice(0,40);ctx.font='600 12px system-ui';const w=ctx.measureText(label).width+22,x=clamp(target.x-w/2,5,width-w-5),y=clamp(target.y-35,5,height-28);ctx.fillStyle='#09233e';ctx.strokeStyle='#b5d7ed';ctx.beginPath();ctx.roundRect(x,y,w,25,6);ctx.fill();ctx.stroke();ctx.fillStyle='#f0f5fa';ctx.fillText(label,x+w/2,y+12.5);}
  if(!motion.matches)schedule();
 }
 function schedule(){if(!raf)raf=requestAnimationFrame(draw);}const resize=new ResizeObserver(schedule);resize.observe(canvas);
 function hit(e){const rect=canvas.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top;let best=null,d=15;for(const n of projected){const dist=Math.hypot(n.x-x,n.y-y);if(dist<d){d=dist;best=n;}}return best;}
 const down=e=>{if(drag||e.button!==0)return;pointer=null;drag={id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,moved:false};canvas.setPointerCapture(e.pointerId);};
 const move=e=>{if(!drag){pointer={clientX:e.clientX,clientY:e.clientY};schedule();return;}if(drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>5)drag.moved=true;if(drag.moved){yaw+=dx*.008;pitch=clamp(pitch+dy*.008,-1.4,1.4);}drag.x=e.clientX;drag.y=e.clientY;schedule();};
 const up=e=>{if(!drag||drag.id!==e.pointerId)return;const select=!drag.moved&&e.type==='pointerup'?hit(e):null;drag=null;if(select)onSelect(select.c.id);};const leave=()=>{pointer=null;schedule();};
 const wheel=e=>{if(!canvas.matches(':focus'))return;e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.001),.65,2.4);schedule();};
 const key=e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-','Home'].includes(e.key))return;e.preventDefault();if(e.key==='ArrowLeft')yaw-=.15;if(e.key==='ArrowRight')yaw+=.15;if(e.key==='ArrowUp')pitch=clamp(pitch-.15,-1.4,1.4);if(e.key==='ArrowDown')pitch=clamp(pitch+.15,-1.4,1.4);if(['+','='].includes(e.key))zoom=clamp(zoom+.15,.65,2.4);if(e.key==='-')zoom=clamp(zoom-.15,.65,2.4);if(e.key==='Home'){yaw=.22;pitch=.16;zoom=1;}schedule();};
 const handlers={pointerdown:down,pointermove:move,pointerup:up,pointercancel:up,lostpointercapture:up,pointerleave:leave,wheel,keydown:key};for(const [k,v] of Object.entries(handlers))canvas.addEventListener(k,v,k==='wheel'?{passive:false}:false);const motionChanged=()=>{last=null;schedule();};motion.addEventListener('change',motionChanged);schedule();return ()=>{resize.disconnect();motion.removeEventListener('change',motionChanged);cancelAnimationFrame(raf);for(const [k,v] of Object.entries(handlers))canvas.removeEventListener(k,v);};
}
