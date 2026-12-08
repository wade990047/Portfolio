import {useEffect,useRef,useState} from 'react';
import WorkCard from './WorkCard';
import {categories,url} from '../lib/shared';
import type {CardData} from '../lib/types';

export default function WorkFilter({works}:{works:CardData[]}) {
  const [category,setCategory]=useState('');const [q,setQ]=useState('');
  const typing=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
  useEffect(()=>{
    const read=()=>{const p=new URLSearchParams(location.search);const c=p.get('category')||'';setCategory(c in categories?c:'');setQ(p.get('q')||'');};read();
    const restore=()=>{try{const saved=JSON.parse(sessionStorage.getItem('longchin-list-v1')||'null');if(saved?.href===location.href){requestAnimationFrame(()=>{document.getElementById(saved.focus)?.focus({preventScroll:true});window.scrollTo(0,saved.scroll);});}}catch{}};
    restore();window.addEventListener('popstate',read);window.addEventListener('pageshow',restore);
    return ()=>{window.removeEventListener('popstate',read);window.removeEventListener('pageshow',restore);clearTimeout(typing.current);};
  },[]);
  function update(c:string,query:string,replace=false){
    setCategory(c);setQ(query);const u=new URL(location.href);c?u.searchParams.set('category',c):u.searchParams.delete('category');query?u.searchParams.set('q',query):u.searchParams.delete('q');
    if(u.href!==location.href)history[replace?'replaceState':'pushState']({},'',u);
  }
  const query=q.trim().toLocaleLowerCase();
  const categoryURL=(key:string)=>{const params=new URLSearchParams();if(key)params.set('category',key);if(q)params.set('q',q);return url('pages/works.html')+(params.size?'?'+params.toString():'');};
  const filtered=works.filter(w=>(!category||w.category===category)&&[w.title,w.client,w.collaborators,w.kind,categories[w.category]].some(x=>x.toLocaleLowerCase().includes(query)));
  return <div className="collection">
    <nav className="filters" aria-label="作品分類">{[['','全部作品'],...Object.entries(categories)].map(([key,label])=><a key={key} href={categoryURL(key)} aria-current={category===key?'page':undefined} onClick={e=>{if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();update(key,q);}}>{label}</a>)}</nav>
    <form className="collection-tools" role="search" onSubmit={e=>{e.preventDefault();update(category,q);}}>
      <p aria-live="polite" aria-atomic="true">{filtered.length} 件作品 <span className="sort-note">依完成時間排序</span></p>
      <div className="search-field"><label htmlFor="work-search">搜尋作品</label><input id="work-search" name="q" type="search" placeholder="作品、委託人或合作人…" autoComplete="off" value={q} onChange={e=>{const replace=!!typing.current;clearTimeout(typing.current);update(category,e.target.value,replace);typing.current=setTimeout(()=>{typing.current=undefined;},600);}}/><button type="button" onClick={()=>update(category,'')} disabled={!q}>清除</button></div>
    </form>
    <div className="work-grid" onClick={e=>{const a=(e.target as HTMLElement).closest<HTMLAnchorElement>('.card-link');if(a)try{sessionStorage.setItem('longchin-list-v1',JSON.stringify({href:location.href,focus:a.id,scroll:window.scrollY}));}catch{}}}>
      {filtered.map(w=><WorkCard key={w.id} work={w}/>)}
    </div>
    {!filtered.length?<div className="empty"><h2>沒有符合的作品</h2><p>試試其他關鍵字，或清除篩選查看全部作品。</p><button className="button" onClick={()=>update('','')}>查看全部作品</button></div>:null}
    <noscript><p className="notice">目前顯示全部作品。啟用 JavaScript 後可使用分類與搜尋；仍可直接開啟各件作品。</p></noscript>
  </div>;
}
