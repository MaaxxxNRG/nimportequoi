// Les petits graphiques de Datactu, dessinés à la fabrication du site.
const el=(tag,at={},parent)=>{const e={tag,at:{...at},c:[],setAttribute(k,v){this.at[k]=v},appendChild(x){this.c.push(x)}};if(parent)parent.appendChild(e);return e};
const NS="",document={createElementNS:(n,t)=>el(t)},css=v=>`var(${v})`,mixC=(a,b,t)=>`color-mix(in srgb,${a},${b} ${Math.round(t*100)}%)`;
const PAL=()=>[css("--s1"),css("--s2"),css("--ink-2"),mixC(css("--s1"),css("--card"),.5),mixC(css("--s2"),css("--card"),.5),css("--ink-3"),mixC(css("--s1"),css("--ink"),.45),mixC(css("--s2"),css("--ink"),.45)];
const n=v=>typeof v==="number"?+v.toFixed(2):v;
const txt=e=>{const a={...e.at};if(a.height<0){a.height=-a.height;a.y=54-a.height}let st="";for(const k of["fill","stroke"])if(String(a[k]||"").includes("var(")){st+=`${k}:${a[k]};`;delete a[k]}
  if(e.tag==="path"&&a.d)a.d=a.d.replace(/-?\d+\.\d{3,}/g,x=>(+x).toFixed(1));
  return`<${e.tag}${Object.entries(a).map(([k,v])=>` ${k}="${n(v)}"`).join("")}${st?` style="${st}"`:""}${e.tag==="path"?' vector-effect="non-scaling-stroke"':""}>${e.c.map(txt).join("")}</${e.tag}>`};
/* ============ MINI (archives) ============ */
function mini(day){
  const s=document.createElementNS(NS,"svg");s.setAttribute("viewBox","0 0 240 56");s.setAttribute("aria-hidden","true");s.setAttribute("preserveAspectRatio","none");
  const D=day.data;
  if(day.kind==="duel"){
    const all=D.a.concat(D.b),lo=Math.min(...all),hi=Math.max(...all),n=D.a.length;
    const p=arr=>arr.map((v,i)=>(i?"L":"M")+(i/(n-1)*236+2)+","+(52-(v-lo)/(hi-lo)*48)).join("");
    el("path",{d:p(D.a),fill:"none",stroke:css("--s1"),"stroke-width":2},s);el("path",{d:p(D.b),fill:"none",stroke:css("--s2"),"stroke-width":2},s);
  }else if(day.kind==="bars"){
    const mx=Math.max(...D.rows.map(r=>r[2]));[...D.rows].sort((a,b)=>b[2]-a[2]).slice(0,8).forEach((r,i)=>el("rect",{x:i*30+2,y:54-r[2]/mx*50,width:24,height:r[2]/mx*50,rx:2,fill:i===0?css("--s2"):css("--s1")},s));
  }else if(day.kind==="panels"){
    const P=D.panels,last=P[P.length-1].rows,mx=Math.max(...P.flatMap(p=>p.rows.map(r=>+r[1]||0)))||1,bw=Math.min(24,236/(P.length*last.length+last.length));let xx=2;
    last.forEach((r,i)=>{P.forEach((p,k)=>{const q=p.rows.find(z=>z[0]===r[0]),v=q?+q[1]||0:0;el("rect",{x:xx,y:54-v/mx*50,width:bw-2,height:v/mx*50,rx:1.5,fill:k===P.length-1?css("--s2"):css("--s1"),opacity:k===P.length-1?1:.45+.4*k/P.length},s);xx+=bw});xx+=bw});
  }else if(day.kind==="parts"){
    const tot=D.parts.reduce((a,p)=>a+p[1],0),pal=PAL();let x0=2;[...D.parts].sort((a,b)=>b[1]-a[1]).forEach((p,i)=>{const w=p[1]/tot*236;el("rect",{x:x0,y:16,width:Math.max(w-2,1),height:24,rx:2,fill:pal[i%pal.length]},s);x0+=w});
  }else if(day.kind==="line"){
    const S=D.series,all=S.flatMap(z=>z.v.filter(v=>v!=null)),lo=Math.min(...all),hi=Math.max(...all),n=D.x.length;
    S.slice(0,2).forEach((z,k)=>el("path",{d:z.v.map((v,i)=>v==null?"":((i?"L":"M")+(i/(n-1||1)*236+2)+","+(52-(v-lo)/((hi-lo)||1)*48))).join(""),fill:"none",stroke:k?css("--s1"):css("--s2"),"stroke-width":2},s));
  }else if(day.kind==="map"){
    const vals=Object.values(D.values).filter(v=>typeof v==="number").sort((a,b)=>a-b),lo=vals[0],hi=vals[vals.length-1];
    vals.filter((_,i)=>i%Math.ceil(vals.length/20)===0).forEach((v,i)=>el("rect",{x:2+i*12,y:8,width:10,height:40,rx:2,fill:mixC(css("--card"),css("--s1"),.12+.88*((v-lo)/((hi-lo)||1)))},s));
  }else if(day.kind==="bilan"){
    (D.items||[]).slice(0,8).forEach((it,i)=>{const x=i*30+15,u=it.dir==="up";el("path",{d:u?`M${x-9} 44 L${x+9} 14 M${x-1} 14 H${x+9} V24`:`M${x-9} 14 L${x+9} 44 M${x+9} 34 V44 H${x-1}`,fill:"none",stroke:i%2?css("--s1"):css("--s2"),"stroke-width":3.5,"stroke-linecap":"round"},s)});
  }else{
    D.rows.forEach(r=>{const h=r[0]===D.highlight;el("circle",{cx:4+(r[2]-D.min)/(D.max-D.min)*232,cy:28,r:h?6:3.5,fill:h?css("--s2"):css("--s1"),opacity:h?1:.7},s)});
  }
  return s;
}


export const petit=d=>{const s=mini(d);if(["strip","bilan"].includes(d.kind))s.setAttribute("preserveAspectRatio","xMidYMid meet");return txt(s)};
