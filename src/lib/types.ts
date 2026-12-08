export type Category='events'|'pv'|'original'|'short'|'tools'|'other';
export interface ImageData {src:string;caption?:string;alt?:string;photographer?:string;[key:string]:unknown}
export interface VideoData {src:string;poster?:string;label:string;date?:string;[key:string]:unknown}
export interface CreditRow {role:string;names:string[]}
export interface CreditGroup {title:string;rows:CreditRow[]}
export interface Section {title:string;description?:string;date?:string;collaborators?:string;videos:VideoData[];images:ImageData[];posters?:ImageData[];[key:string]:unknown}
export interface Work {
  id:string;legacyIds?:string[];title:string;category:Category;kind?:string;date:string;dateLabel?:string;
  client:string;collaborators?:string;location?:string;description:string;cover:string;credit?:string;
  homePreview?:{src:string;width:number;height:number};videos:VideoData[];images:ImageData[];posters?:ImageData[];
  sections?:Section[];creditRows?:CreditRow[];creditGroups?:CreditGroup[];
  milestones?:{date:string;title:string;description?:string}[];
  usage?:{steps:{title:string;text:string}[];notes:string[];readmeUrl:string};url?:string;
  [key:string]:unknown;
}
export interface Partner {id:string;name:string;category:'creators'|'illustrators';avatar:string;tags:string[];links:{platform:string;label:string;url:string}[];[key:string]:unknown}
export interface Portfolio {works:Work[];partners:Partner[];partnerTagOrder:string[];[key:string]:unknown}
export interface CardData {id:string;title:string;category:Category;kind:string;date:string;client:string;collaborators:string;cover:string;width:number;height:number;hasVideo:boolean}
