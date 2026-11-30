(() => {
  const panel = document.createElement('aside');
  panel.id = 'atlas-coach';
  panel.hidden = true;
  panel.innerHTML = '<small>Quick guide</small><p aria-live="polite"></p><button type="button">Skip</button>';
  document.body.append(panel);
  const style = document.createElement('style');
  style.textContent = '#atlas-coach:not([hidden]){position:fixed;z-index:2147483647;left:8px;top:8px;box-sizing:border-box;width:min(276px,85vw);padding:12px 16px;border:1px solid #cb8044;border-radius:15px;background:#ffead5;color:#502712;box-shadow:0 5px 24px #152e4433;font:15px/1.35 system-ui}#atlas-coach small{font-weight:700;color:#924214}#atlas-coach p{margin:5px 0 8px}#atlas-coach button{background:#ffcfaa;color:#622b10;border:0;border-radius:12px;padding:6px 14px;cursor:pointer}';
  document.head.append(style);
  const steps = [
    ['.choices a[data-atlas-tab="cem"]', 'Tap CEM to start the walkthrough.'],
    ['.hist-open', 'Tap Histogram to see which chapters appeared in each question slot.'],
    ['.hist-close', 'Explore the chart, then close Histogram to continue.'],
    ['.open-source', 'Tap Sources to see where the papers and syllabus are listed.'],
    ['#close-source', 'Close Sources to continue.'],
    ['.chap-tab:not([data-ch="0"]), #chapter', 'Tap a numbered chapter to see its topics.'],
    ['[data-level="most"]', 'Tap Most IMP to filter this chapter to its highest-priority topics.']
  ];
  let active=false, step=0, clean=()=>{}, timer;
  function finish() {
    active=false; clean(); clearTimeout(timer); panel.hidden=true;
  }
  function paint() {
    clean(); clean=()=>{};
    if (!active) return;
    if (step===steps.length) {
      panel.querySelector('p').textContent='Guide complete. You can now explore this subject.';
      panel.querySelector('button').textContent='Done';return;
    }
    const frame=document.getElementById(location.hash.slice(1));
    const doc=step ? frame?.contentDocument : document;
    const targets=Array.from(doc?.querySelectorAll(steps[step][0])||[]).filter(el=>el.getClientRects().length);
    if (!targets.length) {

      panel.querySelector('p').textContent='Opening the subject…';
      timer=setTimeout(paint,100);return;
    }
    const first=targets[0];
    first.scrollIntoView({block:'center',inline:'nearest'});
    panel.querySelector('p').textContent=steps[step][1];
    const view=doc.defaultView;
    function position() {
      const rect=first.getBoundingClientRect();
      const offset=step ? frame.getBoundingClientRect() : {left:0,top:0};
      const clamp=(value,limit)=>Math.max(8,Math.min(value,limit-8));
      const top=rect.top+offset.top;
      const left=rect.left+offset.left+(rect.width-panel.offsetWidth)/2;
      panel.style.left=clamp(left,innerWidth-panel.offsetWidth)+'px';
      panel.style.top=clamp(top>=panel.offsetHeight+16 ? top-panel.offsetHeight-10 : rect.bottom+offset.top+10,innerHeight-panel.offsetHeight)+'px';
    }
    position();
    const views=new Set([window,view]);
    for(const v of views){v.addEventListener('scroll',position,true);v.addEventListener('resize',position);}
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
      panel.animate([{opacity:0,transform:'translateY(4px)'},{opacity:1,transform:'translateY(0)'}],{duration:210});
      first.animate([{boxShadow:'0 0 0 0 #de772c77'},{boxShadow:'0 0 0 8px transparent'}],{duration:850,iterations:2});
    }
    const prev=targets.map(el=>[el.style.outline,el.style.outlineOffset]);
    const event=()=>{clean();clean=()=>{};step++;timer=setTimeout(paint,100);};
    targets.forEach(el=>{el.style.setProperty('outline','3px solid #d25b24','important');el.style.outlineOffset='2px';el.addEventListener(el.tagName==='SELECT'?'change':'click',event,true);});
    clean=()=>{for(const v of views){v.removeEventListener("scroll",position,true);v.removeEventListener("resize",position);}targets.forEach((el,i)=>{el.style.outline=prev[i][0];el.style.outlineOffset=prev[i][1];el.removeEventListener(el.tagName==='SELECT'?'change':'click',event,true);});};
  }
  const seenKey = 'atlas-cem-guide-seen';
  function hasSeenGuide() {
    try { return localStorage.getItem(seenKey) === '1'; }
    catch { return false; }
  }
  function start(){
    try { localStorage.setItem(seenKey, '1'); } catch {}
    clearTimeout(timer);active=true;step=0;panel.hidden=false;panel.querySelector('button').textContent='Skip';paint();}
  panel.querySelector('button').onclick=finish;
  document.getElementById('tour-launch').onclick=start;
  window.addEventListener('hashchange',()=>{if(active && location.hash!=='#cem')finish();});
  timer=setTimeout(()=>{if(!hasSeenGuide() && !document.getElementById('home').hidden)start();},1000);
})();
