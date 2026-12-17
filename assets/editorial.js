(() => {
 const reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
 const targets=[...document.querySelectorAll('.portal-section-heading,.portal-about-layout,.portal-tour-card,.portal-report-card,.portal-join-layout,.page-heading,.about-grid,.people-card,.report-text,.report-photo-gallery')];
 let observer=null;
 if(!reduce.matches&&'IntersectionObserver' in window){
  observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('is-revealed');observer.unobserve(entry.target);}}),{threshold:0.05,rootMargin:'0px 0px -24px 0px'});
  targets.forEach(target=>{if(target.getBoundingClientRect().top>window.innerHeight){target.classList.add('editorial-reveal');observer.observe(target);}});
 }
 const panels = Array.from(document.querySelectorAll('.editorial-panel'), panel =>
   Array.from(panel.querySelectorAll('.editorial-slide')));
 const toggle = document.querySelector('.motion-toggle');
 const pager = document.querySelector('.hero-pager');
 const buttons = Array.from(pager?.querySelectorAll('button') ?? []);
 if (!toggle || !panels.length) return;

 const tokens = getComputedStyle(document.documentElement);
 const cadence = parseFloat(tokens.getPropertyValue('--hero-cycle'));
 const fade = parseFloat(tokens.getPropertyValue('--hero-fade'));
 const scale = Number(tokens.getPropertyValue('--hero-end-scale'));
 const events = new AbortController();
 const options = {signal: events.signal};
 const zooms = new Map();
 let timer, generation = 0, index = 0, paused = false;
 const enabled = () => !paused && !document.hidden;

 const displayTime = image => Number(image.dataset.displayMs) || cadence;

 function zoom(image) {
   if (reduce.matches || typeof image.animate !== "function") return;
   zooms.get(image)?.cancel();
   zooms.set(image, image.animate(
     [{transform:'scale(1)'}, {transform:`scale(${scale})`}],
     {duration:displayTime(image) + fade, easing:'linear', fill:'forwards'}
   ));
 }
 function loadSlide(nextIndex) {
   const upcoming = panels.map(slides => slides[nextIndex % slides.length]);
   return Promise.all(upcoming.map(async image => {
     if (typeof image.decode === 'function') {
       try { await image.decode(); return true; }
       catch { return Boolean(image.complete && image.naturalWidth); }
     }
     if (image.complete) return Boolean(image.naturalWidth);
     return new Promise(resolve => {
       image.addEventListener('load', () => resolve(true), {once:true, signal:events.signal});
       image.addEventListener('error', () => resolve(false), {once:true, signal:events.signal});
     });
   })).then(results => results.every(Boolean) ? upcoming : null);
 }
 async function select(nextIndex, pending) {
   window.clearTimeout(timer);
   const ticket = ++generation;
   if (nextIndex !== index) {
     const upcoming = await (pending ?? loadSlide(nextIndex));
     if (ticket !== generation) return;
     if (upcoming) {
       panels.forEach((slides, column) => {
         slides[index % slides.length].classList.remove('is-active');
         const next = upcoming[column];
         zoom(next);
         if (!enabled()) zooms.get(next)?.pause();
         next.classList.add('is-active');
       });
       buttons[index]?.removeAttribute('aria-current');
       index = nextIndex;
       buttons[index]?.setAttribute('aria-current', 'true');
     }
   }
   schedule();
 }
 function schedule() {
   window.clearTimeout(timer);
   if (!enabled()) return;
   const slides = panels[0];
   const nextIndex = (index + 1) % slides.length;
   const pending = loadSlide(nextIndex);
   timer = window.setTimeout(() => select(nextIndex, pending), displayTime(slides[index]));
 }
 function sync() {
   generation++;
   toggle.hidden = false;
   if (reduce.matches) {
     zooms.forEach(animation => animation.cancel());
     zooms.clear();
   } else if (enabled() && !zooms.size) {
     panels.forEach(slides => zoom(slides[index % slides.length]));
   }
   zooms.forEach(animation => {
     if (!enabled()) animation.pause();
     else if (animation.playState === 'paused') animation.play();
   });
   schedule();
 }
 if (pager) {
   pager.hidden = false;
   buttons.forEach((button, nextIndex) => {
     button.addEventListener('click', () => { void select(nextIndex); }, options);
   });
 }
 toggle.addEventListener('click', () => {
   paused = !paused;
   toggle.setAttribute('aria-pressed', String(paused));
   toggle.textContent = paused ? '写真の切替を再開する' : '写真の切替を止める';
   sync();
 }, options);
 document.addEventListener('visibilitychange', sync, options);
 reduce.addEventListener('change', () => {
   if (reduce.matches) {
     observer?.disconnect();
     targets.forEach(target => target.classList.add('is-revealed'));
   }
   sync();
 }, options);
 window.addEventListener('pagehide', event => {
   generation++;
   window.clearTimeout(timer);
   if (event.persisted) return;
   events.abort();
   observer?.disconnect();
   zooms.forEach(animation => animation.cancel());
 }, options);
 window.addEventListener('pageshow', event => { if (event.persisted) { sync(); } }, options);
 sync();
})();
