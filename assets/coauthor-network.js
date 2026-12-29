(function(){
'use strict';
const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function compute(data,year=0,min=1,query='',exact=0){
 const works=data.works.filter(w=>exact?w.year===exact:w.year>=year), byName=new Map(), edgeMap=new Map();
 for(const w of works){
  for(const n of w.authors){if(!byName.has(n))byName.set(n,[]);byName.get(n).push(w);}
  for(let i=0;i<w.authors.length;i++)for(let j=i+1;j<w.authors.length;j++){
   const [a,b]=[w.authors[i],w.authors[j]].sort(),k=JSON.stringify([a,b]);
   if(!edgeMap.has(k))edgeMap.set(k,{a,b,count:0});
   edgeMap.get(k).count++;
  }
 }
 const matches=data.authors.filter(a=>a.name===data.owner||((byName.get(a.name)||[]).length>=min&&normalize(a.name).includes(normalize(query.trim()))));
 const allowed=new Set(matches.map(a=>a.name)), edges=[...edgeMap.values()].filter(e=>allowed.has(e.a)&&allowed.has(e.b));
 return {works,byName,matches,edges};
}
// Labels are independent of the browser DOM so the same geometry can be regression-tested.
function layoutLabels(entries,measure,W=1160,H=840){
 const occupied=[],leaders=[],result=new Map(),pad=3,lineHeight=16;
 const rect=(x,y,w,h)=>({x,y,w,h});
 const overlap=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
 const obstacle=entries.map(a=>({name:a.name,box:rect(a.x-a.r-3,a.y-a.r-3,2*a.r+6,2*a.r+6)}));
 const wrap=(name,limit)=>{const words=name.split(' '),lines=[];let line='';for(const word of words){if(line&&measure(line+' '+word)>limit){lines.push(line);line=word;}else line+=(line?' ':'')+word;}if(line)lines.push(line);return lines;};
 const valid=bb=>bb.x>=7&&bb.y>=7&&bb.x+bb.w<=W-7&&bb.y+bb.h<=H-7&&!occupied.some(b=>overlap(bb,b))&&!obstacle.some(o=>overlap(bb,o.box));
 const segment=(a,bb)=>{const x2=Math.max(bb.x,Math.min(bb.x+bb.w,a.x)),y2=Math.max(bb.y,Math.min(bb.y+bb.h,a.y)),d=Math.hypot(x2-a.x,y2-a.y)||1;return {x1:a.x+(x2-a.x)*a.r/d,y1:a.y+(y2-a.y)*a.r/d,x2,y2,length:d-a.r};};
 function crosses(line,bb){let low=0,high=1;for(const [v,d,l,h] of [[line.x1,line.x2-line.x1,bb.x,bb.x+bb.w],[line.y1,line.y2-line.y1,bb.y,bb.y+bb.h]]){if(Math.abs(d)<1e-7){if(v<l||v>h)return false;}else{const a=(l-v)/d,b=(h-v)/d;low=Math.max(low,Math.min(a,b));high=Math.min(high,Math.max(a,b));if(low>high)return false;}}return high-low>1e-6;}
 const routeCost=(a,bb)=>{const line=segment(a,bb);return 200*occupied.filter(b=>crosses(line,b)).length+200*leaders.filter(l=>crosses(l,bb)).length+60*obstacle.filter(o=>o.name!==a.name&&crosses(line,o.box)).length;};
 // Layout the hub and highly connected nodes first; then place all peers with the same deterministic priority.
 const ranked=[...entries].sort((a,b)=>Number(b.ego)-Number(a.ego)||b.count-a.count||a.name.localeCompare(b.name));
 for(const a of ranked){
  let best=null;
  const forms=[wrap(a.name,190),wrap(a.name,145),wrap(a.name,110)].filter((v,i,arr)=>arr.findIndex(q=>q.join('|')===v.join('|'))===i);
  for(const lines of forms){
   const w=Math.ceil(Math.max(...lines.map(measure)))+2*pad,h=lines.length*lineHeight+2*pad;
   const start=a.ego?Math.PI/2:(a.x<W/2?Math.PI:0);
   // Sample all directions and several radii. Penalize distance and line wrapping.
   for(const gap of [5,12,22,35,49,66,88,115,148,185,230,280]){
    for(let j=0;j<24;j++){
     const theta=start+2*Math.PI*j/24,ux=Math.cos(theta),uy=Math.sin(theta);
     const support=Math.abs(ux)*w/2+Math.abs(uy)*h/2;
     const d=a.r+gap+support,cx=a.x+ux*d,cy=a.y+uy*d;
     const bb=rect(cx-w/2,cy-h/2,w,h);if(!valid(bb))continue;
     const score=gap+18*(lines.length-1)+Math.min(j,24-j)*.65+routeCost(a,bb);
     if(!best||score<best.score)best={bb,lines,score,gap};
    }
    if(best&&best.score<=gap)break;
   }
  }
  if(!best){
   // Last-resort free-space search on an 8px grid; preserves the full name.
   const lines=wrap(a.name,125),w=Math.ceil(Math.max(...lines.map(measure)))+2*pad,h=lines.length*lineHeight+2*pad;
   for(let y=8;y+h<H-8;y+=8)for(let x=8;x+w<W-8;x+=8){const bb=rect(x,y,w,h);if(!valid(bb))continue;const score=Math.hypot(x+w/2-a.x,y+h/2-a.y)+routeCost(a,bb);if(!best||score<best.score)best={bb,lines,score,gap:score-a.r};}
  }
  if(!best)continue;
  const {bb,lines}=best;
  occupied.push(bb);
  const line=segment(a,bb);leaders.push(line);
  result.set(a.name,{bb,lines,x:bb.x+bb.w/2,y:bb.y+pad+12,line});

 }
 return result;
}
if(typeof module!=='undefined'&&module.exports){module.exports={compute,normalize,layoutLabels};return;}
const $=id=>document.getElementById(id),svg=$('cn-svg');if(!svg)return;
const es=document.documentElement.lang==='es',t=(en,sp)=>es?sp:en,ns='http://www.w3.org/2000/svg';
const colors=['#62d5c7','#9bb7ff','#f9b974','#d6a5fa','#90dd91','#f59bb5','#f5dd78','#81d2f8','#e6a990'];
const el=(tag,a={},v)=>{const e=document.createElement(tag);for(const [k,x] of Object.entries(a))e.setAttribute(k,x);if(v!==undefined)e.textContent=v;return e;};
const se=(tag,a={},v)=>{const e=document.createElementNS(ns,tag);for(const [k,x] of Object.entries(a))e.setAttribute(k,x);if(v!==undefined)e.textContent=v;return e;};
const ext=(label,url,cl='')=>el('a',{href:url,target:'_blank',rel:'noopener noreferrer',class:cl},label);
const initials=s=>s.split(/\s+/).map(x=>x[0]).filter(Boolean).slice(0,2).join('');
const shortName=name=>{const parts=name.split(' ');return parts.length>2?parts[0]+' '+parts.slice(-1)[0]:name;};
let data,state,selected=null,hovered=null,hoverSource=null,exactYear=0,z=1,px=0,py=0,drag=null,drawnEdges=[];
const W=1160,H=840;
function transform(){$('cn-viewport').setAttribute('transform','translate('+px+' '+py+') scale('+z+')');svg.classList.toggle('cn-zoomed',z>1.01);if(hovered)placeTooltip();}
function resetView(){z=1;px=py=0;transform();}
function zoom(factor,cx=W/2,cy=H/2){const next=Math.min(4,Math.max(.75,z*factor));px=cx-(cx-px)*next/z;py=cy-(cy-py)*next/z;z=next;transform();}
$('cn-plus').addEventListener('click',()=>zoom(1.25));$('cn-minus').addEventListener('click',()=>zoom(.8));$('cn-reset').addEventListener('click',resetView);
$('cn-full').addEventListener('click',()=>{const g=svg.closest('.cn-graph');if(document.fullscreenElement){document.exitFullscreen?.();return;}if(g.requestFullscreen)g.requestFullscreen().catch(()=>g.classList.toggle('cn-expanded'));else g.classList.toggle('cn-expanded');});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){svg.closest('.cn-graph').classList.remove('cn-expanded');clearHover();}});window.addEventListener('resize',()=>{if(hovered)placeTooltip();});
svg.addEventListener('pointerdown',e=>{if(e.button!==0||e.target.closest('.cn-node'))return;clearHover();drag={x:e.clientX,y:e.clientY,px,py};svg.setPointerCapture(e.pointerId);});
svg.addEventListener('pointermove',e=>{if(!drag)return;const r=svg.getBoundingClientRect(),scale=W/r.width;px=drag.px+(e.clientX-drag.x)*scale;py=drag.py+(e.clientY-drag.y)*scale;transform();});
svg.addEventListener('pointerup',()=>drag=null);svg.addEventListener('pointercancel',()=>drag=null);
svg.addEventListener('wheel',e=>{if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();const r=svg.getBoundingClientRect();zoom(e.deltaY<0?1.16:.86,(e.clientX-r.left)*W/r.width,(e.clientY-r.top)*H/r.height);},{passive:false});
const paperCount=n=>(state.byName.get(n)||[]).length;
const recent=n=>Math.max(0,...(state.byName.get(n)||[]).map(w=>w.year));
const color=a=>a.name===data.owner?'#f2f6f5':colors[a.community%colors.length];
function select(n){selected=selected===n?null:n;clearHover();render();detail();}
function profile(a){return a.scholar?ext(t('Google Scholar profile ↗','Perfil Google Scholar ↗'),a.scholar,'cn-scholar'):ext(t('Find on Google Scholar ↗','Buscar en Google Scholar ↗'),'https://scholar.google.com/citations?view_op=search_authors&mauthors='+encodeURIComponent(a.name),'cn-scholar');}
function caption(a){
 $('cn-hover').textContent=a?a.name+' · '+paperCount(a.name)+' '+t('publications','publicaciones'):selected?selected+' · '+paperCount(selected)+' '+t('publications','publicaciones'):t('Hover or select a node to explore a researcher','Pasa el cursor o selecciona un nodo para explorar un investigador');
}
const tooltip=el('div',{class:'cn-tooltip',id:'cn-tooltip',role:'tooltip',hidden:''});
svg.closest('.cn-graph').append(tooltip);
function range(n){const y=(state.byName.get(n)||[]).map(w=>w.year);return y.length?(Math.min(...y)===Math.max(...y)?String(y[0]):Math.min(...y)+'–'+Math.max(...y)):'—';}
function placeTooltip(){
 if(!hovered||tooltip.hidden)return;
 const core=[...$('cn-nodes').querySelectorAll('.cn-node')].find(g=>g.dataset.person===hovered)?.querySelector('.cn-node-core');
 if(!core){tooltip.hidden=true;return;}
 const b=core.getBoundingClientRect(),g=svg.closest('.cn-graph').getBoundingClientRect();
 const s=svg.getBoundingClientRect(),tw=tooltip.offsetWidth,th=tooltip.offsetHeight;
 if(b.right<s.left||b.left>s.right||b.bottom<s.top||b.top>s.bottom){tooltip.hidden=true;return;}
 let x=b.right-g.left+12,y=b.top-g.top-th*.5;
 if(x+tw>g.width-12)x=b.left-g.left-tw-12;
 x=Math.max(10,Math.min(x,g.width-tw-10));y=Math.max(42,Math.min(y,g.height-th-55));
 tooltip.style.left=x+'px';tooltip.style.top=y+'px';
}
function applyHighlight(){
 const active=hovered||selected,related=new Set(active?[active]:[]);
 for(const e of drawnEdges){if(e.a===active)related.add(e.b);if(e.b===active)related.add(e.a);}
 for(const g of $('cn-nodes').querySelectorAll('.cn-node')){
  const n=g.dataset.person;
  g.classList.toggle('cn-active',n===active);g.classList.toggle('cn-neighbor',!!active&&related.has(n)&&n!==active);
  g.classList.toggle('cn-muted',!!active&&!related.has(n));g.setAttribute('opacity',active&&!related.has(n)?'.19':'1');
 }
 for(const line of $('cn-edges').querySelectorAll('.cn-edge')){
  const activeEdge=!!active&&(line.dataset.a===active||line.dataset.b===active);
  line.setAttribute('stroke',activeEdge?'#d7ffed':line.dataset.stroke);
  line.setAttribute('stroke-opacity',activeEdge?'.98':active?'.045':line.dataset.alpha);
  line.setAttribute('stroke-width',activeEdge?Number(line.dataset.baseWidth)+2.1:line.dataset.baseWidth);
 }
}
function clearHover(source){if(source&&hoverSource!==source)return;hovered=null;hoverSource=null;tooltip.hidden=true;caption(null);applyHighlight();}
function hover(a,source){hovered=a.name;hoverSource=source;caption(a);applyHighlight();
 const isOwner=a.name===data.owner,visibleTies=drawnEdges.filter(e=>e.a===a.name||e.b===a.name).length;
 const mark=el('span',{class:'cn-tooltip-dot'});mark.style.background=color(a);
 const head=el('div',{class:'cn-tooltip-title'});head.append(mark,el('strong',{},a.name));
 const metrics=el('div',{class:'cn-tooltip-metrics'});metrics.append(el('span',{},paperCount(a.name)+' '+(isOwner?t('publications','publicaciones'):t('shared works','trabajos en común'))),el('span',{},range(a.name)),el('span',{},visibleTies+' '+t('visible ties','vínculos visibles')));
 tooltip.replaceChildren(head,metrics,el('small',{},t('Select for publications and Scholar ↗','Selecciona para ver publicaciones y Scholar ↗')));
 tooltip.hidden=false;placeTooltip();
}
function defaultRank(peers){return [...peers].sort((a,b)=>paperCount(b.name)-paperCount(a.name)||recent(b.name)-recent(a.name)||a.name.localeCompare(b.name));}
function detail(){
 const box=$('cn-detail');box.replaceChildren();
 if(!selected){
  box.append(el('p',{class:'cn-kicker'},t('Network insights','Una mirada a la red')),el('h2',{},t('The people behind the work','Las personas detrás de la investigación')),el('p',{class:'cn-detail-lead'},t('Explore shared publications and verified research profiles. The map highlights structural communities rather than institutions.','Explora las publicaciones en común y los perfiles científicos verificados. El mapa destaca comunidades estructurales, no instituciones.')));
  const stats=el('div',{class:'cn-detail-stats'});
  [[''+state.edges.length,t('Coauthor ties','Vínculos de coautoría')],[''+state.works.filter(w=>w.authors.length>1).length,t('Collaborative works','Trabajos colaborativos')]].forEach(([v,k])=>{let c=el('div');c.append(el('strong',{},v),el('span',{},k));stats.append(c);}); box.append(stats);
  box.append(el('p',{class:'cn-kicker cn-rank-label'},t('Frequent collaborators','Colaboraciones frecuentes')));
  const top=el('div',{class:'cn-rank'});for(const a of defaultRank(state.matches.filter(a=>a.name!==data.owner)).slice(0,5)){const b=el('button',{type:'button'});const mark=el('span',{class:'cn-rank-dot'});mark.style.background=color(a);b.append(mark,el('span',{},a.name),el('b',{},paperCount(a.name)));b.addEventListener('click',()=>select(a.name));top.append(b);}box.append(top);
  return;
 }
 const a=data.authors.find(a=>a.name===selected),works=state.byName.get(selected)||[];
 const avatar=el('span',{class:'cn-avatar'},initials(a.name));avatar.style.setProperty('--avatar',color(a));
 const head=el('div',{class:'cn-person-head'});const text=el('div');text.append(el('p',{class:'cn-kicker'},selected===data.owner?t('Focal researcher','Investigador central'):t('Coauthor','Coautor')),el('h2',{},a.name));head.append(avatar,text);box.append(head);
 const years=works.map(w=>w.year), stat=el('div',{class:'cn-detail-stats'});
 [[String(works.length),t('Shared publications','Publicaciones en común')],[years.length?Math.min(...years)+'–'+Math.max(...years):'—',t('Collaboration period','Período de colaboración')]].forEach(([v,k])=>{const c=el('div');c.append(el('strong',{},v),el('span',{},k));stat.append(c);});box.append(stat,profile(a));
 if(!a.scholar)box.append(el('p',{class:'cn-verified-note'},t('Exact profile not verified; this is a name search.','Perfil exacto no verificado; enlace de búsqueda por nombre.')));
 else if(a.scholarSource){const line=el('p',{class:'cn-verified-note'});line.append(t('Verified via ','Verificado mediante '),ext(t('public source ↗','fuente pública ↗'),a.scholarSource));box.append(line);}
 const clear=el('button',{class:'cn-link-button',type:'button'},t('← Back to overview','← Volver a la vista general'));clear.addEventListener('click',()=>select(selected));box.append(clear);
 box.append(el('h3',{class:'cn-work-title'},t('Shared publications','Publicaciones en común')));
 const l=el('ul',{class:'cn-works-list'});
 for(const w of works){const li=el('li');li.append(el('span',{class:'cn-paper-year'},String(w.year)),ext(w.title,w.source),el('small',{},w.venue||''));l.append(li);}box.append(l);
}
function timeline(){
 const root=$('cn-years');root.replaceChildren();const hist=new Map();for(const w of data.works)hist.set(w.year,(hist.get(w.year)||0)+1);
 const max=Math.max(...hist.values());
 for(let year=data.startYear;year<=data.endYear;year++){
  const n=hist.get(year)||0,b=el('button',{type:'button','aria-label':year+' · '+n+' '+t('publications','publicaciones'),'aria-pressed':String(exactYear===year),class:(exactYear&&year!==exactYear)||(!exactYear&&year<Number($('cn-year').value))?'cn-year-dim':''});
  const bar=el('span',{class:'cn-year-bar'});bar.style.setProperty('--bar-height',(n/max)*100+'%');bar.append(el('i',{}));b.append(el('b',{},String(n)),bar,el('small',{},String(year)));b.addEventListener('click',()=>{exactYear=exactYear===year?0:year;$('cn-year').value='0';update();});root.append(b);
 }
}
function positionMap(){
 const map=new Map(state.matches.map(a=>[a.name,{...a}]));
 const peers=state.matches.filter(a=>a.name!==data.owner);
 // Small filtered sets are re-laid out rather than floating in an otherwise empty map.
 if(peers.length<=12||$('cn-mode').value==='ego'){
  const ordered=defaultRank(peers);
  ordered.forEach((a,i)=>{const ang=-Math.PI/2+2*Math.PI*i/Math.max(1,ordered.length);const ring=ordered.length>24?(i%2?1:.76):1;map.get(a.name).x=W/2+Math.cos(ang)*420*ring;map.get(a.name).y=H/2+Math.sin(ang)*310*ring;});
 }
 return map;
}
const measureContext=document.createElement('canvas').getContext('2d');
function labelNodes(entries,map){
 const measure=text=>{if(!measureContext)return 8*text.length;measureContext.font='650 14.5px system-ui, sans-serif';return measureContext.measureText(text).width;};
 return layoutLabels(entries.map(a=>({name:a.name,x:map.get(a.name).x,y:map.get(a.name).y,r:radius(a),count:paperCount(a.name),ego:a.name===data.owner})),measure,W,H);
}
function radius(a){return a.name===data.owner?30:8+Math.sqrt(paperCount(a.name))*5.3;}
function render(){
 const oldFocus=document.activeElement?.getAttribute('data-person'),oldTag=document.activeElement?.tagName;
 const edges=$('cn-edges'),nodes=$('cn-nodes'),halos=$('cn-halos'),dir=$('cn-list');edges.replaceChildren();nodes.replaceChildren();halos.replaceChildren();dir.replaceChildren();
 const map=positionMap(),peers=state.matches.filter(a=>a.name!==data.owner),showPeers=$('cn-mode').value==='community',related=new Set(selected?[selected]:[]);drawnEdges=[];
 for(const e of state.edges){if(e.a===selected)related.add(e.b);if(e.b===selected)related.add(e.a);}
 if(showPeers&&peers.length>12){
  for(const group of data.communities){const members=peers.filter(a=>a.community===group.id);if(members.length<2)continue;const xs=members.map(a=>map.get(a.name).x),ys=members.map(a=>map.get(a.name).y);const x=(Math.min(...xs)+Math.max(...xs))/2,y=(Math.min(...ys)+Math.max(...ys))/2,rx=(Math.max(...xs)-Math.min(...xs))/2+35,ry=(Math.max(...ys)-Math.min(...ys))/2+35;
   halos.append(se('ellipse',{cx:x,cy:y,rx,ry,fill:colors[group.id%colors.length],opacity:.045,stroke:colors[group.id%colors.length],'stroke-opacity':.3,'stroke-width':1,'stroke-dasharray':'4 8','aria-hidden':'true'}));}
 }
 for(const e of state.edges){
  const ego=e.a===data.owner||e.b===data.owner;if(!ego&&!showPeers)continue;
  const a=map.get(e.a),b=map.get(e.b),highlight=selected&&(e.a===selected||e.b===selected),same=a.community===b.community;
  const stroke=same?color(a):'#7d9eb0',alpha=ego?.26:same?.4:.22,baseWidth=.5+Math.min(3,e.count*.52);
  drawnEdges.push(e);edges.append(se('line',{x1:a.x,y1:a.y,x2:b.x,y2:b.y,stroke,'stroke-opacity':alpha,'stroke-width':baseWidth,'data-a':e.a,'data-b':e.b,'data-stroke':stroke,'data-alpha':alpha,'data-base-width':baseWidth,class:'cn-edge','aria-hidden':'true'}));
 }
 const labels=labelNodes(state.matches,map);
 for(const a of [...state.matches].sort((x,y)=>(x.name===data.owner)-(y.name===data.owner))){
  const pos=map.get(a.name),ego=a.name===data.owner,chosen=a.name===selected,r=radius(a),fill=color(a);
  const g=se('g',{class:'cn-node'+(ego?' ego':'')+(chosen?' selected':''),tabindex:'0',role:'button','aria-label':a.name+', '+paperCount(a.name)+' '+t('publications','publicaciones')+', '+range(a.name),'aria-pressed':String(chosen),'data-person':a.name,opacity:selected&&!related.has(a.name)?.18:1});
  if(ego||chosen)g.append(se('circle',{cx:pos.x,cy:pos.y,r:r+8,fill:'none',stroke:fill,'stroke-opacity':.6,'stroke-width':1.5,class:'cn-ring'}));
  g.append(se('circle',{cx:pos.x,cy:pos.y,r,fill,class:'cn-node-core'}),se('title',{},a.name+' · '+paperCount(a.name)));
  if(ego||chosen||paperCount(a.name)>=4)g.append(se('text',{x:pos.x,y:pos.y+4,'text-anchor':'middle',class:'cn-initials'},ego?'CC':String(paperCount(a.name))));
  const l=labels.get(a.name);if(l){
   if(l.line&&l.line.length>4)g.prepend(se('line',{x1:l.line.x1,y1:l.line.y1,x2:l.line.x2,y2:l.line.y2,stroke:fill,class:'cn-label-leader','aria-hidden':'true'}));
   g.append(se('rect',{x:l.bb.x,y:l.bb.y,width:l.bb.w,height:l.bb.h,rx:3,class:'cn-label-hit'}));
   const label=se('text',{x:l.x,y:l.y,'text-anchor':'middle',class:'cn-name'});
   l.lines.forEach((line,i)=>label.append(se('tspan',{x:l.x,dy:i?16:0},line)));g.append(label);
  }
  g.addEventListener('click',()=>select(a.name));g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(a.name);}});
  g.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')hover(a,'pointer');});g.addEventListener('pointerleave',()=>clearHover('pointer'));
  g.addEventListener('focus',()=>{if(g.matches(':focus-visible'))hover(a,'focus');});g.addEventListener('blur',()=>clearHover('focus'));nodes.append(g);
 }
 const sort=$('cn-sort').value;const listing=sort==='name'?[...peers].sort((a,b)=>a.name.localeCompare(b.name)):sort==='recent'?[...peers].sort((a,b)=>recent(b.name)-recent(a.name)||paperCount(b.name)-paperCount(a.name)||a.name.localeCompare(b.name)):defaultRank(peers);
 for(const a of listing){const card=el('article',{class:'cn-directory-card'}),b=el('button',{type:'button','aria-pressed':String(a.name===selected),'data-person':a.name});
  const avatar=el('span',{class:'cn-avatar'},initials(a.name));avatar.style.setProperty('--avatar',color(a));
  const nm=el('span',{class:'cn-card-name'});nm.append(el('strong',{},a.name),el('small',{},paperCount(a.name)+' '+t('shared works','trabajos en común')+' · '+recent(a.name)));
  b.append(avatar,nm,el('span',{class:'cn-card-arrow'},'↗'));b.addEventListener('click',()=>{select(a.name);if(window.innerWidth<900)$('cn-detail').scrollIntoView({behavior:'smooth',block:'nearest'});});card.append(b,profile(a));dir.append(card);
 }
 const displayed=peers.length,groups=new Set(peers.map(a=>a.community)).size;
 $('cn-count').textContent=displayed;$('cn-works').textContent=state.works.length;$('cn-groups').textContent=groups;
 const years=state.works.map(w=>w.year);$('cn-period').textContent=years.length?(Math.min(...years)===Math.max(...years)?String(Math.min(...years)):Math.min(...years)+'–'+Math.max(...years)):'—';
 $('cn-status').textContent=displayed+' '+t('coauthors shown','coautores visibles')+' · '+state.works.length+' '+t('publications in period','publicaciones del período')+' · '+state.edges.length+' '+t('connections','conexiones');
 if(!peers.length)dir.append(el('p',{},t('No matching coauthors.','No hay coautores que coincidan.')));
 clearHover();
 if(oldFocus){const target=[...document.querySelectorAll('[data-person]')].find(e=>e.getAttribute('data-person')===oldFocus&&e.tagName===oldTag);if(target)target.focus({preventScroll:true});}
}
function update(){state=compute(data,Number($('cn-year').value),Number($('cn-min').value),$('cn-search').value,exactYear);if(selected&&!state.matches.some(a=>a.name===selected))selected=null;resetView();render();detail();timeline();}
fetch('/assets/coauthor-data.json?v=20261229b').then(r=>{if(!r.ok)throw Error(r.status);return r.json();}).then(v=>{data=v;for(const i of ['cn-search','cn-min','cn-mode','cn-sort'])$(i).addEventListener(i==='cn-search'?'input':'change',update);$('cn-year').addEventListener('change',()=>{exactYear=0;update();});$('cn-all-years').addEventListener('click',()=>{exactYear=0;$('cn-year').value='0';update();});$('cn-clear').addEventListener('click',()=>{$('cn-search').value='';$('cn-min').value='1';$('cn-year').value='0';$('cn-mode').value='community';$('cn-sort').value='works';exactYear=0;selected=null;update();});update();}).catch(e=>{$('cn-status').textContent=t('The network could not be loaded. Download the data below.','No se pudo cargar la red. Descarga los datos a continuación.');console.error(e);});
})();
