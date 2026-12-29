// Opens every card at 390 wide (844 tall), screenshots it and reports overflow/console errors. Needs the server on :8080.
// Run: node tools/tour.cjs [outDir]   SKIP=u0-basics,u1-fusion-intro to start later in the course. HEIGHT=664 for a phone browser with its bars showing.
const { chromium } = require('playwright'); const fs=require('fs');
(async () => {
  const seen = [];
  for (const f of (process.env.SKIP||'').split(',').filter(Boolean)) for (const c of JSON.parse(fs.readFileSync(__dirname+'/../lessons/'+f+'.json')).cards) seen.push(c.id);
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport:{width:390,height:+process.env.HEIGHT||844}, hasTouch:true, isMobile:true });
  const p = await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
  await p.goto('http://localhost:8080/');
  await p.evaluate(s => localStorage.setItem('fusefeed.v1', JSON.stringify({ introDone:true, greeted:'2026-12-17', checkedOn:'2026-12-17', seen:Object.fromEntries(s.map((id) => [id, true])), skill:{} })), seen);
  await p.reload(); await p.waitForSelector('.card'); await p.waitForTimeout(800);
  const out=process.argv[2]||'tour-shots'; fs.mkdirSync(out,{recursive:true});
  const bad=[]; let opened=0;
  for (let i=0;i<400;i++){
    const card=p.locator(`.card[data-qi="${i}"]`); if(!(await card.count())) break;
    await card.scrollIntoViewIfNeeded(); await p.waitForTimeout(350);
    const id=await card.getAttribute('data-id'); opened++;
    const r=await card.evaluate(el=>{const v=el.querySelector('.visual');const o=[];
      if(document.documentElement.scrollWidth>390)o.push('hscroll');
      if(v&&v.scrollHeight>v.clientHeight+2)o.push('vis-overflow '+v.scrollHeight+'/'+v.clientHeight);
      if(el.scrollHeight>el.clientHeight+2)o.push('card-overflow');
      if(v&&!v.innerText.trim()&&!v.querySelector('svg,.scene,.anim'))o.push('empty-visual');
      return o;});
    if(r.length) bad.push(id+': '+r.join(', '));
    await p.screenshot({path:`${out}/${String(i).padStart(3,'0')}_${id}.png`});
  }
  console.log(opened,'cards opened'); console.log('errors',errs); console.log('bad',bad.join('\n'));
  await b.close();
})();
