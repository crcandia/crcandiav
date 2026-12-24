(() => {
 const bar=document.querySelector('.topbar'), menu=bar?.querySelector('nav'), button=bar?.querySelector('.menu-toggle');
 if(!bar || !menu || !button) return;
 // Progressive enhancement requires the matching, fingerprinted stylesheet.
 if(getComputedStyle(document.documentElement).getPropertyValue('--mobile-ui-version').trim()!=='20261224-2') return;
 const mq=matchMedia('(max-width:680px)');
 function close(focus=false){button.setAttribute('aria-expanded','false');menu.classList.remove('is-open');if(focus)button.focus();}
 button.hidden=false;
 bar.classList.add('menu-ready');
 button.addEventListener('click',()=>{const open=button.getAttribute('aria-expanded')==='true'; if(open)close();else{button.setAttribute('aria-expanded','true');menu.classList.add('is-open');menu.querySelector('a')?.focus();}});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&button.getAttribute('aria-expanded')==='true'){e.preventDefault();close(true);}});
 document.addEventListener('pointerdown',e=>{if(!bar.contains(e.target))close();});
 menu.addEventListener('click',e=>{if(e.target.closest('a'))close();});
 mq.addEventListener('change',()=>close());
})();
