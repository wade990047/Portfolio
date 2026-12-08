import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {files,inventory} from './media.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
export function prepareAssets() {
  const media=inventory(root);
  const cache=path.resolve(root,'_public-build');
  const index=path.join(root,'src/generated/media.json');
  let previous={};try{previous=JSON.parse(fs.readFileSync(index,'utf8'));}catch{}
  if(fs.existsSync(cache))for(const name of files(cache)){
    const target=path.resolve(cache,name);
    if(!target.startsWith(cache+path.sep))throw new Error('Invalid public cache path');
    if(!Object.hasOwn(media,name))fs.unlinkSync(target);
  }
  // Copy only recognized public media. Never copy the git root as a public directory.
  for(const name of Object.keys(media)) {
    const target=path.join(root,'_public-build',name);
    fs.mkdirSync(path.dirname(target),{recursive:true});
    if(!fs.existsSync(target)||previous[name]?.sha256!==media[name].sha256||fs.statSync(target).size!==media[name].bytes) fs.copyFileSync(path.join(root,name),target);
  }
  fs.mkdirSync(path.join(root,'src/generated'),{recursive:true});
  fs.writeFileSync(path.join(root,'src/generated/media.json'),JSON.stringify(media,null,2)+'\n');
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) prepareAssets();
