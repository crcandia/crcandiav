(function(){
'use strict';
const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function compute(data,year=0,min=1,query=''){
 const works=data.works.filter(w=>w.year>=year);
 const owner=data.owner, byName=new Map(), edges=new Map();
 for(const w of works){
  for(const n of w.authors){if(!byName.has(n))byName.set(n,[]);byName.get(n).push(w);}
  for(let i=0;i<w.authors.length;i++)for(let j=i+1;j<w.authors.length;j++){
   const [a,b]=[w.authors[i],w.authors[j]].sort(), k=JSON.stringify([a,b]);
   if(!edges.has(k))edges.set(k,{a,b,count:0});edges.get(k).count++;
  }
 }
 const matches=data.authors.filter(a=>a.name===owner||((byName.get(a.name)||[]).length>=min&&normalize(a.name).includes(normalize(query.trim()))));
 const allowed=new Set(matches.map(a=>a.name));
 return {works,byName,matches,edges:[...edges.values()].filter(e=>allowed.has(e.a)&&allowed.has(e.b))};
}
if(typeof module!=='undefined'&&module.exports){module.exports={compute,normalize};return;}
const $=id=>document.getElementById(id), svg=$('cn-svg'); if(!svg)return;
const es=document.documentElement.lang==='es', t=(en,sp)=>es?sp:en, ownerEl=$('cn-detail');
const ns='http://www.w3.org/2000/svg';
const palette=['#087f86','#596a99','#bc7950','#3c9678','#ad5983','#738841','#ab8e3c','#5b8db6','#a66c65'];
const el=(tag,attrs={},value)=>{const e=document.createElement(tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);if(value!==undefined)e.textContent=value;return e;};
const se=(tag,attrs={},value)=>{const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);if(value!==undefined)e.textContent=value;return e;};
const ext=(label,url)=>el('a',{href:url,target:'_blank',rel:'noopener noreferrer'},label);
let data,state,selected=null,z=1,px=0,py=0,drag=null,moved=false;
function transform(){ $('cn-viewport').setAttribute('transform','translate('+px+' '+py+') scale('+z+')');}
function zoom(factor){const next=Math.min(3.5,Math.max(.7,z*factor)), cx=450,cy=385;px=cx-(cx-px)*next/z;py=cy-(cy-py)*next/z;z=next;transform();}
$('cn-plus').addEventListener('click',()=>zoom(1.24));$('cn-minus').addEventListener('click',()=>zoom(.80645));
$('cn-reset').addEventListener('click',()=>{z=1;px=py=0;transform();});
svg.addEventListener('pointerdown',e=>{if(e.button!==0||e.target.closest('.cn-node'))return;drag={x:e.clientX,y:e.clientY,px,py};moved=false;svg.setPointerCapture(e.pointerId);});
svg.addEventListener('pointermove',e=>{if(!drag)return;const r=svg.getBoundingClientRect(), scale=900/r.width;px=drag.px+(e.clientX-drag.x)*scale;py=drag.py+(e.clientY-drag.y)*scale;moved=true;transform();});
svg.addEventListener('pointerup',()=>drag=null);svg.addEventListener('pointercancel',()=>drag=null);
function paperCount(n){return (state.byName.get(n)||[]).length;}
function select(n){selected=selected===n?null:n;render();detail();}
function detail(){
 ownerEl.replaceChildren();
 if(!selected){ownerEl.append(el('p',{class:'cn-kicker'},t('Explore the network','Explora la red')),el('h2',{},t('Select a coauthor','Selecciona un coautor')),el('p',{},t('Choose a name or node to see shared publications and find the author on Google Scholar.','Selecciona un nombre o nodo para ver las publicaciones en común y encontrar al autor en Google Scholar.')));return;}
 const a=data.authors.find(a=>a.name===selected),works=state.byName.get(selected)||[];
 ownerEl.append(el('p',{class:'cn-kicker'},selected===data.owner?t('Researcher','Investigador'):t('Coauthor','Coautor')),el('h2',{},a.name),el('p',{},works.length+' '+(selected===data.owner?t('listed works','publicaciones incluidas'):t('shared publications','publicaciones en común'))));
 if(a.scholar){ownerEl.append(ext(t('Google Scholar profile ↗','Perfil Google Scholar ↗'),a.scholar));const p=el('p');p.append(t('Profile linked by ','Perfil enlazado por '),ext(t('public author / institution source ↗','fuente pública del autor o institución ↗'),a.scholarSource));ownerEl.append(p);}
 else {ownerEl.append(ext(t('Search for this author on Google Scholar ↗','Buscar autor en Google Scholar ↗'),'https://scholar.google.com/citations?view_op=search_authors&mauthors='+encodeURIComponent(a.name)),el('p',{},t('Exact profile not verified.','Perfil exacto no verificado.')));}
 const l=el('ul'); for(const w of works){const li=el('li');li.append(ext(w.title,w.source),el('small',{},w.year+(w.venue?' · '+w.venue:'')));l.append(li);}ownerEl.append(l);
}
function render(){
 const oldFocus=document.activeElement?.getAttribute('data-person'),oldTag=document.activeElement?.tagName;
 const edges=$('cn-edges'),nodes=$('cn-nodes'),dir=$('cn-list');edges.replaceChildren();nodes.replaceChildren();dir.replaceChildren();
 const showPeers=$('cn-peers').checked, map=new Map(state.matches.map(a=>[a.name,a]));
 const peers=state.matches.filter(a=>a.name!==data.owner).sort((a,b)=>paperCount(b.name)-paperCount(a.name)||a.name.localeCompare(b.name));
 const labeled=new Set(peers.slice(0,11).map(a=>a.name)); if($('cn-search').value.trim())for(const a of peers)labeled.add(a.name);
 const related=new Set(selected?[selected]:[]);
 for(const e of state.edges){if(e.a===selected)related.add(e.b);if(e.b===selected)related.add(e.a);}
 for(const e of state.edges){
  const ego=e.a===data.owner||e.b===data.owner;if(!ego&&!showPeers)continue;
  const a=map.get(e.a),b=map.get(e.b),highlight=selected&&(e.a===selected||e.b===selected);
  edges.append(se('line',{x1:a.x,y1:a.y,x2:b.x,y2:b.y,stroke:highlight?'#087f86':ego?'#7b9ca1':'#94aeb1','stroke-opacity':highlight?.82:selected?.07:ego?.35:.25,'stroke-width':highlight?2.2+Math.min(2,e.count*.4):.7+Math.min(2,e.count*.24),class:'cn-edge','aria-hidden':'true'}));
 }
 for(const a of [...state.matches].sort((x,y)=>(x.name===data.owner)-(y.name===data.owner))){
  const ego=a.name===data.owner,selectedHere=a.name===selected, count=paperCount(a.name),r=ego?23:6+Math.sqrt(count)*4.4;
  const g=se('g',{class:'cn-node'+(ego?' ego':'')+(selectedHere?' selected':''),tabindex:'0',role:'button','aria-label':a.name+', '+count+' '+t('publications','publicaciones'),'aria-pressed':String(selectedHere),'data-person':a.name,opacity:selected&&!related.has(a.name)?.3:1});
  g.append(se('circle',{cx:a.x,cy:a.y,r,fill:ego?'#183c44':palette[a.community%palette.length]}),se('title',{},a.name+' · '+count));
  if(ego||selectedHere||labeled.has(a.name)){const right=a.x<190||(a.x>=450&&a.x<710);g.append(se('text',{x:ego?a.x:a.x+(right?r+5:-r-5),y:ego?a.y+40:a.y+4,'text-anchor':ego?'middle':right?'start':'end'},a.name));}
  g.addEventListener('click',()=>select(a.name));g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(a.name);}});
  nodes.append(g);
 }
 for(const a of peers){const b=el('button',{type:'button','aria-pressed':String(a.name===selected),'data-person':a.name});b.append(el('span',{},a.name),el('small',{},String(paperCount(a.name))));b.addEventListener('click',()=>select(a.name));dir.append(b);}
 $('cn-status').textContent=peers.length+' '+t('coauthors shown','coautores visibles')+' · '+state.works.length+' '+t('works in period','publicaciones del período');
 if(!peers.length)dir.append(el('p',{},t('No matching coauthors.','No hay coautores que coincidan.')));
 if(oldFocus){const target=[...document.querySelectorAll('[data-person]')].find(e=>e.getAttribute('data-person')===oldFocus&&e.tagName===oldTag);if(target)target.focus();}
}
function update(){state=compute(data,Number($('cn-year').value),Number($('cn-min').value),$('cn-search').value);if(selected&&!state.matches.some(a=>a.name===selected))selected=null;render();detail();}
fetch('/assets/coauthor-data.json').then(r=>{if(!r.ok)throw Error(r.status);return r.json();}).then(v=>{data=v;for(const i of ['cn-search','cn-min','cn-year','cn-peers'])$(i).addEventListener(i==='cn-search'?'input':'change',update);update();}).catch(()=>{$('cn-status').textContent=t('The network could not be loaded. Download the data below.','No se pudo cargar la red. Descarga los datos a continuación.');});
})();
