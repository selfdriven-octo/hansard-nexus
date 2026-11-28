/* hansard.nexus app 1.0.0
   Nav progress, directory filters, cartogram selection, shareable jurisdiction links, JSON export. */
(function(){
  var $=function(s,r){return (r||document).querySelector(s)}, $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
  var nav=$('#nav'); if(!nav) return; // pages without a directory, such as the home redirect

  var chapters=$$('.chapter'), pcs=$$('.pc'), label=$('.prog-label'), fin=$('#centre');

  // nav: the six cells fill as each domain is reached
  var ticking=false;
  function onScroll(){
    ticking=false;
    var vh=innerHeight, cur=-1;
    nav.classList.toggle('scrolled', scrollY>24);
    chapters.forEach(function(c,i){ if(!c.hidden && c.getBoundingClientRect().top < vh*.55) cur=i; });
    var end=fin.getBoundingClientRect().top < vh*.55;
    pcs.forEach(function(p,i){ p.classList.toggle('done', i<=cur); p.classList.toggle('now', i===cur && !end); });
    nav.classList.toggle('complete', end);
    label.textContent = end ? 'The Centre' : (cur>=0 ? pcs[cur].getAttribute('data-t') : '');
  }
  addEventListener('scroll', function(){ if(!ticking){ ticking=true; requestAnimationFrame(onScroll); } }, {passive:true});
  addEventListener('resize', onScroll);
  onScroll();

  // directory filters: jurisdiction, text, API
  var srcs=$$('.src'), grps=$$('.grp'), seams=$$('.seam[data-for]'), map=$('#map'), chips=$$('.fc'),
      q=$('#q'), api=$('#api-only'), count=$('#count'), none=$('#none'), pill=$('#pill'), pillT=$('#pill-t');
  var total=srcs.length, state={j:'all', q:'', api:false}, codes={};
  chips.forEach(function(c){ codes[c.getAttribute('data-j')]=1; });

  function syncHash(){
    if(!history.replaceState) return;
    var cur=codes[location.hash.slice(1)] ? location.hash : '', want=state.j!=='all' ? '#'+state.j : '';
    if(want!==cur) history.replaceState(null, '', want || location.pathname+location.search);
  }
  function apply(){
    var toks=state.q.toLowerCase().split(/\s+/).filter(Boolean), n=0;
    srcs.forEach(function(el){
      var t=el.getAttribute('data-t');
      var ok=(state.j==='all' || el.getAttribute('data-j')===state.j || el.getAttribute('data-st')===state.j)
        && (!state.api || el.hasAttribute('data-api'))
        && toks.every(function(k){ return t.indexOf(k)>-1; });
      el.hidden=!ok; if(ok) n++;
    });
    grps.forEach(function(g){ g.hidden=!$('.src:not([hidden])', g); });
    chapters.forEach(function(c){ c.hidden=!$('.src:not([hidden])', c); });
    seams.forEach(function(s){ s.hidden=document.getElementById(s.getAttribute('data-for')).hidden; });
    var name='';
    chips.forEach(function(c){
      var on=c.getAttribute('data-j')===state.j;
      c.classList.toggle('on', on); c.setAttribute('aria-pressed', on ? 'true' : 'false');
      if(on && state.j!=='all') name=c.getAttribute('data-n');
    });
    if(state.j!=='all' && state.j!=='cth' && state.j!=='local') map.setAttribute('data-sel', state.j); else map.removeAttribute('data-sel');
    var active=state.j!=='all' || toks.length>0 || state.api;
    count.textContent = active ? n+' of '+total+' sources' : total+' sources';
    none.hidden = n>0;
    var parts=[]; if(name) parts.push(name); if(toks.length) parts.push('“'+state.q.trim()+'”'); if(state.api) parts.push('API');
    pillT.textContent=parts.join(' · ')+' · '+n+' of '+total;
    pill.hidden=!active;
    syncHash();
    onScroll();
  }
  function reset(){ state={j:'all', q:'', api:false}; q.value=''; api.checked=false; apply(); }
  chips.forEach(function(c){ c.addEventListener('click', function(){ var j=c.getAttribute('data-j'); state.j=(state.j===j ? 'all' : j); apply(); }); });
  q.addEventListener('input', function(){ state.q=q.value; apply(); });
  api.addEventListener('change', function(){ state.api=api.checked; apply(); });
  $('#pill-x').addEventListener('click', reset);
  $('#none-x').addEventListener('click', reset);

  // cartogram: hover lights a jurisdiction, select filters the directory
  var calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
  $$('a[data-j]', map).forEach(function(a){
    var j=a.getAttribute('data-j');
    var on=function(){ map.setAttribute('data-hot', j); }, off=function(){ map.removeAttribute('data-hot'); };
    a.addEventListener('mouseenter', on); a.addEventListener('mouseleave', off);
    a.addEventListener('focus', on); a.addEventListener('blur', off);
    a.addEventListener('click', function(e){
      e.preventDefault(); off();
      state.j=(state.j===j ? 'all' : j); apply();
      $('#find').scrollIntoView({behavior: calm ? 'auto' : 'smooth', block:'start'});
    });
  });

  // shareable links: /australia/#qld opens with Queensland selected
  function fromHash(){
    var h=location.hash.slice(1);
    if(h && h!=='all' && codes[h] && state.j!==h){ state.j=h; apply(); $('#find').scrollIntoView({block:'start'}); }
  }
  addEventListener('hashchange', fromHash);
  fromHash();

  // take the directory away as JSON
  var copy=$('#copy'), st=$('#copy-st'), ta=$('#json-out'), json=null;
  if(copy){
    if(window.fetch) fetch(copy.getAttribute('data-src')).then(function(r){ return r.ok ? r.text() : null; }).then(function(t){ json=t; }).catch(function(){});
    copy.addEventListener('click', function(){
      if(!json){ st.textContent='The file has not loaded yet. Use the download link instead.'; return; }
      var fail=function(){ ta.value=json; ta.hidden=false; ta.focus(); ta.select(); st.textContent='Copying is blocked in this browser. The JSON is below: select it and copy.'; };
      try{ navigator.clipboard.writeText(json).then(function(){ st.textContent='Copied '+total+' sources as JSON.'; }, fail); }catch(e){ fail(); }
    });
  }
})();
