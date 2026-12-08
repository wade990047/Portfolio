import type {CardData} from '../lib/types';
import {workURL,url} from '../lib/shared';
export default function WorkCard({work,priority=false}:{work:CardData;priority?:boolean}) {
  return <article className="work-card" data-work-id={work.id}>
    <a id={`card-${work.id}`} href={workURL(work.id)} className="card-link">
      <div className={`card-image${work.width<work.height?' portrait':''}`}><img src={url(work.cover)} alt={`${work.title}作品畫面`} width={work.width} height={work.height} loading={priority?'eager':'lazy'} fetchPriority={priority?'high':undefined} draggable={false}/>{work.hasVideo?<span className="play-mark" aria-label="含影片">▶</span>:null}</div>
      <div className="card-meta"><span>{work.kind}</span>{work.date?<span className="date">{work.date}</span>:null}</div>
      <h3>{work.title}</h3>
      {work.collaborators?<p>合作：{work.collaborators}</p>:work.client?<p>{work.category==='events'?'主辦':'委託'}：{work.client}</p>:null}
    </a>
  </article>;
}
