import fs from 'node:fs';
import path from 'node:path';
import type {Portfolio,Work,CardData} from './types';
import { categories,completionDate } from './shared';
import mediaData from '../generated/media.json';

const text=fs.readFileSync(path.resolve('assets/js/content.js'),'utf8');
export const data=JSON.parse(text.slice(text.indexOf('{')).replace(/;\s*$/,'')) as Portfolio;
// Retain every original field, including fields added by future maintenance scripts.
if(!Array.isArray(data.works)||!Array.isArray(data.partners))throw new Error('作品資料格式錯誤');
const ids=new Set<string>();
for(const w of data.works){if(!w.id||ids.has(w.id)||!w.title||!(w.category in categories))throw new Error(`作品資料不完整：${w.id}`);ids.add(w.id);}
export const works=[...data.works].sort((a,b)=>completionDate(b)-completionDate(a));
export const media=mediaData as Record<string,{width:number;height:number;bytes:number;sha256:string}>;
export const size=(src:string)=>media[src]||{width:960,height:540};
export function cardData(w:Work):CardData {const dim=size(w.cover);return {id:w.id,title:w.title,category:w.category,kind:w.kind||categories[w.category],date:w.date,client:w.client||'',collaborators:w.collaborators||'',cover:w.cover,width:dim.width||960,height:dim.height||540,hasVideo:!!w.videos?.length};}
export const groups=(w:Work)=>w.creditGroups?.length?w.creditGroups:[{title:'',rows:w.creditRows||[]}];
export function myRoles(w:Work){return [...new Set(groups(w).flatMap(g=>g.rows.filter(r=>r.names.some(n=>n.includes('龍沁'))).map(r=>r.role)))];}
