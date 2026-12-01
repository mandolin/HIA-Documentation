import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {createRequire} from "node:module";
import {spawnSync} from "node:child_process";

const matrix=JSON.parse(await fs.readFile("candidate-entrypoints.json","utf8"));
const lock=JSON.parse(await fs.readFile("package-lock.json","utf8"));
const installed=[];
const require=createRequire(import.meta.url);
for(const row of matrix.packages){
  const key="node_modules/"+row.name;
  const m=JSON.parse(await fs.readFile(path.join(key,"package.json"),"utf8"));
  assert.equal(m.version,matrix.version);
  assert.equal(lock.packages[key].version,matrix.version);
  assert.match(lock.packages[key].resolved,/^https:\/\/registry\.npmjs\.org\//);
  for(const c of row.entries){
    const url=import.meta.resolve(c.specifier);
    const actual=fileURLToPath(url);
    assert.equal(path.relative(path.resolve(key),actual).replaceAll("\\","/"),c.target);
    const result=c.target.endsWith(".json")?await import(c.specifier,{with:{type:"json"}}):await import(c.specifier);
    if(c.target.endsWith(".json")) assert.equal(typeof result.default,"object");
    if(c.canRequire) assert.ok(require(c.specifier));
  }
  installed.push({name:row.name,entries:row.entries.length,bins:Object.keys(row.bin).length});
}
for(const [where,pkg] of Object.entries(lock.packages)){
  if (!/(?:^|\/)node_modules\/@(?:hia-doc|mandolin)\//.test(where)) continue;
  assert.equal(pkg.version,matrix.version,where);
  assert.match(pkg.resolved,/^https:\/\/registry\.npmjs\.org\//,where);
}
const help=[];
for(const row of matrix.packages) for(const [name,rel] of Object.entries(row.bin)){
  const p=spawnSync(process.execPath,[path.join("node_modules",row.name,rel),"--help"],{encoding:"utf8",timeout:15000});
  assert.equal(p.status,0,[name,p.stdout,p.stderr,p.error].join(" "));
  assert.match(p.stdout,/usage|用法|help/i,name);
  help.push({name,package:row.name,succeeded:true});
}
console.log(JSON.stringify({node:process.version,installed,help,entries:installed.reduce((acc,row)=>acc+row.entries,0),packageCount:installed.length}));
