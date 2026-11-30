import {readdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';

const root=fileURLToPath(new URL('../',import.meta.url));
function scripts(directory){
 return readdirSync(directory,{withFileTypes:true}).flatMap(entry=>{
  if(['vendor','node_modules'].includes(entry.name))return [];
  const path=join(directory,entry.name);
  return entry.isDirectory()?scripts(path):/\.(mjs|js)$/.test(entry.name)?[path]:[];
 });
}
const files=['server.mjs',...['dist','tests','tools'].flatMap(name=>scripts(resolve(root,name)))];
for(const file of files){
 const result=spawnSync(process.execPath,['--check',resolve(root,file)],{stdio:'inherit'});
 if(result.error||result.status!==0){if(result.error)console.error(result.error.message);process.exit(result.status||1);}
}
console.log(`Syntax checked ${files.length} scripts.`);
