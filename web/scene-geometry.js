// Original procedural 3D sculpture. Coordinates are synthetic, never contact data.
const TAU=Math.PI*2;
export const add=(a,b)=>a.map((v,i)=>v+b[i]);
export const sub=(a,b)=>a.map((v,i)=>v-b[i]);
export const mul=(a,s)=>a.map(v=>v*s);
export const dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0);
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const unit=a=>mul(a,1/(Math.hypot(...a)||1));
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const path=t=>[(1.78+.74*Math.cos(3*t))*Math.cos(2*t),(1.78+.74*Math.cos(3*t))*Math.sin(2*t),.87*Math.sin(3*t)];
const frame=t=>{const p=path(t), tangent=unit(sub(path(t+.001),path(t-.001))),radial=unit([Math.cos(2*t),Math.sin(2*t),.2*Math.sin(3*t)]),n=unit(sub(radial,mul(tangent,dot(radial,tangent)))),b=unit(cross(tangent,n));const a=.37+.33*Math.sin(t*2);return {p,n:add(mul(n,Math.cos(a)),mul(b,Math.sin(a))),b:add(mul(b,Math.cos(a)),mul(n,-Math.sin(a)))};};
// Eight-sided chamfered rectangular cross-section, not particles or sprites.
const section=[[-.34,-.105], [.34,-.105],[.42,-.055],[.42,.055],[.34,.105],[-.34,.105],[-.42,.055],[-.42,-.055]];
const sectionMaterial=[0,1,2,1,0,1,3,1];
export function geometry(segments=180){
  const rings=Array.from({length:segments},(_,i)=>{
    const {p,n,b}=frame(i/segments*TAU);
    return section.map(([x,y])=>add(p,add(mul(n,x),mul(b,y))));
  });
  const faces=[];
  for(let i=0;i<segments;i++){
    const next=(i+1)%segments;
    for(let j=0;j<section.length;j++){
      const k=(j+1)%section.length;
      const points=[rings[i][j],rings[next][j],rings[next][k],rings[i][k]];
      const n=unit(cross(sub(points[3],points[0]),sub(points[1],points[0])));
      const material=j===2||j===6?4:sectionMaterial[j];
      faces.push({points,n,material,index:i,side:j});
    }
  }
  return faces;
}
export function rotate(v,yaw,pitch,roll=-.28){let [x,y,z]=v;[x,y]=[x*Math.cos(roll)-y*Math.sin(roll),x*Math.sin(roll)+y*Math.cos(roll)];[x,z]=[x*Math.cos(yaw)+z*Math.sin(yaw),-x*Math.sin(yaw)+z*Math.cos(yaw)];[y,z]=[y*Math.cos(pitch)-z*Math.sin(pitch),y*Math.sin(pitch)+z*Math.cos(pitch)];return [x,y,z];}
const materials=[[84,137,177],[104,176,224],[18,54,83],[29,74,108],[236,48,56]];
const key=unit([-3,5,7]),fill=unit([4,-3,2]),half=unit(add(key,[0,0,1]));
const specularStrength=[95,40,95,95,45];
export function shade(n,material,z){const a=materials[material],diff=Math.max(0,dot(n,key)),rim=Math.pow(1-Math.abs(n[2]),2),spec=Math.pow(Math.max(0,dot(n,half)),28),back=Math.max(0,dot(n,fill));const light=.44+diff*.74+back*.16+rim*.12;const color=a.map((v,i)=>Math.round(clamp(v*light+spec*specularStrength[material]+z*2+(i===2?5:0),0,255)));return material===1?mixColor(color,[104,187,241],.34):color;}
function mixColor(from,to,amount){
  return from.map((value,i)=>Math.round(value+(to[i]-value)*amount));
}

export function projectScene(faces,{width,height,yaw=.42,pitch=-.22,scale=1,cx=.73,cy=.51}){
  const size=Math.min(width*(width<900?.22:.17),height*.28)*scale;
  const project=point=>{
    const perspective=8/(8-point[2]);
    return [width*cx+point[0]*size*perspective,height*cy-point[1]*size*perspective,point[2]];
  };
  const projected=faces.map(face=>{
    const points=face.points.map(point=>rotate(point,yaw,pitch));
    const normal=rotate(face.n,yaw,pitch);
    const depth=points.reduce((total,point)=>total+point[2],0)/4;
    const color=shade(normal,sectionMaterial[face.side],depth);
    return {points:points.map(project),depth,normal,color,material:face.material,
      index:face.index,side:face.side};
  });

  const faceCount=projected.length;
  const sides=section.length;
  for(let i=0;i<faceCount;i++){
    const face=projected[i];
    if(face.material===4){
      const litRed=shade(face.normal,4,face.depth);
      const glint=Math.pow(Math.max(0,dot(face.normal,half)),8);
      face.startColor=projected[i-1].color;
      face.endColor=projected[i+1].color;
      face.emberColor=mixColor(litRed,[240,0,17],.94);
      face.glowColor=mixColor([255,12,27],[255,35,44],glint);
    }else{
      const prev=projected[(i-sides+faceCount)%faceCount];
      const next=projected[(i+sides)%faceCount];
      face.startColor=prev.material===face.material?mixColor(face.color,prev.color,.5):face.color;
      face.endColor=next.material===face.material?mixColor(face.color,next.color,.5):face.color;
    }
  }
  return projected.sort((a,b)=>a.depth-b.depth);
}
