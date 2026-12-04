const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:900}});
const base='file://'+process.env.HOME+'/mnt/dhcw-service-factory/work/design-system/filter/wireframes/';
for (const f of ['test-results--closed-applied','test-results--open-applied']){await p.goto(base+f+'.html');
const r=await p.evaluate(()=>{const e=document.querySelector('.nhsw-filter__clear');if(!e)return 'none';const b=e.getBoundingClientRect();const s=getComputedStyle(e);return {x:b.x,y:b.y,w:b.width,h:b.height,disp:s.display,vis:s.visibility,color:s.color,hidden:e.closest('[hidden]')?true:false}});
console.log(f,JSON.stringify(r));await p.screenshot({path:process.env.HOME+'/mnt/dhcw-service-factory/work/design-system/filter/'+f+'-check.png'});}
await b.close();})();
