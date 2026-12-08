import type {Category} from './types';
export const base='/Portfolio/';
export const site='https://wade990047.github.io';
export const url=(p='')=>base+p.replace(/^\/+/, '');
export const workURL=(id:string)=>url(`pages/projects/${encodeURIComponent(id)}/`);
export const categories:Record<Category,string>={events:'活動邀請',pv:'PV 動畫',original:'原創',short:'短影音宣傳',tools:'工具網站',other:'其他'};
export const categoryKeys=Object.keys(categories) as Category[];
export function completionDate(work:{date?:string}) {
  const match=(work.date||'').trim().match(/^(\d{4})[.\/-](\d{1,2})[.\/-](\d{1,2})(?:\s*[–—~～至-]\s*(?:(\d{4})[.\/-])?(?:(\d{1,2})[.\/-])?(\d{1,2}))?$/);
  if(!match)return 0;
  const [,y,m,d,ey,em,ed]=match;return Number(ey||y)*10000+Number(em||m)*100+Number(ed||d);
}
export function choosePair<T>(items:T[],random= Math.random):T[] {
  const pool=[...items];for(let i=pool.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}return pool.slice(0,2);
}
export const email='wade990047@gmail.com';
