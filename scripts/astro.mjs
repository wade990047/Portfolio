import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const args=process.argv.slice(2);
const astroPackage=JSON.parse(fs.readFileSync(path.join(root,'node_modules/astro/package.json'),'utf8'));
const result=spawnSync(process.execPath,[path.join(root,'node_modules/astro',astroPackage.bin.astro),...args],{cwd:root,stdio:'inherit',env:{...process.env,ASTRO_TELEMETRY_DISABLED:'1'}});
if(result.error){console.error(result.error.message);process.exit(1);}
if(result.status!==0)process.exit(result.status||1);
if(args[0]==='build') {
  // Explicit compatibility files: existing shared links still resolve under /Portfolio/.
  for(const name of ['works','work','about','partners']) {
    fs.copyFileSync(path.join(root,'_site-build/pages',name,'index.html'),path.join(root,'_site-build/pages',name+'.html'));
  }
  fs.writeFileSync(path.join(root,'_site-build','.nojekyll'),'');
}
