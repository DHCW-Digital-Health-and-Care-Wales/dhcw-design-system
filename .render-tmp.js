const nj=require("nunjucks"),yaml=require("js-yaml"),fs=require("fs");
const env=nj.configure("packages/web/src/components",{autoescape:true});
const src=fs.readFileSync("packages/web/src/components/all-components.njk","utf8");
const map={};for (const m of src.matchAll(/from "([^"]+)\/macro.njk" import ([\w, ]+)/g)) map[m[1]]=m[2].split(",")[0].trim();
const mode=process.argv[2]; const comps=process.argv.slice(3);
for (const c of comps){
  const dir=`packages/web/src/components/${c}`;
  const macro=fs.readFileSync(`${dir}/macro.njk`,"utf8");
  if (mode==="doc") { const d=macro.match(/\{#([\s\S]*?)#\}/); console.log(`=== ${c} (${map[c]})\n`+(d?d[1].trim():"(no doc)")); continue; }
  const y=yaml.load(fs.readFileSync(`${dir}/${c}.yaml`,"utf8"));
  for (const ex of y.examples) console.log(`##### ${c}/${ex.name}\n# ${JSON.stringify(ex.data)}\n`+env.renderString(`{% from "${c}/macro.njk" import ${map[c]} %}{{ ${map[c]}(p) }}`,{p:ex.data}).replace(/\n\s*\n/g,"\n"));
}
