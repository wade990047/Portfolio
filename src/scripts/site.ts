import {url,workURL,choosePair,email} from '../lib/shared';
import {initPlayers} from './media';
import {initRestrictions} from './restrictions';

const controller=new AbortController();const {signal}=controller;
initRestrictions(signal);initPlayers(signal);
// Navigation uses native details for a readable, usable no-JavaScript fallback.
const mobile=document.querySelector<HTMLDetailsElement>('#mobile-menu');
const dropdowns=[...document.querySelectorAll<HTMLDetailsElement>('.nav-dropdown')];
let pinned:HTMLDetailsElement|undefined;
const sync=(d:HTMLDetailsElement)=>d.querySelector('summary')?.setAttribute('aria-expanded',String(d.open));
const close=(focus=false)=>{dropdowns.forEach(d=>{d.open=false;sync(d);});pinned=undefined;if(mobile?.open){mobile.open=false;sync(mobile);if(focus)mobile.querySelector('summary')?.focus();}};
dropdowns.forEach(d=>{
  const summary=d.querySelector('summary')!;sync(d);
  const open=()=>{dropdowns.filter(other=>other!==d).forEach(other=>{other.open=false;sync(other);});d.open=true;sync(d);};
  summary.addEventListener('click',e=>{e.preventDefault();open();pinned=d;},{signal});
  summary.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){e.preventDefault();open();d.querySelector('a')?.focus();}},{signal});
  d.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'&&matchMedia('(min-width:1024px)').matches)open();},{signal});
  d.addEventListener('pointerleave',()=>{if(pinned!==d&&!d.contains(document.activeElement)&&matchMedia('(min-width:1024px)').matches){d.open=false;sync(d);}},{signal});
  d.addEventListener('toggle',()=>sync(d),{signal});
});
if(mobile){sync(mobile);mobile.addEventListener('toggle',()=>sync(mobile),{signal});mobile.querySelector('[data-close-menu]')?.addEventListener('click',()=>close(true),{signal});}
document.addEventListener('keydown',e=>{if(e.key==='Escape'){const opened=dropdowns.find(d=>d.open);close(!!mobile?.open);if(!mobile?.open&&opened&&matchMedia('(min-width:1024px)').matches)opened.querySelector('summary')?.focus();}},{signal});
document.addEventListener('pointerdown',e=>{if(!(e.target as Element).closest('.site-header'))close();},{signal});
document.addEventListener('focusin',e=>{if(!(e.target as Element).closest('.site-header'))close();},{signal});

const toggle=document.querySelector<HTMLButtonElement>('[data-motion-toggle]');
const motionQuery=matchMedia('(prefers-reduced-motion: reduce)');
function syncMotion(){const paused=document.documentElement.dataset.motion==='paused';if(toggle){toggle.setAttribute('aria-pressed',String(paused));toggle.textContent=motionQuery.matches?'系統已設定減少動態':paused?'啟用頁面動態':'暫停頁面動態';toggle.disabled=motionQuery.matches;}}
syncMotion();motionQuery.addEventListener('change',syncMotion,{signal});
toggle?.addEventListener('click',()=>{const paused=document.documentElement.dataset.motion!=='paused';document.documentElement.dataset.motion=paused?'paused':'running';try{localStorage.setItem('longchin-motion-v1',paused?'paused':'running');}catch{}syncMotion();},{signal});
const visibility=()=>{document.documentElement.dataset.hidden=String(document.hidden);};visibility();document.addEventListener('visibilitychange',visibility,{signal});

document.querySelector('[data-copy-email]')?.addEventListener('click',async()=>{const status=document.querySelector('.copy-status');try{await navigator.clipboard.writeText(email);if(status)status.textContent='信箱已複製。';}catch{if(status)status.textContent='無法自動複製，請選取上方信箱文字。';}},{signal});

const candidatesElement=document.querySelector('#preview-candidates');
if(candidatesElement){
  type Preview={id:string;title:string;kind:string;src:string;width:number;height:number};
  const candidates=JSON.parse(candidatesElement.textContent||'[]') as Preview[];
  let pair:Preview[]=[];
  const navigation=performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming|undefined;
  if(navigation?.type==='back_forward')try{const ids=JSON.parse(sessionStorage.getItem('longchin-home-pair-v1')||'[]') as string[];pair=ids.map(id=>candidates.find(w=>w.id===id)).filter((x):x is Preview=>!!x);}catch{}
  if(pair.length!==Math.min(2,candidates.length))pair=choosePair(candidates);
  try{sessionStorage.setItem('longchin-home-pair-v1',JSON.stringify(pair.map(w=>w.id)));}catch{}
  document.querySelectorAll<HTMLAnchorElement>('[data-home-frame]').forEach((frame,i)=>{const work=pair[i];if(!work){frame.hidden=true;return;}frame.href=workURL(work.id);const image=frame.querySelector('img')!;image.src=url(work.src);image.alt=work.title+'作品畫面';image.width=work.width;image.height=work.height;frame.querySelector('small')!.textContent=work.kind;frame.querySelector('strong')!.textContent=work.title;});
}

// Re-evaluate only after pointer/scroll/resize events, coalesced to one animation frame.
const partnerRows=[...document.querySelectorAll<HTMLElement>('.partner-row')];
if(partnerRows.length){
  let pointer:{x:number;y:number}|undefined;let frame=0;let current:HTMLElement|undefined;
  const hit=()=>{frame=0;const next=pointer?(document.elementFromPoint(pointer.x,pointer.y)?.closest('.partner-row') as HTMLElement|undefined):undefined;if(next===current)return;current?.removeAttribute('data-hover');next?.setAttribute('data-hover','');current=next;};
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(hit);};
  document.addEventListener('pointermove',e=>{pointer=e.pointerType==='mouse'?{x:e.clientX,y:e.clientY}:undefined;schedule();},{signal,passive:true});
  document.documentElement.addEventListener('pointerleave',()=>{pointer=undefined;schedule();},{signal});
  window.addEventListener('scroll',schedule,{signal,passive:true});window.addEventListener('resize',schedule,{signal,passive:true});
  const filters=document.querySelector('[data-partner-filters]');
  const filter=()=>{const c=new URLSearchParams(location.search).get('category')||'';const category=['creators','illustrators'].includes(c)?c:'';partnerRows.forEach(row=>{row.hidden=!!category&&row.dataset.partnerCategory!==category;});filters?.querySelectorAll<HTMLAnchorElement>('a').forEach(a=>{a.dataset.category===category?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current');});const empty=document.querySelector<HTMLElement>('[data-partner-empty]');if(empty)empty.hidden=partnerRows.some(r=>!r.hidden);schedule();};
  filter();window.addEventListener('popstate',filter,{signal});
  filters?.addEventListener('click',event=>{const e=event as MouseEvent;if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;const a=(e.target as Element).closest<HTMLAnchorElement>('a');if(a){e.preventDefault();history.pushState({},'',a.href);filter();}},{signal});
  signal.addEventListener('abort',()=>cancelAnimationFrame(frame));
}

try {const list=JSON.parse(sessionStorage.getItem('longchin-list-v1')||'null');if(list?.href){const href=new URL(list.href);if(href.origin===location.origin&&href.pathname===url('pages/works.html'))document.querySelectorAll<HTMLAnchorElement>('[data-back-to-works]').forEach(a=>a.href=href.href);}}catch{}
const legacy=document.querySelector('#legacy-mapping');
if(legacy){const mapping=JSON.parse(legacy.textContent||'{}') as Record<string,string>;const id=new URLSearchParams(location.search).get('id')||'';if(Object.hasOwn(mapping,id)){const target=mapping[id];const p=document.querySelector('[data-legacy-message]')!;const a=document.createElement('a');a.href=target;a.textContent='開啟這件作品';p.replaceChildren(a);location.replace(target);}else{document.querySelector('[data-legacy-heading]')!.textContent='找不到這件作品';document.querySelector('[data-legacy-message]')!.textContent='請從下方選擇作品，或回到作品列表。';}}
// Chapter tracking follows the actual reading position; no scroll hijacking or idle loop.
const chapterNav=document.querySelector<HTMLElement>('.chapter-nav');
if(chapterNav){
  const anchors=[...chapterNav.querySelectorAll<HTMLAnchorElement>('a')];
  const chapters=anchors.map(a=>document.getElementById(a.hash.slice(1)));
  let frame=0;
  const updateChapter=()=>{frame=0;const edge=chapterNav.getBoundingClientRect().bottom+48;let active=0;chapters.forEach((chapter,i)=>{if(chapter&&chapter.getBoundingClientRect().top<=edge)active=i;});anchors.forEach((a,i)=>{if(i===active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});};
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(updateChapter);};
  window.addEventListener('scroll',schedule,{signal,passive:true});window.addEventListener('resize',schedule,{signal,passive:true});
  signal.addEventListener('abort',()=>cancelAnimationFrame(frame));updateChapter();
}
// Only the three featured film frames get a one-time cut-in. Content is always visible.
const featuredFrames=document.querySelectorAll<HTMLElement>('.case-image');
if(featuredFrames.length&&'IntersectionObserver' in window){
  const observer=new IntersectionObserver(entries=>{for(const entry of entries){if(entry.isIntersecting){if(!motionQuery.matches&&document.documentElement.dataset.motion!=='paused')entry.target.classList.add('frame-in-view');observer.unobserve(entry.target);}}},{threshold:.25});
  featuredFrames.forEach(frame=>observer.observe(frame));signal.addEventListener('abort',()=>observer.disconnect());
}
// Native page navigation needs no SPA listeners. Retain handlers for bfcache pages.
window.addEventListener('pagehide',e=>{if(!e.persisted)controller.abort();},{once:true});
