(()=>{
  const nav=document.querySelector('.unified-nav');
  if(!nav)return;
  const product=nav.dataset.product||'luckline';
  const links=nav.querySelector('.shared-links,.links,nav');
  let actions=nav.querySelector('.nav-actions,.workspace-actions,.route-actions');
  if(!actions){actions=document.createElement('div');actions.className='nav-actions';nav.appendChild(actions)}

  // 产品页使用稳定可见的主页入口，避免下拉菜单与页面中的产品展示重复。
  if(product!=='luckline'&&links&&!links.querySelector('.site-home-link')){
    const home=document.createElement('a');
    home.href='/';
    home.className='site-home-link';
    home.textContent='主页';
    home.setAttribute('aria-label','返回 Luckline 个人主页');
    links.insertBefore(home,links.firstChild);
  }

  if(!links)return;
  const toggle=document.createElement('button');
  toggle.type='button';
  toggle.className='nav-mobile-toggle';
  if(!links.id)links.id='site-navigation';
  toggle.setAttribute('aria-controls',links.id);
  function setOpen(open){
    nav.classList.toggle('nav-mobile-open',open);
    toggle.setAttribute('aria-expanded',String(open));
    toggle.setAttribute('aria-label',open?'关闭导航菜单':'打开导航菜单');
    const path=open?'M5 5l14 14M5 19 19 5':'M3 6h18M3 12h18M3 18h18';
    toggle.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>';
  }
  setOpen(false);
  actions.insertBefore(toggle,actions.firstChild);
  toggle.addEventListener('click',()=>{
    const open=!nav.classList.contains('nav-mobile-open');
    setOpen(open);
    if(open)links.querySelector('a,button')?.focus({preventScroll:true});
  });
  document.addEventListener('click',event=>{
    if(!event.composedPath().includes(toggle)&&nav.classList.contains('nav-mobile-open'))setOpen(false);
  });
  document.addEventListener('focusin',event=>{
    if(!nav.contains(event.target)&&nav.classList.contains('nav-mobile-open'))setOpen(false);
  });
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&nav.classList.contains('nav-mobile-open')){
      setOpen(false);
      toggle.focus({preventScroll:true});
    }
  });
  window.addEventListener('resize',()=>{
    if(!toggle.offsetWidth&&nav.classList.contains('nav-mobile-open'))setOpen(false);
  });
})();
