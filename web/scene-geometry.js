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
function rotation(yaw,pitch,roll){
  const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
  const cr=Math.cos(roll),sr=Math.sin(roll);
  return ([x,y,z])=>{
    const across=x*cr-y*sr;
    const up=x*sr+y*cr;
    const depth=-across*sy+z*cy;
    return [across*cy+z*sy,up*cp-depth*sp,up*sp+depth*cp];
  };
}
export function rotate(v,yaw,pitch,roll=-.28){
  return rotation(yaw,pitch,roll)(v);
}

const materials=[[63,106,148],[88,143,187],[25,49,78],[28,53,85],[236,48,56]];
const key=unit([-3,5,7]),fill=unit([4,-3,2]),half=unit(add(key,[0,0,1]));
const specularStrength=[86,57,66,66,45];
const coolSpecular=[.52,.79,1];

export function shade(normal,material,depth){
  const diffuse=Math.max(0,dot(normal,key));
  const fillLight=Math.max(0,dot(normal,fill));
  const rim=(1-Math.abs(normal[2]))**2;
  const shine=Math.max(0,dot(normal,half))**17*specularStrength[material];
  const light=.30+diffuse*.69+fillLight*.20+rim*.12;
  const color=materials[material].map((channel,i)=>
    Math.round(clamp(channel*light+shine*coolSpecular[i]+depth*2,0,255))
  );
  return material===1?mixColor(color,[105,170,222],.31):color;
}
function mixColor(from,to,amount){
  return from.map((value,i)=>Math.round(value+(to[i]-value)*amount));
}

export function projectScene(faces,{width,height,yaw=.42,pitch=-.22,scale=1,cx=.73,cy=.51}){
  const size=Math.min(width*(width<900?.22:.17),height*.28)*scale;
  const project=point=>{
    const perspective=8/(8-point[2]);
    return [width*cx+point[0]*size*perspective,height*cy-point[1]*size*perspective,point[2]];
  };
  const transform=rotation(yaw,pitch,-.28);
  const vertices=new Map();
  function projectVertex(vertex){
    let point=vertices.get(vertex);
    if(!point){
      point=project(transform(vertex));
      vertices.set(vertex,point);
    }
    return point;
  }

  const projected=faces.map(face=>{
    const points=face.points.map(projectVertex);
    const normal=transform(face.n);
    const depth=points.reduce((total,point)=>total+point[2],0)/4;
    const color=shade(normal,sectionMaterial[face.side],depth);
    return {points,depth,normal,color,material:face.material,index:face.index,side:face.side};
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
      face.emberColor=mixColor(litRed,[224,13,35],.89);
      face.haloColor=mixColor(face.color,[234,32,58],.28);
      face.glowColor=mixColor([255,34,49],[255,85,96],glint);
    }else if(sectionMaterial[face.side]===1){
      const bodyFirst=face.side===1||face.side===5;
      const body=projected[i-face.side+(face.side<3||face.side===7?0:4)];
      const emitter=projected[bodyFirst?i+1:i-1];
      const glint=Math.max(0,dot(face.normal,key))**2;
      face.bevel={
        bodyFirst,
        root:mixColor(body.color,face.color,.12),
        shoulder:mixColor(face.color,[120,184,233],.18+.42*glint),
        edge:mixColor(face.color,emitter.color,.55)
      };
      face.startColor=face.color;
      face.endColor=face.color;
    }else{
      const prev=projected[(i-sides+faceCount)%faceCount];
      const next=projected[(i+sides)%faceCount];
      face.startColor=prev.material===face.material?mixColor(face.color,prev.color,.5):face.color;
      face.endColor=next.material===face.material?mixColor(face.color,next.color,.5):face.color;
    }
  }
  return projected.sort((a,b)=>a.depth-b.depth);
}
