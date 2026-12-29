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
if(typeof module!=='undefined'&&module.exports){module.exports={compute,normalize};return;}
const $=id=>document.getElementById(id),svg=$('cn-svg');if(!svg)return;
const es=document.documentElement.lang==='es',t=(en,sp)=>es?sp:en,ns='http://www.w3.org/2000/svg';
const colors=['#62d5c7','#9bb7ff','#f9b974','#d6a5fa','#90dd91','#f59bb5','#f5dd78','#81d2f8','#e6a990'];
const el=(tag,a={},v)=>{const e=document.createElement(tag);for(const [k,x] of Object.entries(a))e.setAttribute(k,x);if(v!==undefined)e.textContent=v;return e;};
const se=(tag,a={},v)=>{const e=document.createElementNS(ns,tag);for(const [k,x] of Object.entries(a))e.setAttribute(k,x);if(v!==undefined)e.textContent=v;return e;};
const ext=(label,url,cl='')=>el('a',{href:url,target:'_blank',rel:'noopener noreferrer',class:cl},label);
const initials=s=>s.split(/\s+/).map(x=>x[0]).filter(Boolean).slice(0,2).join('');
const shortName=name=>{const parts=name.split(' ');return parts.length>2?parts[0]+' '+parts.slice(-1)[0]:name;};
let data,state,selected=null,exactYear=0,z=1,px=0,py=0,drag=null;
const W=1160,H=840;
function transform(){$('cn-viewport').setAttribute('transform','translate('+px+' '+py+') scale('+z+')');}
function resetView(){z=1;px=py=0;transform();}
function zoom(factor,cx=W/2,cy=H/2){const next=Math.min(4,Math.max(.75,z*factor));px=cx-(cx-px)*next/z;py=cy-(cy-py)*next/z;z=next;transform();}
$('cn-plus').addEventListener('click',()=>zoom(1.25));$('cn-minus').addEventListener('click',()=>zoom(.8));$('cn-reset').addEventListener('click',resetView);
$('cn-full').addEventListener('click',()=>{const g=svg.closest('.cn-graph');if(document.fullscreenElement){document.exitFullscreen?.();return;}if(g.requestFullscreen)g.requestFullscreen().catch(()=>g.classList.toggle('cn-expanded'));else g.classList.toggle('cn-expanded');});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){svg.closest('.cn-graph').classList.remove('cn-expanded');}});
svg.addEventListener('pointerdown',e=>{if(e.button!==0||e.target.closest('.cn-node'))return;drag={x:e.clientX,y:e.clientY,px,py};svg.setPointerCapture(e.pointerId);});
svg.addEventListener('pointermove',e=>{if(!drag)return;const r=svg.getBoundingClientRect(),scale=W/r.width;px=drag.px+(e.clientX-drag.x)*scale;py=drag.py+(e.clientY-drag.y)*scale;transform();});
svg.addEventListener('pointerup',()=>drag=null);svg.addEventListener('pointercancel',()=>drag=null);
svg.addEventListener('wheel',e=>{if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();const r=svg.getBoundingClientRect();zoom(e.deltaY<0?1.16:.86,(e.clientX-r.left)*W/r.width,(e.clientY-r.top)*H/r.height);},{passive:false});
const paperCount=n=>(state.byName.get(n)||[]).length;
const recent=n=>Math.max(0,...(state.byName.get(n)||[]).map(w=>w.year));
const color=a=>a.name===data.owner?'#f2f6f5':colors[a.community%colors.length];
function select(n){selected=selected===n?null:n;render();detail();}
function profile(a){return a.scholar?ext(t('Google Scholar profile ↗','Perfil Google Scholar ↗'),a.scholar,'cn-scholar'):ext(t('Find on Google Scholar ↗','Buscar en Google Scholar ↗'),'https://scholar.google.com/citations?view_op=search_authors&mauthors='+encodeURIComponent(a.name),'cn-scholar');}
function hover(a){$('cn-hover').textContent=a?a.name+' · '+paperCount(a.name)+' '+t('publications','publicaciones'):selected?selected+' · '+paperCount(selected)+' '+t('publications','publicaciones'):t('Select a node to explore a researcher','Selecciona un nodo para explorar un investigador');}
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
function labelNodes(entries,map,related){
 const accepted=[],labels=new Map(),radii=Object.fromEntries(entries.map(a=>[a.name,radius(a)]));
 const prominent=defaultRank(entries.filter(a=>a.name!==data.owner)).slice(0,13).map(a=>a.name);
 const focus=entries.filter(a=>a.name===data.owner||a.name===selected||(selected&&related.has(a.name))||prominent.includes(a.name)||entries.length<=13).sort((a,b)=>Number(b.name===selected)-Number(a.name===selected)||Number(b.name===data.owner)-Number(a.name===data.owner)||paperCount(b.name)-paperCount(a.name));
 const overlaps=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
 for(const a of focus){const pos=map.get(a.name),ego=a.name===data.owner,name=ego?a.name:a.name, r=radii[a.name],w=Math.min(260,6.85*name.length+9),h=20;
  const candidates=ego?[[0,r+22,'middle']]:[[r+7,5,'start'],[-r-7,5,'end'],[0,-r-9,'middle'],[0,r+19,'middle']];
  for(const [dx,dy,anchor] of candidates){
   let x=pos.x+dx,y=pos.y+dy,bb={x:anchor==='end'?x-w:anchor==='middle'?x-w/2:x,y:y-h+5,w,h};
   if(bb.x<8||bb.x+bb.w>W-8||bb.y<8||bb.y+bb.h>H-8)continue;
   if(accepted.some(b=>overlaps(bb,b)))continue;
   if(entries.some(o=>o.name!==a.name&&o.name!==data.owner&&overlaps(bb,{x:map.get(o.name).x-radii[o.name]-3,y:map.get(o.name).y-radii[o.name]-3,w:2*radii[o.name]+6,h:2*radii[o.name]+6})))continue;
   labels.set(a.name,{x,y,anchor,name});accepted.push(bb);break;
  }
 }
 return labels;
}
function radius(a){return a.name===data.owner?30:8+Math.sqrt(paperCount(a.name))*5.3;}
function render(){
 const oldFocus=document.activeElement?.getAttribute('data-person'),oldTag=document.activeElement?.tagName;
 const edges=$('cn-edges'),nodes=$('cn-nodes'),halos=$('cn-halos'),dir=$('cn-list');edges.replaceChildren();nodes.replaceChildren();halos.replaceChildren();dir.replaceChildren();
 const map=positionMap(),peers=state.matches.filter(a=>a.name!==data.owner),showPeers=$('cn-mode').value==='community',related=new Set(selected?[selected]:[]);
 for(const e of state.edges){if(e.a===selected)related.add(e.b);if(e.b===selected)related.add(e.a);}
 if(showPeers&&peers.length>12){
  for(const group of data.communities){const members=peers.filter(a=>a.community===group.id);if(members.length<2)continue;const xs=members.map(a=>map.get(a.name).x),ys=members.map(a=>map.get(a.name).y);const x=(Math.min(...xs)+Math.max(...xs))/2,y=(Math.min(...ys)+Math.max(...ys))/2,rx=(Math.max(...xs)-Math.min(...xs))/2+35,ry=(Math.max(...ys)-Math.min(...ys))/2+35;
   halos.append(se('ellipse',{cx:x,cy:y,rx,ry,fill:colors[group.id%colors.length],opacity:.045,stroke:colors[group.id%colors.length],'stroke-opacity':.3,'stroke-width':1,'stroke-dasharray':'4 8','aria-hidden':'true'}));}
 }
 for(const e of state.edges){
  const ego=e.a===data.owner||e.b===data.owner;if(!ego&&!showPeers)continue;
  const a=map.get(e.a),b=map.get(e.b),highlight=selected&&(e.a===selected||e.b===selected),same=a.community===b.community;
  edges.append(se('line',{x1:a.x,y1:a.y,x2:b.x,y2:b.y,stroke:highlight?'#dcfdf5':same?color(a):'#7d9eb0','stroke-opacity':highlight?.95:selected?.055:ego?.28:same?.42:.23,'stroke-width':highlight?2.2+e.count*.46:.5+Math.min(3,e.count*.52),class:'cn-edge','aria-hidden':'true'}));
 }
 const labels=labelNodes(state.matches,map,related);
 for(const a of [...state.matches].sort((x,y)=>(x.name===data.owner)-(y.name===data.owner))){
  const pos=map.get(a.name),ego=a.name===data.owner,chosen=a.name===selected,r=radius(a),fill=color(a);
  const g=se('g',{class:'cn-node'+(ego?' ego':'')+(chosen?' selected':''),tabindex:'0',role:'button','aria-label':a.name+', '+paperCount(a.name)+' '+t('publications','publicaciones'),'aria-pressed':String(chosen),'data-person':a.name,opacity:selected&&!related.has(a.name)?.18:1});
  if(ego||chosen)g.append(se('circle',{cx:pos.x,cy:pos.y,r:r+8,fill:'none',stroke:fill,'stroke-opacity':.6,'stroke-width':1.5,class:'cn-ring'}));
  g.append(se('circle',{cx:pos.x,cy:pos.y,r,fill,class:'cn-node-core'}),se('title',{},a.name+' · '+paperCount(a.name)));
  if(ego||chosen||paperCount(a.name)>=4)g.append(se('text',{x:pos.x,y:pos.y+4,'text-anchor':'middle',class:'cn-initials'},ego?'CC':String(paperCount(a.name))));
  const l=labels.get(a.name);if(l)g.append(se('text',{x:l.x,y:l.y,'text-anchor':l.anchor,class:'cn-name'},l.name));
  g.addEventListener('click',()=>select(a.name));g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(a.name);}});
  g.addEventListener('pointerenter',()=>hover(a));g.addEventListener('pointerleave',()=>hover(null));g.addEventListener('focus',()=>hover(a));nodes.append(g);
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
 hover(null);
 if(oldFocus){const target=[...document.querySelectorAll('[data-person]')].find(e=>e.getAttribute('data-person')===oldFocus&&e.tagName===oldTag);if(target)target.focus({preventScroll:true});}
}
function update(){state=compute(data,Number($('cn-year').value),Number($('cn-min').value),$('cn-search').value,exactYear);if(selected&&!state.matches.some(a=>a.name===selected))selected=null;resetView();render();detail();timeline();}
fetch('/assets/coauthor-data.json?v=20261229b').then(r=>{if(!r.ok)throw Error(r.status);return r.json();}).then(v=>{data=v;for(const i of ['cn-search','cn-min','cn-mode','cn-sort'])$(i).addEventListener(i==='cn-search'?'input':'change',update);$('cn-year').addEventListener('change',()=>{exactYear=0;update();});$('cn-all-years').addEventListener('click',()=>{exactYear=0;$('cn-year').value='0';update();});$('cn-clear').addEventListener('click',()=>{$('cn-search').value='';$('cn-min').value='1';$('cn-year').value='0';$('cn-mode').value='community';$('cn-sort').value='works';exactYear=0;selected=null;update();});update();}).catch(e=>{$('cn-status').textContent=t('The network could not be loaded. Download the data below.','No se pudo cargar la red. Descarga los datos a continuación.');console.error(e);});
})();
