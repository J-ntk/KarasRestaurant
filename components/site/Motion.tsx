'use client';
import { useEffect } from 'react';

/**
 * Smooth scrolling (Lenis) and scroll animations (GSAP + ScrollTrigger + SplitText).
 * Looping CSS animations only run while their section is on screen ([data-anim] gets .run).
 * Everything is off for people who ask their device for reduced motion.
 */
export function Motion() {
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('no-js');

    // Run looping animations only while visible: saves battery and keeps scrolling smooth.
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) e.target.classList.toggle('run', e.isIntersecting);
    }, { rootMargin: '80px' });
    const watch = () => document.querySelectorAll('[data-anim]').forEach((el) => io.observe(el));
    watch();

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      root.classList.add('reduced');
      return () => io.disconnect();
    }
    let cleanup = () => {};
    let alive = true;
    (async () => {
      const [{ default: Lenis }, { gsap }, { ScrollTrigger }, { SplitText }] = await Promise.all([
        import('lenis'), import('gsap'), import('gsap/ScrollTrigger'), import('gsap/SplitText'),
      ]);
      if (!alive) return;
      gsap.registerPlugin(ScrollTrigger, SplitText);
      const lenis = new Lenis({ lerp: 0.11, anchors: { offset: -80 }, syncTouch: false });
      (window as unknown as { __lenis?: unknown }).__lenis = lenis;
      lenis.on('scroll', ScrollTrigger.update);
      const tick = (t: number) => lenis.raf(t * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);

      const mm = gsap.matchMedia();
      const ctx = gsap.context(() => {
        // Hero title: letters rise in, once, on load.
        const h1 = document.querySelector<HTMLElement>('.hero h1');
        if (h1) {
          SplitText.create(h1, {
            type: 'words,chars', mask: 'words', autoSplit: true, aria: 'auto',
            onSplit: (self) => gsap.from(self.chars, { yPercent: 110, duration: 0.9, ease: 'expo.out', stagger: 0.025, delay: 0.15 }),
          });
          gsap.set(h1, { opacity: 1, y: 0 });
        }
        // Section titles: words rise in when they scroll into view.
        gsap.utils.toArray<HTMLElement>('[data-split]').forEach((el) => {
          SplitText.create(el, {
            type: 'words', mask: 'words', autoSplit: true, aria: 'auto',
            onSplit: (self) => gsap.from(self.words, { yPercent: 105, duration: 0.85, ease: 'power4.out', stagger: 0.06, scrollTrigger: { trigger: el, start: 'top 88%', once: true } }),
          });
          gsap.set(el, { opacity: 1 });
        });
        // Simple fade-and-rise for everything else marked data-reveal.
        gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach((el) => {
          gsap.to(el, { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out', delay: Number(el.dataset.reveal || 0), scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
        });
        // Menu cards and gallery tiles come in as a wave.
        for (const sel of ['.mcard', '.gal > button']) {
          gsap.set(sel, { opacity: 0, y: 26, scale: 0.97 });
          ScrollTrigger.batch(sel, {
            start: 'top 92%', once: true,
            onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, scale: 1, duration: 0.7, ease: 'power3.out', stagger: 0.05, overwrite: true }),
          });
        }
        // Parallax on big screens only (phones stay light).
        mm.add('(min-width: 900px)', () => {
          gsap.fromTo('.arch img, .arch video', { yPercent: -4 }, { yPercent: 8, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
          if (document.querySelector('.story-img')) gsap.fromTo('.story-img img', { yPercent: -6, scale: 1.12 }, { yPercent: 6, scale: 1.12, ease: 'none', scrollTrigger: { trigger: '.story-img', start: 'top bottom', end: 'bottom top', scrub: true } });
          gsap.to('.hero .bloom', { y: -40, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
        });
      });

      // New content (menu section opened, more photos) gets the same treatment.
      let timer = 0;
      const mo = new MutationObserver(() => {
        window.clearTimeout(timer);
        timer = window.setTimeout(refresh, 150);
      });
      const refresh = () => {
        watch();
        const fresh = document.querySelectorAll<HTMLElement>('.gal > button:not([style*="opacity"]), .mcard:not([style*="opacity"])');
        if (fresh.length) gsap.fromTo(fresh, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out', stagger: 0.04 });
        ScrollTrigger.refresh();
      };
      mo.observe(document.querySelector('main') || document.body, { childList: true, subtree: true });

      cleanup = () => { window.clearTimeout(timer); mo.disconnect(); ctx.revert(); mm.revert(); gsap.ticker.remove(tick); lenis.destroy(); delete (window as unknown as { __lenis?: unknown }).__lenis; };
    })();
    return () => { alive = false; io.disconnect(); cleanup(); };
  }, []);
  return null;
}
