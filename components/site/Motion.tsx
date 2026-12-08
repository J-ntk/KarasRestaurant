'use client';
import { useEffect } from 'react';

/** Smooth scrolling (Lenis) and gentle reveal-on-scroll (GSAP). Off for people who prefer reduced motion. */
export function Motion() {
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('no-js');
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { root.classList.add('reduced'); return; }
    let cleanup = () => {};
    (async () => {
      const [{ default: Lenis }, { gsap }, { ScrollTrigger }] = await Promise.all([import('lenis'), import('gsap'), import('gsap/ScrollTrigger')]);
      gsap.registerPlugin(ScrollTrigger);
      const lenis = new Lenis({ lerp: 0.1, anchors: { offset: -80 } });
      lenis.on('scroll', ScrollTrigger.update);
      const tick = (t: number) => lenis.raf(t * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
      const ctx = gsap.context(() => {
        gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach((el) => {
          gsap.to(el, { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out', delay: Number(el.dataset.reveal || 0), scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
        });
        gsap.to('.arch img, .arch video', { yPercent: 8, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
      });
      cleanup = () => { ctx.revert(); gsap.ticker.remove(tick); lenis.destroy(); };
    })();
    return () => cleanup();
  }, []);
  return null;
}
