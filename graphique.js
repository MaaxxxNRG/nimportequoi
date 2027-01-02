// Le graphique interactif de Datactu, repris tel quel (moteur de l'artefact Datactu).
{
const esc=t=>String(t??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
/* ============ OUTILS ============ */
const $=s=>document.querySelector(s);
const NS="http://www.w3.org/2000/svg";
const fmt=n=>Math.round(n).toLocaleString("fr-FR").replace(/ /g," ");
const fmt1=n=>n.toLocaleString("fr-FR",{minimumFractionDigits:1,maximumFractionDigits:1});
function nice(lo,hi,ticks=5){const span=hi-lo||1,raw=span/ticks,mag=10**Math.floor(Math.log10(raw)),st=[1,2,2.5,5,10].map(k=>k*mag).find(k=>k>=raw);return{lo:Math.floor(lo/st)*st,hi:Math.ceil(hi/st)*st,step:st}}
const tick=v=>{const a=Math.abs(v);return a>=1e6?fmt1(v/1e6).replace(",0","")+" M":a>=1e4?Math.round(v/1000)+" k":fmt(v)};
const signed=n=>(n>0?"+":n<0?"−":"")+fmt(Math.abs(n));
const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
function el(tag,attrs={},parent){const e=document.createElementNS(NS,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);if(parent)parent.appendChild(e);return e}
function h(tag,attrs={},html){const e=document.createElement(tag);for(const k in attrs)e.setAttribute(k,attrs[k]);if(html!=null)e.innerHTML=html;return e}
function niceDate(iso){const d=new Date(iso+"T12:00:00");return d.toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long",year:"numeric"})}
function shortDate(iso){const d=new Date(iso+"T12:00:00");return d.toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long"})}

const chart=$("#chart"),tip=$("#tip"),seg=$("#seg"),legend=$("#legend"),readout=$("#readout"),roYear=$("#roYear");
let current=0,cleanup=null;
const vw=()=>Math.round(Math.min(760,Math.max(330,chart.clientWidth||760)));

function showTip(html,x,y){
  tip.innerHTML=html;tip.classList.add("on");
  const box=chart.getBoundingClientRect(),sheet=chart.parentElement.getBoundingClientRect();
  const tw=tip.offsetWidth,th=tip.offsetHeight;
  let left=x+(box.left-sheet.left)+14,top=y+(box.top-sheet.top)-th-10;
  if(left+tw>sheet.width-8)left=x+(box.left-sheet.left)-tw-14;
  if(top<4)top=y+(box.top-sheet.top)+14;
  tip.style.left=left+"px";tip.style.top=top+"px";
}
function hideTip(){tip.classList.remove("on")}
function setSeg(options,active,on){
  seg.innerHTML="";
  options.forEach((o,i)=>{const b=h("button",{type:"button","aria-pressed":String(i===active)},o);b.onclick=()=>{[...seg.children].forEach((c,j)=>c.setAttribute("aria-pressed",String(j===i)));on(i)};seg.appendChild(b)});
}
function setLegend(items){legend.innerHTML=items.map(([c,n])=>`<span><i style="background:${c}"></i>${n}</span>`).join("")}
function setReadout(rows){readout.innerHTML=rows.map(r=>`<div class="ro"><span class="v">${r.v}</span><span class="l">${r.k?`<i class="key" style="background:${r.k}"></i>`:""}${r.l}</span></div>`).join("")}
function setTable(head,rows){
  $("#tbl").innerHTML=`<table><thead><tr>${head.map(x=>`<th scope="col">${x}</th>`).join("")}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map((c,i)=>i?`<td>${c}</td>`:`<th scope="row">${c}</th>`).join("")}</tr>`).join("")}</tbody></table>`;
}
const probe=document.createElement("i");probe.style.display="none";$("#graphique").appendChild(probe);
const css=v=>{probe.style.color=`var(${v})`;return getComputedStyle(probe).color};

/* ============ VIZ : DUEL ============ */
function vizDuel(day){
  const D=day.data,n=D.a.length,years=D.a.map((_,i)=>D.start+i);
  const W=vw(),sm=W<600,H=sm?340:430,m={t:24,r:sm?86:110,b:36,l:sm?44:56};
  const iw=W-m.l-m.r,ih=H-m.t-m.b;
  const x=i=>m.l+i/(n-1)*iw;
  let view=0,idx=n-1;
  const NL=nice(Math.min(...D.a,...D.b),Math.max(...D.a,...D.b),5),yLin=v=>m.t+(1-(v-NL.lo)/(NL.hi-NL.lo))*ih;
  const svg=el("svg",{viewBox:`0 0 ${W} ${H}`,role:"img","aria-label":`${D.aName} et ${D.bName} par an, ${years[0]} à ${years[n-1]}`});
  chart.innerHTML="";chart.appendChild(svg);
  const gGrid=el("g",{},svg),gPlot=el("g",{},svg),gAx=el("g",{},svg),gHover=el("g",{},svg);

  function draw(){
    gGrid.innerHTML="";gPlot.innerHTML="";gAx.innerHTML="";
    // x axis
    const ys=n>40?(sm?25:10):n>15?(sm?10:5):(sm?4:2);for(let yv=Math.ceil(D.start/ys)*ys;yv<=D.start+n-1;yv+=ys){const i=yv-D.start;el("text",{x:x(i),y:H-10,"text-anchor":"middle"},gAx).textContent=yv}
    el("line",{x1:m.l,x2:W-m.r,y1:H-m.b,y2:H-m.b,stroke:css("--ink"),"stroke-width":1},gAx);
    // series break
    if(D.break){const bi=D.break-D.start;
    el("line",{x1:x(bi),x2:x(bi),y1:m.t,y2:H-m.b,stroke:css("--rule"),"stroke-dasharray":"2 4"},gGrid);
    el("text",{x:x(bi)-6,y:m.t+6,"text-anchor":"end",class:"note"},gGrid).textContent=D.breakNote||"";}
    if(view===0){
      const y=yLin;
      for(let v=NL.lo;v<=NL.hi;v+=NL.step){el("line",{x1:m.l,x2:W-m.r,y1:y(v),y2:y(v),stroke:css("--grid")},gGrid);el("text",{x:m.l-10,y:y(v)+4,"text-anchor":"end"},gGrid).textContent=tick(v)}
      // gap area
      let ap=`M${x(0)},${y(D.a[0])}`;for(let i=1;i<n;i++)ap+=`L${x(i)},${y(D.a[i])}`;for(let i=n-1;i>=0;i--)ap+=`L${x(i)},${y(D.b[i])}`;ap+="Z";
      el("path",{d:ap,fill:css("--s1-wash")||"rgba(47,95,179,.12)"},gPlot);
      const line=(arr,c)=>{let d="";arr.forEach((v,i)=>d+=(i?"L":"M")+x(i)+","+y(v));const p=el("path",{d,fill:"none",stroke:c,"stroke-width":2.5,"stroke-linejoin":"round","stroke-linecap":"round"},gPlot);if(!reduce){const L=p.getTotalLength();p.style.strokeDasharray=L;p.style.strokeDashoffset=L;p.getBoundingClientRect();p.style.transition="stroke-dashoffset 1.4s cubic-bezier(.3,.6,.2,1)";p.style.strokeDashoffset=0}};
      line(D.a,css("--s1"));line(D.b,css("--s2"));
      // direct labels
      const li=Math.round(n/2);el("text",{x:x(li),y:y(D.a[li])+24,class:"lab",fill:css("--s1"),"text-anchor":"middle"},gPlot).textContent=D.aName;
      el("text",{x:x(li),y:y(D.b[li])-14,class:"lab",fill:css("--s2"),"text-anchor":"middle"},gPlot).textContent=D.bName;
      // crossing annotation
      const cx=x(n-1),cy=y(D.b[n-1]);
      el("circle",{cx,cy,r:9,fill:"none",stroke:css("--ink"),"stroke-width":1.5},gPlot);
      el("text",{x:cx+14,y:cy+4,class:"lab"},gPlot).textContent=String(years[n-1]);
      el("text",{x:cx+14,y:cy+22,class:"note"},gPlot).textContent=D.note||"";
    }else{
      const diff=D.a.map((v,i)=>v-D.b[i]);
      const ND=nice(Math.min(0,...diff),Math.max(0,...diff),4),y=v=>m.t+(1-(v-ND.lo)/(ND.hi-ND.lo))*ih;
      for(let v=ND.lo;v<=ND.hi;v+=ND.step){el("line",{x1:m.l,x2:W-m.r,y1:y(v),y2:y(v),stroke:v===0?css("--ink"):css("--grid"),"stroke-width":v===0?1.2:1},gGrid);el("text",{x:m.l-10,y:y(v)+4,"text-anchor":"end"},gGrid).textContent=v===0?"0":(v>0?"+":"")+tick(v)}
      const bw=iw/n-2;
      diff.forEach((v,i)=>{
        const y0=y(0),y1=y(v),top=Math.min(y0,y1),hgt=Math.max(Math.abs(y1-y0),v<0?3:1);
        const r=el("rect",{x:x(i)-bw/2,y:top,width:bw,height:hgt,rx:Math.min(2,bw/2),fill:v<0?css("--s2"):css("--s1"),class:"mv"},gPlot);
        if(!reduce){r.style.transformOrigin=`${x(i)}px ${y0}px`;r.style.transform="scaleY(0)";r.style.transitionDelay=(i*12)+"ms";requestAnimationFrame(()=>requestAnimationFrame(()=>r.style.transform="scaleY(1)"))}
      });
      const cx=x(n-1),cy=y(diff[n-1]);
      el("text",{x:cx-8,y:cy+30,"text-anchor":"end",class:"lab",fill:css("--s2")},gPlot).textContent=`${signed(diff[n-1])} en ${years[n-1]}`;
      el("text",{x:x(0),y:m.t+4,class:"note"},gPlot).textContent=`${D.aName} moins ${D.bName.toLowerCase()}, chaque année`;
    }
  }
  // hover
  const rule=el("line",{y1:m.t,y2:H-m.b,stroke:css("--ink"),"stroke-width":1,opacity:0},gHover);
  const dA=el("circle",{r:5,fill:css("--s1"),stroke:css("--card"),"stroke-width":2,opacity:0},gHover);
  const dB=el("circle",{r:5,fill:css("--s2"),stroke:css("--card"),"stroke-width":2,opacity:0},gHover);
  function update(i,fromPointer){
    idx=Math.max(0,Math.min(n-1,i));
    const yr=years[idx],a=D.a[idx],b=D.b[idx],d=a-b;
    setReadout([{v:fmt(a),l:D.aName.toLowerCase(),k:css("--s1")},{v:fmt(b),l:D.bName.toLowerCase(),k:css("--s2")},{v:signed(d),l:D.diffName||"écart"}]);
    roYear.textContent=`Année ${yr}${yr===D.prov?", chiffres provisoires":""}`;
    const xx=x(idx);rule.setAttribute("x1",xx);rule.setAttribute("x2",xx);rule.setAttribute("opacity",fromPointer?.6:0);
    if(view===0){
      const y=yLin;
      dA.setAttribute("cx",xx);dA.setAttribute("cy",y(a));dB.setAttribute("cx",xx);dB.setAttribute("cy",y(b));
      dA.setAttribute("opacity",fromPointer?1:0);dB.setAttribute("opacity",fromPointer?1:0);
    }else{dA.setAttribute("opacity",0);dB.setAttribute("opacity",0)}
    if(fromPointer){const sc=chart.clientWidth/W;showTip(`<b>${yr}</b> : ${D.diffName||"écart"} ${signed(d)}`,xx*sc,(m.t+30)*sc)}
  }
  function pointer(e){const r=svg.getBoundingClientRect();const px=(e.clientX-r.left)/r.width*W;update(Math.round((px-m.l)/iw*(n-1)),true)}
  svg.addEventListener("pointermove",pointer);
  svg.addEventListener("pointerdown",pointer);
  svg.addEventListener("pointerleave",()=>{hideTip();update(n-1,false)});
  const key=e=>{if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();update(idx+(e.key==="ArrowRight"?1:-1),true)}};
  chart.addEventListener("keydown",key);
  chart.addEventListener("blur",()=>{hideTip();update(n-1,false)});
  setSeg(["Les deux courbes","L'écart"],0,v=>{view=v;hideTip();draw();update(idx,false)});
  setLegend([[css("--s1"),D.aName],[css("--s2"),D.bName]]);
  setTable(["Année",D.aName,D.bName,"Solde"],years.map((yr,i)=>[yr+(yr===D.prov?" (p)":""),fmt(D.a[i]),fmt(D.b[i]),signed(D.a[i]-D.b[i])]).reverse());
  $("#hint").textContent="Glissez sur le graphique, ou utilisez les flèches du clavier.";
  draw();update(n-1,false);
  return ()=>chart.removeEventListener("keydown",key);
}

/* ============ VIZ : BARS ============ */
function vizBars(day){
  const D=day.data,rows=D.rows;let yi=1;
  const W=vw(),sm=W<600,rowH=sm?46:36,m={t:14,r:sm?46:70,b:10,l:sm?0:200};
  const H=m.t+m.b+rows.length*rowH,iw=W-m.l-m.r,NB=nice(0,Math.max(...rows.flatMap(r=>[r[1],r[2]])),5),max=NB.hi,u=D.unitShort?" "+D.unitShort:"";
  const svg=el("svg",{viewBox:`0 0 ${W} ${H}`,role:"img","aria-label":`${day.title}, ${D.years.join(" et ")}`});
  chart.innerHTML="";chart.appendChild(svg);
  const gGrid=el("g",{},svg),gRows=el("g",{},svg);
  for(let v=0;v<=max;v+=NB.step){const xx=m.l+v/max*iw;el("line",{x1:xx,x2:xx,y1:m.t-4,y2:H-m.b,stroke:v===0?css("--ink"):css("--grid")},gGrid)}
  const items=rows.map((r,i)=>{
    const g=el("g",{class:"mv",tabindex:"-1"},gRows);
    g.style.transform=`translateY(${m.t+i*rowH}px)`;
    const hit=el("rect",{x:0,y:0,width:W,height:rowH,fill:"transparent"},g);
    const by=sm?22:8,bh=sm?16:rowH-16;
    const name=el("text",sm?{x:0,y:15,class:"lab"}:{x:m.l-14,y:rowH/2+5,"text-anchor":"end",class:"lab"},g);name.textContent=r[0];
    const ghost=el("rect",{x:m.l,y:by+1,height:bh-2,width:0,fill:"none",stroke:css("--ink-3"),"stroke-dasharray":"3 3",rx:2},g);
    const bar=el("rect",{x:m.l,y:by,height:bh,width:iw,rx:3,fill:i===0?css("--s2"):css("--s1"),class:"mv"},g);
    bar.style.transformOrigin=`${m.l}px 0px`;
    const val=el("text",{y:sm?by+13:rowH/2+5,class:"lab"},g);
    g.addEventListener("pointerenter",e=>{const a=r[1],b=r[2],ev=(b-a)/a*100;const sc=chart.clientWidth/W;showTip(`<b>${r[0]}</b><br>${D.years[0]} : ${fmt1(a)}${u}<br>${D.years[1]} : ${fmt1(b)}${u}<br>évolution : ${ev>0?"+":"−"}${fmt1(Math.abs(ev))} %`,(m.l+r[yi+1]/max*iw)*sc,(currentY(g)+4)*sc)});
    g.addEventListener("pointerleave",hideTip);
    return {r,g,bar,val,ghost};
  });
  function currentY(g){const t=g.style.transform.match(/translateY\(([-\d.]+)px/);return t?+t[1]:0}
  function render(){
    const k=yi+1,o=yi===1?1:2;
    const order=[...items].sort((p,q)=>q.r[k]-p.r[k]);
    order.forEach((it,rank)=>{
      it.g.style.transform=`translateY(${m.t+rank*rowH}px)`;
      const w=it.r[k]/max*iw;
      it.bar.style.transform=`scaleX(${w/iw})`;
      it.bar.setAttribute("fill",rank===0?css("--s2"):css("--s1"));
      it.val.setAttribute("x",m.l+Math.max(w,it.r[o]/max*iw)+8);it.val.textContent=fmt1(it.r[k]);
      it.ghost.setAttribute("width",it.r[o]/max*iw);
    });
    const top=order[0].r;
    setReadout([{v:fmt1(top[k])+u,l:top[0],k:css("--s2")},{v:fmt1(order[1].r[k])+u,l:order[1].r[0]},D.extra||{v:fmt1(order[2].r[k])+u,l:order[2].r[0]}]);
    roYear.textContent=`${/^\d{4}$/.test(D.years[yi])?'Année ':''}${D.years[yi]}. Le pointillé montre ${D.years[1-yi]}.`;
  }
  items.forEach(it=>{it.bar.style.transform="scaleX(0)"});
  requestAnimationFrame(()=>requestAnimationFrame(render));
  setSeg(D.years,1,v=>{yi=v;hideTip();render()});
  setLegend([[css("--s2"),(D.legend||[])[0]||"En tête"],[css("--s1"),(D.legend||[])[1]||"Les autres"]]);
  setTable(["",D.years[0],D.years[1],"Évolution"],rows.map(r=>[r[0],fmt1(r[1]),fmt1(r[2]),(r[2]>=r[1]?"+":"−")+fmt1(Math.abs((r[2]-r[1])/r[1]*100))+" %"]));
  $("#hint").textContent="Changez d'année : les barres se reclassent. Survolez une barre pour le détail.";
  if(reduce)render();
  return null;
}


/* ============ VIZ : BILAN DE L'ANNÉE ============ */
function vizBilan(day){
  const D=day.data,items=D.items||[];
  const e=t=>String(t??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])).replace(/(\d) (\d{3})/g,"$1\u00a0$2").replace(/ (%|h\b)/g,"\u00a0$1");
  const up='<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M4 15 15 4M7 4h8v8"/></svg>',dn='<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M4 5l11 11M15 8v8H7"/></svg>';
  chart.innerHTML='<ol class="bil">'+items.map((it,i)=>`<li><span class="bn">${i+1}</span><p class="bv"><span>${e(it.v)}</span>${it.dir==="up"?up:it.dir==="down"?dn:""}<span class="sr">${it.dir==="up"?"en hausse":it.dir==="down"?"en baisse":""}</span></p><p class="bw">${e(it.w)}</p><p class="bd">${e(it.d)}</p><a href="${it.u}" target="_blank" rel="noopener">${e(it.s)}</a></li>`).join("")+'</ol>';
  seg.innerHTML="";legend.innerHTML="";
  setReadout((day.ig.ro||[]).map(r=>({v:r[0],l:r[1]})));
  roYear.textContent=D.tone==="neg"?`Les mauvaises nouvelles de ${D.year||"l'année"}.`:`Les bonnes nouvelles de ${D.year||"l'année"}.`;
  setTable(["Chiffre","Ce que c'est","Détail","Source"],items.map(it=>[e(it.v),e(it.w),e(it.d),`<a href="${it.u}" target="_blank" rel="noopener">${e(it.s)}</a>`]));
  $("#hint").textContent=`${items.length} chiffres de l'année, chacun avec sa source.`;
  const st=document.querySelector(".sheet-top");if(st)st.style.display="none";
  return ()=>{if(st)st.style.display=""};
}
/* ============ VIZ : STRIP ============ */
function vizStrip(day){
  const D=day.data,rows=D.rows;let yi=1,hl=null;
  const W=vw(),sm=W<600,H=320,m={t:40,r:sm?16:28,b:44,l:sm?16:28},iw=W-m.l-m.r,mid=190,u=D.unitShort?" "+D.unitShort:"",HL=D.highlight,labRow={};[...D.focus].sort((a,b)=>(rows.find(r=>r[0]===a)[2])-(rows.find(r=>r[0]===b)[2])).forEach((nm,i)=>labRow[nm]=i%2?118:92);
  const x=v=>m.l+(v-D.min)/(D.max-D.min)*iw;
  const svg=el("svg",{viewBox:`0 0 ${W} ${H}`,role:"img","aria-label":`Heures travaillées par an et par travailleur, pays de l'OCDE`});
  chart.innerHTML="";chart.appendChild(svg);
  const gGrid=el("g",{},svg),gAvg=el("g",{},svg),gDots=el("g",{},svg),gLab=el("g",{},svg);
  const NS=nice(D.min,D.max,sm?3:6);for(let v=NS.lo;v<=D.max;v+=NS.step){if(v<D.min)continue;el("line",{x1:x(v),x2:x(v),y1:m.t-10,y2:H-m.b,stroke:css("--grid")},gGrid);el("text",{x:x(v),y:H-16,"text-anchor":"middle"},gGrid).textContent=fmt(v)+u}
  el("line",{x1:m.l,x2:W-m.r,y1:H-m.b,y2:H-m.b,stroke:css("--ink")},gGrid);
  const avgLine=el("line",{y1:m.t-10,y2:H-m.b,stroke:css("--ink"),"stroke-dasharray":"4 4",class:"mv"},gAvg);
  const avgTxt=el("text",{y:m.t-16,"text-anchor":"middle",class:"note mv"},gAvg);
  // jitter rows to avoid overlap: deterministic beeswarm-ish lanes
  const dots=rows.map(r=>{
    const isF=D.focus.includes(r[0]);
    const c=el("circle",{r:isF?8:6,cx:0,cy:0,fill:r[0]===HL?css("--s2"):isF?css("--ink"):css("--s1"),stroke:css("--card"),"stroke-width":2,class:"mv",tabindex:"0","aria-label":r[0]},gDots);
    c.style.cursor="pointer";
    const t=isF?el("text",{"text-anchor":"middle",class:"lab mv"},gLab):null;if(t)t.textContent=r[0];
    const lead=isF?el("line",{x1:0,x2:0,y1:0,y2:0,stroke:css("--ink-3"),"stroke-width":1},gLab):null;
    const show=()=>{const v=r[yi+1];if(v==null)return;const sc=chart.clientWidth/W;showTip(`<b>${r[0]}</b><br>${D.years[0]} : ${r[1]==null?"pas de donnée":fmt(r[1])+u}<br>${D.years[1]} : ${fmt(r[2])}${u}`,x(v)*sc,(+c.dataset.y)*sc)};
    c.addEventListener("pointerenter",show);c.addEventListener("focus",show);
    c.addEventListener("pointerleave",hideTip);c.addEventListener("blur",hideTip);
    return {r,c,t,lead,isF};
  });
  function render(){
    const k=yi+1;
    const placed=[];
    const sorted=[...dots].sort((p,q)=>(p.r[k]??0)-(q.r[k]??0));
    sorted.forEach(d=>{
      const v=d.r[k];
      if(v==null){d.c.style.opacity=0;d.c.style.pointerEvents="none";if(d.t){d.t.style.opacity=0;d.lead.setAttribute("opacity",0)}return}
      d.c.style.opacity=1;d.c.style.pointerEvents="auto";
      const cx=x(v);
      // find lane
      let lane=0;const lanes=[0,-1,1,-2,2,-3,3,-4,4];
      for(const L of lanes){if(!placed.some(p=>Math.abs(p.x-cx)<16&&p.l===L)){lane=L;break}}
      placed.push({x:cx,l:lane});
      const cy=mid+lane*18;
      d.c.dataset.y=cy;
      d.c.style.transform=`translate(${cx}px,${cy}px)`;
      if(d.t){const ly=labRow[d.r[0]];d.t.style.opacity=1;d.t.style.transform=`translate(${cx}px,${ly}px)`;d.lead.setAttribute("opacity",1);d.lead.setAttribute("x1",cx);d.lead.setAttribute("x2",cx);d.lead.setAttribute("y1",ly+6);d.lead.setAttribute("y2",cy-10)}
    });
    const av=D.avg[yi];avgLine.style.transform=`translateX(${x(av)}px)`;avgTxt.style.transform=`translateX(${x(av)}px)`;avgTxt.textContent=`${D.avgLabel||"moyenne"} ${fmt(av)}${u}`;
    setReadout((D.readout||D.focus.slice(0,3)).map(nm=>{const r=rows.find(q=>q[0]===nm);return{v:r[k]==null?"–":fmt(r[k])+u,l:nm,k:nm===HL?css("--s2"):css("--ink")}}));
    roYear.textContent=yi===0?"En 2000.":"Dernière donnée disponible.";
  }
  setSeg(D.years,1,v=>{yi=v;hideTip();render()});
  setLegend([[css("--s2"),HL],[css("--s1"),D.othersLabel||"Les autres"]]);
  setTable(["Pays",D.years[0],D.years[1]],[...rows].sort((a,b)=>b[2]-a[2]).map(r=>[r[0],r[1]==null?"–":fmt(r[1]),fmt(r[2])]));
  $("#hint").textContent="Passez de 2000 à aujourd'hui : chaque point glisse. Survolez un point pour son pays.";
  render();
  return null;
}

/* ============ COULEURS POUR LES NOUVEAUX GRAPHIQUES ============ */
const rgbOf=c=>{const m=String(c).match(/[\d.]+/g)||[0,0,0];return m.slice(0,3).map(Number)};
const mixC=(a,b,t)=>{const A=rgbOf(a),B=rgbOf(b);return`rgb(${A.map((v,i)=>Math.round(v+(B[i]-v)*t)).join(",")})`};
const PAL=()=>[css("--s1"),css("--s2"),css("--ink-2"),mixC(css("--s1"),css("--card"),.5),mixC(css("--s2"),css("--card"),.5),css("--ink-3"),mixC(css("--s1"),css("--ink"),.45),mixC(css("--s2"),css("--ink"),.45)];
const unitOf=D=>D.unitShort?" "+D.unitShort:"";
const fmtV=v=>Math.abs(v)>=100||Number.isInteger(v)?fmt(v):fmt1(v);

/* ============ VIZ : UN GRAPHIQUE PAR DATE (panels) ============
   data = {unit, unitShort, panels:[{label, sub?, rows:[[nom, valeur], ...]}, ...]}
   Même échelle pour toutes les dates ; le pointillé montre la date précédente. */
function vizPanels(day){
  const D=day.data,P=D.panels,u=unitOf(D);let pi=P.length-1;
  const names=[];P.forEach(p=>p.rows.forEach(r=>{if(!names.includes(r[0]))names.push(r[0])}));
  const val=(p,n)=>{const r=p.rows.find(q=>q[0]===n);return r&&typeof r[1]==="number"?r[1]:null};
  const W=vw(),sm=W<600,rowH=sm?50:40,ml=sm?0:Math.min(260,Math.max(140,Math.max(...names.map(n=>n.length))*8.4+20)),m={t:12,r:sm?70:96,b:10,l:ml};
  const H=m.t+m.b+names.length*rowH,iw=W-m.l-m.r,NB=nice(0,Math.max(...P.flatMap(p=>p.rows.map(r=>+r[1]||0))),5),max=NB.hi||1;
  const svg=el("svg",{viewBox:`0 0 ${W} ${H}`,role:"img","aria-label":`${day.title} : ${P.map(p=>p.label).join(", ")}`});
  chart.innerHTML="";chart.appendChild(svg);
  const gGrid=el("g",{},svg),gRows=el("g",{},svg);
  for(let v=0;v<=max;v+=NB.step){const xx=m.l+v/max*iw;el("line",{x1:xx,x2:xx,y1:m.t-4,y2:H-m.b,stroke:v===0?css("--ink"):css("--grid")},gGrid)}
  const items=names.map((n,i)=>{
    const g=el("g",{transform:`translate(0,${m.t+i*rowH})`},gRows),by=sm?24:8,bh=sm?16:rowH-16;
    el("rect",{x:0,y:0,width:W,height:rowH,fill:"transparent"},g);
    el("text",sm?{x:0,y:16,class:"lab"}:{x:m.l-14,y:rowH/2+5,"text-anchor":"end",class:"lab"},g).textContent=n;
    const ghost=el("rect",{x:m.l,y:by+1,height:bh-2,width:0,fill:"none",stroke:css("--ink-3"),"stroke-dasharray":"3 3",rx:2},g);
    const bar=el("rect",{x:m.l,y:by,height:bh,width:iw,rx:3,fill:css("--s1"),class:"mv"},g);bar.style.transformOrigin=`${m.l}px 0px`;
    const vt=el("text",{y:sm?by+13:rowH/2+5,class:"lab"},g);
    g.addEventListener("pointerenter",()=>{const sc=chart.clientWidth/W;showTip(`<b>${esc(n)}</b><br>${P.map(p=>{const v=val(p,n);return`${esc(p.label)} : ${v==null?"–":fmtV(v)+u}`}).join("<br>")}`,(m.l+(val(P[pi],n)||0)/max*iw)*sc,(m.t+i*rowH+4)*sc)});
    g.addEventListener("pointerleave",hideTip);
    return{n,bar,ghost,vt};
  });
  function render(){
    const p=P[pi],prev=pi>0?P[pi-1]:null;
    const vals=items.map(it=>val(p,it.n)||0),mx=Math.max(...vals);
    items.forEach((it,i)=>{const v=val(p,it.n),w=(v||0)/max*iw,pv=prev?val(prev,it.n):null;
      it.bar.style.transform=`scaleX(${Math.max(w,0)/iw})`;it.bar.setAttribute("fill",v===mx&&v>0?css("--s2"):css("--s1"));
      it.ghost.setAttribute("width",pv==null?0:pv/max*iw);
      it.vt.setAttribute("x",m.l+Math.max(w,pv==null?0:pv/max*iw)+8);it.vt.textContent=v==null?"–":fmtV(v)});
    const tot=p.rows.reduce((s,r)=>s+(+r[1]||0),0),ranked=p.rows.filter(r=>typeof r[1]==="number").sort((a,b)=>b[1]-a[1]);
    setReadout([{v:fmtV(tot)+u,l:D.totalLabel||"Total des postes"},...ranked.slice(0,2).map((r,k)=>({v:fmtV(r[1])+u,l:r[0],k:k?null:css("--s2")}))]);
    roYear.textContent=`${p.label}${p.sub?", "+p.sub:""}.${prev?` Le pointillé montre ${prev.label}.`:""}`;
  }
  items.forEach(it=>{it.bar.style.transform="scaleX(0)"});
  requestAnimationFrame(()=>requestAnimationFrame(render));
  setSeg(P.map(p=>p.label),pi,v=>{pi=v;hideTip();render()});
  setLegend([[css("--s2"),"Le plus gros poste"],[css("--s1"),"Les autres"]]);
  setTable(["",...P.map(p=>esc(p.label))],names.map(n=>[esc(n),...P.map(p=>{const v=val(p,n);return v==null?"–":fmtV(v)})]));
  $("#hint").textContent=D.hint||"Changez de date : les barres bougent, même échelle partout. Survolez une ligne pour comparer.";
  if(reduce)render();
  return null;
}

/* ============ VIZ : RÉPARTITION (parts) ============
   data = {unit, unitShort, parts:[[nom, valeur], ...], center?:{v, l}} */
function vizParts(day){seg.style.display="none";
  const D=day.data,u=unitOf(D),parts=[...D.parts].sort((a,b)=>b[1]-a[1]),tot=parts.reduce((s,p)=>s+p[1],0),pal=PAL();
  const W=vw(),sm=W<600,H=sm?300:340,R=H/2-14,r0=R*.58,cx=sm?W/2:R+20,cy=H/2;
  const svg=el("svg",{viewBox:`0 0 ${W} ${H}`,role:"img","aria-label":`Répartition : ${parts.map(p=>p[0]).join(", ")}`});
  chart.innerHTML="";chart.appendChild(svg);
  let a=-Math.PI/2;const segs=[];
  parts.forEach((p,i)=>{const da=p[1]/tot*Math.PI*2,a1=a+da,lg=da>Math.PI?1:0,pt=(rr,t)=>`${cx+rr*Math.cos(t)},${cy+rr*Math.sin(t)}`;
    const d=`M${pt(R,a)}A${R},${R} 0 ${lg} 1 ${pt(R,a1-1e-4)}L${pt(r0,a1-1e-4)}A${r0},${r0} 0 ${lg} 0 ${pt(r0,a)}Z`;
    const s=el("path",{d,fill:pal[i%pal.length],stroke:css("--card"),"stroke-width":2,class:"mv"},svg);
    const mid=(a+a1)/2;s.addEventListener("pointerenter",()=>{const sc=chart.clientWidth/W;showTip(`<b>${esc(p[0])}</b><br>${fmtV(p[1])}${u}<br>${fmt1(p[1]/tot*100)} % du total`,(cx+R*.8*Math.cos(mid))*sc,(cy+R*.8*Math.sin(mid))*sc)});
    s.addEventListener("pointerleave",hideTip);segs.push(s);a=a1});
  const c=D.center||{v:fmtV(tot)+u,l:"au total"};
  el("text",{x:cx,y:cy+4,"text-anchor":"middle",style:`font:800 ${Math.round(Math.min(34,r0*1.7/Math.max(1,String(c.v).length*.5)))}px var(--f-head);fill:var(--ink)`},svg).textContent=c.v;
  el("text",{x:cx,y:cy+28,"text-anchor":"middle",class:"note"},svg).textContent=c.l;
  if(!sm){parts.slice(0,8).forEach((p,i)=>{const y=cy-((Math.min(parts.length,8)-1)*34)/2+i*34;
    el("rect",{x:cx+R+30,y:y-11,width:16,height:16,rx:3,fill:pal[i%pal.length]},svg);
    el("text",{x:cx+R+54,y:y+2,class:"lab"},svg).textContent=`${p[0]} · ${fmt1(p[1]/tot*100)} %`})}
  seg.innerHTML="";legend.innerHTML="";
  setReadout(parts.slice(0,3).map((p,i)=>({v:fmt1(p[1]/tot*100)+" %",l:p[0],k:pal[i]})));
  roYear.textContent=D.note||"";
  setTable(["",`Valeur${u?" ("+esc(u.trim())+")":""}`,"Part"],parts.map(p=>[esc(p[0]),fmtV(p[1]),fmt1(p[1]/tot*100)+" %"]));
  $("#hint").textContent=sm?"Touchez une part pour son détail. Le tableau donne toutes les valeurs.":"Survolez une part pour son détail.";
  return null;
}

/* ============ VIZ : COURBE (line) ============
   data = {unit, unitShort, x:[étiquettes], series:[{name, v:[...] }], note?}
   x peut avoir des écarts irréguliers (2015, 2020, 2024, 2025). Jusqu'à 4 séries. */
function vizLine(day){seg.style.display="none";
  const D=day.data,u=unitOf(D),X=D.x,S=D.series,n=X.length,pal=[css("--s2"),css("--s1"),css("--ink-2"),css("--ink-3")];
  const W=vw(),sm=W<600,H=sm?320:400,m={t:24,r:sm?70:110,b:36,l:sm?44:60},iw=W-m.l-m.r,ih=H-m.t-m.b;
  const num=X.every(v=>/^\d{4}$/.test(String(v))),xs=num?X.map(Number):X.map((_,i)=>i),x0=xs[0],x1=xs[n-1];
  const x=i=>m.l+(n===1?iw/2:(xs[i]-x0)/(x1-x0||1)*iw);
  const all=S.flatMap(s=>s.v.filter(v=>typeof v==="number")),mn=Math.min(...all),NL=nice(D.zero===false?mn:Math.min(0,mn),Math.max(...all),5),y=v=>m.t+(1-(v-NL.lo)/(NL.hi-NL.lo))*ih;
  const svg=el("svg",{viewBox:`0 0 ${W} ${H}`,role:"img","aria-label":`${S.map(s=>s.name).join(", ")}, de ${X[0]} à ${X[n-1]}`});
  chart.innerHTML="";chart.appendChild(svg);
  const tk=v=>NL.step<1?v.toLocaleString("fr-FR",{maximumFractionDigits:NL.step<.1?2:1}):tick(v);
  for(let v=NL.lo;v<=NL.hi+1e-9;v+=NL.step){el("line",{x1:m.l,x2:W-m.r,y1:y(v),y2:y(v),stroke:css("--grid")},svg);el("text",{x:m.l-10,y:y(v)+4,"text-anchor":"end"},svg).textContent=tk(v)}
  {let lastX=1e9;for(let i=n-1;i>=0;i--){if(lastX-x(i)<(sm?44:52))continue;el("text",{x:x(i),y:H-10,"text-anchor":"middle"},svg).textContent=X[i];lastX=x(i)}}
  el("line",{x1:m.l,x2:W-m.r,y1:H-m.b,y2:H-m.b,stroke:css("--ink")},svg);
  S.forEach((s,k)=>{const pts=s.v.map((v,i)=>v==null?null:[x(i),y(v)]);let d="",pen=false;pts.forEach(p=>{if(!p){pen=false;return}d+=(pen?"L":"M")+p[0]+","+p[1];pen=true});
    const ln=el("path",{d,fill:"none",stroke:pal[k],"stroke-width":k?2.5:3.5,"stroke-linejoin":"round","stroke-linecap":"round"},svg);
    if(!reduce){const L=ln.getTotalLength?ln.getTotalLength():0;if(L){ln.style.strokeDasharray=L;ln.style.strokeDashoffset=L;ln.style.transition="stroke-dashoffset .9s cubic-bezier(.23,1,.32,1)";requestAnimationFrame(()=>requestAnimationFrame(()=>{ln.style.strokeDashoffset=0}))}}
    pts.forEach(p=>{if(p)el("circle",{cx:p[0],cy:p[1],r:n>12?2.5:4.5,fill:pal[k],stroke:css("--card"),"stroke-width":1.5},svg)});
    const li=s.v.map((v,i)=>v==null?-1:i).filter(i=>i>=0).pop();if(li!=null)el("text",{x:x(li)+10,y:y(s.v[li])+5,class:"lab",fill:pal[k]},svg).textContent=fmtV(s.v[li])});
  const hl=el("line",{y1:m.t,y2:H-m.b,stroke:css("--ink-3"),"stroke-dasharray":"3 3",opacity:0},svg);
  const hit=el("rect",{x:m.l,y:m.t,width:iw,height:ih,fill:"transparent"},svg);
  hit.addEventListener("pointermove",e=>{const b=svg.getBoundingClientRect(),px=(e.clientX-b.left)*W/b.width;let bi=0,bd=1e9;X.forEach((_,i)=>{const d=Math.abs(x(i)-px);if(d<bd){bd=d;bi=i}});
    hl.setAttribute("x1",x(bi));hl.setAttribute("x2",x(bi));hl.setAttribute("opacity",1);const sc=chart.clientWidth/W;
    showTip(`<b>${esc(X[bi])}</b><br>${S.map(s=>`${esc(s.name)} : ${s.v[bi]==null?"–":fmtV(s.v[bi])+u}`).join("<br>")}`,x(bi)*sc,y(Math.max(...S.map(s=>s.v[bi]??NL.lo)))*sc)});
  hit.addEventListener("pointerleave",()=>{hl.setAttribute("opacity",0);hideTip()});
  seg.innerHTML="";setLegend(S.map((s,k)=>[pal[k],esc(s.name)]));
  const s0=S[0],first=s0.v.findIndex(v=>v!=null),last=s0.v.length-1-[...s0.v].reverse().findIndex(v=>v!=null);
  const ev=s0.v[first]?(s0.v[last]-s0.v[first])/Math.abs(s0.v[first])*100:null;
  setReadout([{v:fmtV(s0.v[last])+u,l:`${s0.name}, ${X[last]}`,k:pal[0]},{v:fmtV(s0.v[first])+u,l:`${s0.name}, ${X[first]}`},...(ev==null?[]:[{v:(ev>0?"+":"−")+fmt1(Math.abs(ev))+" %",l:`entre ${X[first]} et ${X[last]}`}])]);
  roYear.textContent=D.note||"";
  setTable(["",...S.map(s=>esc(s.name))],X.map((lb,i)=>[esc(lb),...S.map(s=>s.v[i]==null?"–":fmtV(s.v[i]))]));
  $("#hint").textContent="Survolez la courbe pour lire chaque valeur.";
  return null;
}

/* ============ VIZ : CARTE (map) ============
   data = {geo:"fr_reg"|"fr_dep"|"monde", unit, unitShort, values:{code: valeur}, scale?:"seq"|"div", mid?, highlight?, low?, high?, note?}
   Les codes : régions Insee (11, 84…), départements (01…, 2A, 2B), pays ISO à 3 lettres (FRA, DEU…). */
let geoP=null;
function loadGeo(){if(window.GEO)return Promise.resolve(window.GEO);if(!geoP)geoP=new Promise((ok,ko)=>{const s=document.createElement("script");s.src=document.body.dataset.racine+"geo.js";s.onload=()=>window.GEO?ok(window.GEO):ko();s.onerror=ko;document.head.appendChild(s)});return geoP}
function vizMap(day){seg.style.display="none";
  const D=day.data;let alive=true;
  chart.innerHTML='<p class="note" style="padding:40px 0;text-align:center">Chargement de la carte…</p>';
  seg.innerHTML="";legend.innerHTML="";
  loadGeo().then(G=>{if(!alive)return;drawMap(day,G[D.geo])}).catch(()=>{if(alive)chart.innerHTML='<p class="note">Carte indisponible. Le tableau donne toutes les valeurs.</p>'});
  mapTable(day);
  return()=>{alive=false};
}
function mapScale(D){
  const vals=Object.values(D.values).filter(v=>typeof v==="number"),lo=Math.min(...vals),hi=Math.max(...vals),div=D.scale==="div",mid=D.mid??0;
  const base=css("--card"),c1=css("--s1"),c2=css("--s2");
  const col=v=>{if(typeof v!=="number")return null;
    if(div){const t=v>=mid?(hi===mid?0:(v-mid)/(hi-mid)):(lo===mid?0:(mid-v)/(mid-lo));return mixC(base,v>=mid?c2:c1,.15+.85*Math.min(1,t))}
    const t=hi===lo?1:(v-lo)/(hi-lo);return mixC(base,c1,.12+.88*t)};
  return{lo,hi,col,div,mid};
}
function mapTable(day){const D=day.data,u=unitOf(D),G=window.GEO&&window.GEO[D.geo],nm=c=>{const f=G&&G.f.find(q=>q[0]===c);return f?f[1]:c};
  const rows=Object.entries(D.values).filter(e=>typeof e[1]==="number").sort((a,b)=>b[1]-a[1]);
  setTable(["",`Valeur${u?" ("+esc(u.trim())+")":""}`],rows.map(([c,v])=>[esc(D.names&&D.names[c]||nm(c)),fmtV(v)]));
  const top=rows[0],bot=rows[rows.length-1],hl=D.highlight&&D.values[D.highlight]!=null?[D.highlight,D.values[D.highlight]]:null;
  setReadout([{v:fmtV(top[1])+u,l:D.high||`le plus haut : ${D.names&&D.names[top[0]]||nm(top[0])}`,k:css("--s2")},{v:fmtV(bot[1])+u,l:D.low||`le plus bas : ${D.names&&D.names[bot[0]]||nm(bot[0])}`},...(hl?[{v:fmtV(hl[1])+u,l:D.names&&D.names[hl[0]]||nm(hl[0])}]:[])]);
  roYear.textContent=D.note||"";
}
function drawMap(day,G){
  const D=day.data,u=unitOf(D),S=mapScale(D),W=vw(),scale=W/G.w,H=Math.round(G.h*scale)+(D.geo==="monde"?0:0);
  const svg=el("svg",{viewBox:`0 0 ${G.w} ${G.h}`,width:"100%",role:"img","aria-label":`Carte : ${day.title}`,style:"display:block;max-height:560px"});
  chart.innerHTML="";chart.appendChild(svg);
  const gA=el("g",{},svg);
  G.f.forEach(([code,name,d,cx,cy])=>{const v=D.values[code],c=S.col(v);
    const p=el("path",{d,fill:c||css("--grid"),stroke:css("--paper"),"stroke-width":D.geo==="fr_dep"?.8:1.2,"stroke-linejoin":"round"},gA);
    if(code===D.highlight){p.setAttribute("stroke",css("--ink"));p.setAttribute("stroke-width",3)}
    p.addEventListener("pointerenter",()=>{p.setAttribute("stroke",css("--ink"));p.setAttribute("stroke-width",2.5);gA.appendChild(p);const sc=chart.clientWidth/G.w;showTip(`<b>${esc(D.names&&D.names[code]||name)}</b><br>${typeof v==="number"?fmtV(v)+u:"pas de donnée"}`,cx*sc,cy*sc)});
    p.addEventListener("pointerleave",()=>{p.setAttribute("stroke",code===D.highlight?css("--ink"):css("--paper"));p.setAttribute("stroke-width",code===D.highlight?3:(D.geo==="fr_dep"?.8:1.2));hideTip()})});
  const fmtL=v=>fmtV(v)+u;
  legend.innerHTML=`<span style="display:inline-flex;align-items:center;gap:8px">${fmtL(S.div?S.lo:S.lo)}<i style="width:120px;height:10px;border-radius:3px;background:linear-gradient(90deg,${S.div?`${S.col(S.lo)},${S.col(S.mid)},${S.col(S.hi)}`:`${S.col(S.lo)},${S.col(S.hi)}`})"></i>${fmtL(S.hi)}</span>`;
  mapTable(day);
  $("#hint").textContent=(D.geo==="monde"?"Survolez un pays":D.geo==="fr_dep"?"Survolez un département":"Survolez une région")+" pour sa valeur. Gris : pas de donnée.";
}


/* ============ LANCEMENT ============ */
const jour=JSON.parse($("#jour").textContent);
function dessiner(){
  if(cleanup){cleanup();cleanup=null}hideTip();seg.style.display="";
  cleanup=({duel:vizDuel,bars:vizBars,bilan:vizBilan,panels:vizPanels,parts:vizParts,line:vizLine,map:vizMap}[jour.kind]||vizStrip)(jour);
}
$("#tblBtn").onclick=()=>{const t=$("#tbl"),on=!t.classList.contains("on");t.classList.toggle("on",on);$("#tblBtn").setAttribute("aria-expanded",String(on));$("#tblBtn").textContent=on?"Masquer les données":"Voir les données"};
new MutationObserver(dessiner).observe(document.documentElement,{attributes:true,attributeFilter:["data-mode","data-theme"]});
matchMedia("(prefers-color-scheme: dark)").addEventListener("change",dessiner);
let lw=vw(),rt;addEventListener("resize",()=>{hideTip();clearTimeout(rt);rt=setTimeout(()=>{const w=vw();if(Math.abs(w-lw)>40){lw=w;dessiner()}},200)});
dessiner();
}
