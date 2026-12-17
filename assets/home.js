(() => {
 const root = document.documentElement;
 const mobile = matchMedia('(max-width: 767px)');
 const pointer = matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)');
 const reduced = matchMedia('(prefers-reduced-motion: reduce)');
 const button = document.querySelector('.menu-toggle');
 const nav = document.querySelector('.shell-nav');
 const background = document.querySelectorAll('main,.site-footer,.site-header .wordmark,.skip');
 const dot = document.querySelector('.pointer-dot');
 const listeners = new AbortController();
 const listen = (target, type, fn) => target.addEventListener(type, fn, {signal:listeners.signal});
 const jobs = new Set();
 let frame = 0;
 function schedule(job) {
   jobs.add(job);
   if (!frame) frame = requestAnimationFrame(time => {
     frame = 0;
     const batch = [...jobs];
     jobs.clear();
     batch.forEach(fn => fn(time));
   });
 }
 window.scheduleHomeFrame = schedule;

 function menu(open, restoreFocus = false) {
   root.classList.toggle('menu-open', open);
   nav.classList.toggle('open', open);
   nav.inert = mobile.matches && !open;
   background.forEach(el => { el.inert = open; });
   button.setAttribute('aria-expanded', String(open));
   button.setAttribute('aria-label', open ? 'メニューを閉じる' : 'メニューを開く');
   if (open) nav.querySelector('a').focus({preventScroll:true});
   if (restoreFocus) button.focus({preventScroll:true});
 }
 listen(button,'click',() => menu(!nav.classList.contains('open'), nav.classList.contains('open')));
 listen(nav,'click',event => { if (event.target.closest('a')) menu(false); });
 listen(document,'keydown',event => {
   if (event.key === 'Escape' && nav.classList.contains('open')) menu(false,true);
 });
 listen(mobile,'change',() => menu(false));
 menu(false);
 let observer;
 const targets = document.querySelectorAll('[data-reveal],.subpage .page-heading,.subpage main>section,.subpage .archive-card,.subpage .people-card');
 function reveal() {
   observer?.disconnect();
   if (reduced.matches || !('IntersectionObserver' in window)) {
     targets.forEach(el => el.classList.add('shown'));
     return;
   }
   observer = new IntersectionObserver(entries => {
     entries.forEach(entry => {
       if (entry.intersectionRatio >= .02) {
         entry.target.classList.add('shown');
         observer.unobserve(entry.target);
       }
     });
   },{threshold:.02});
   targets.forEach(el => { if (!el.classList.contains('shown')) observer.observe(el); });
 }
 targets.forEach(el => el.setAttribute("data-reveal", ""));
 reveal();
 listen(reduced,'change',reveal);
 const stats = document.querySelector('.stats');
 if (stats && !reduced.matches && 'IntersectionObserver' in window) {
   const counts = Array.from(stats.querySelectorAll('[data-stat-count]'), element => ({
     element, total: Number(element.textContent)
   }));
   const finish = () => counts.forEach(({element, total}) => { element.textContent = total; });
   const statsObserver = new IntersectionObserver(([entry]) => {
     if (!entry.isIntersecting) return;
     statsObserver.disconnect();
     if (reduced.matches) return;
     stats.classList.add('stats-counting');
     let started;
     function count(time) {
       if (reduced.matches) { finish(); return; }
       started ??= time;
       const progress = Math.min((time - started) / 1050, 1);
       const eased = 1 - (1 - progress) ** 3;
       counts.forEach(({element, total}) => { element.textContent = Math.floor(total * eased); });
       if (progress < 1) schedule(count);
     }
     schedule(count);
   }, {threshold: .35});
   statsObserver.observe(stats);
   listen(window,'pagehide',finish);
 }

 let x, y, targetX, targetY, previous;
 function clearPointer() {
   root.classList.remove('pointer-on');
   dot.classList.remove('pressed','over');
   x = y = previous = undefined;
 }
 function move(time) {
   if (!root.classList.contains('pointer-on')) return;
   const dt = previous === undefined ? 1000/60 : time - previous;
   const fraction = 1 - Math.pow(.85, dt / (1000/60));
   x += (targetX - x) * fraction;
   y += (targetY - y) * fraction;
   dot.style.transform = `translate3d(${x}px,${y}px,0)`;
   if (Math.abs(targetX-x) + Math.abs(targetY-y) > .05) {
     previous = time;
     schedule(move);
   } else previous = undefined;
 }
 listen(document,'pointermove',event => {
   if (!pointer.matches || event.pointerType === 'touch') { clearPointer(); return; }
   targetX = event.clientX; targetY = event.clientY;
   if (x === undefined) { x = targetX; y = targetY; }
   dot.classList.toggle('over', Boolean(event.target.closest('a,button,input,textarea,select,label,summary')));
   root.classList.add('pointer-on');
   schedule(move);
 });
 listen(document,'pointerdown',() => dot.classList.add('pressed'));
 listen(window,'pointerup',() => dot.classList.remove('pressed'));
 listen(document,'pointercancel',clearPointer);
 listen(root,'pointerleave',clearPointer);
 listen(window,'blur',clearPointer);
 listen(pointer,'change',clearPointer);
 listen(window,'pagehide',event => {
   clearPointer(); menu(false); cancelAnimationFrame(frame); frame=0; jobs.clear();
   if (!event.persisted) { listeners.abort(); observer?.disconnect(); }
 });
 root.classList.add('js');
})();
