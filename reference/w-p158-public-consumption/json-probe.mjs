
import assert from "node:assert/strict";
import {generateJsonDocumentation,jsonDocumentationProducer} from "@hia-doc/jsondoc";
import {runDocumentationProducer} from "@hia-doc/plugin-sdk";
import {readFile,writeFile} from "node:fs/promises";
import path from "node:path";

const workspaceRoot=process.cwd();
const fixture='{"count":9007199254740993,"values":[true,null]}';
const direct=generateJsonDocumentation(fixture,{path:"resource.json",locale:"en"});
assert.equal(direct.sourceText,fixture);
assert.equal(direct.document.schemaVersion,"1.0.0");
assert.equal(direct.sourceMap.contractVersion,"1.1.0");
assert(direct.document.symbols.some(s=>s.metadata?.json?.lexeme==="9007199254740993"));
await writeFile("resource.json",fixture,"utf8");
const request={workspaceRoot,outputDirectory:path.join(workspaceRoot,"json-candidate-output")};
const reject=await runDocumentationProducer(jsonDocumentationProducer,{...request,inputs:[{kind:"json-resource",path:"missing-resource.json",locale:"en"}]});
assert.equal(reject.status,"failed");
const produced=await runDocumentationProducer(jsonDocumentationProducer,{...request,inputs:[{kind:"json-resource",path:"resource.json",locale:"en"}]});
assert.equal(produced.status,"success");
assert.equal(produced.artifacts.length,3);
const snapshot=produced.artifacts.find(a=>a.path.endsWith(".source.json"));
assert(snapshot);
assert.equal(await readFile(path.join(request.outputDirectory,snapshot.path),"utf8"),fixture);
console.log(JSON.stringify({node:process.version,domain:"json",sourceMap:direct.sourceMap.contractVersion,snapshotExact:true,wideNumberExact:true,recovery:true,artifacts:produced.artifacts.length}));
