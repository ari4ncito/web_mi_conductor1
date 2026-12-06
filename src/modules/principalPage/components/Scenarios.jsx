import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { MdArrowOutward, MdChevronLeft, MdChevronRight } from 'react-icons/md';
import Photo from './Photo';
import { SCENARIOS, SERVICE_INCLUDES } from '../data/landingContent';

export default function Scenarios() {
  const viewportRef = useRef(null);
  const trackRef = useRef(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(true);

  const updateScrollState = useCallback(() => {
    const el = viewportRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    setCanPrev(el.scrollLeft > 8);
    setCanNext(el.scrollLeft < maxScroll - 8);
  }, []);

  useEffect(() => {
    updateScrollState();
    window.addEventListener('resize', updateScrollState);
    return () => window.removeEventListener('resize', updateScrollState);
  }, [updateScrollState]);

  const scrollByCard = (direction) => {
    const viewport = viewportRef.current;
    const track = trackRef.current;
    if (!viewport || !track) return;

    const firstCard = track.querySelector('article');
    const styles = window.getComputedStyle(track);
    const gap = parseFloat(styles.columnGap || styles.gap || '24') || 24;
    const step = firstCard ? firstCard.offsetWidth + gap : viewport.clientWidth * 0.75;

    viewport.scrollBy({
      left: direction * step,
      behavior: 'smooth',
    });
  };

  return (
    <section id="servicios" className="mc-h-section relative bg-primary-dark text-white overflow-clip py-12 sm:py-16">
      <div className="max-w-7xl mx-auto w-full px-5 sm:px-8 md:px-10 mb-6 lg:mb-8 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <p className="mc-eyebrow">Nuestro servicio</p>
          <h2 data-split className="mt-3 font-display font-normal text-3xl sm:text-4xl lg:text-5xl leading-[1.08] tracking-[-0.02em]">
            ¿Cuándo necesitas un conductor?
          </h2>
        </div>
        <p className="max-w-sm text-sm text-white/65 leading-relaxed">
          Conductor elegido para cualquier momento en que no puedas o no debas manejar. Usa las flechas o desliza para ver algunos casos.
        </p>
      </div>

      <div className="relative">
        {/* Flecha izquierda */}
        <button
          type="button"
          onClick={() => scrollByCard(-1)}
          disabled={!canPrev}
          aria-label="Ver tarjeta anterior"
          className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 z-20 w-11 h-11 sm:w-12 sm:h-12 rounded-full grid place-items-center bg-primary-dark/85 text-white border border-white/25 backdrop-blur-md shadow-[0_12px_30px_-8px_rgba(0,0,0,0.75)] transition-all duration-200 hover:bg-accent hover:text-primary-dark hover:border-accent hover:scale-105 active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-primary-dark/85 disabled:hover:text-white disabled:hover:border-white/25 disabled:hover:scale-100 cursor-pointer"
        >
          <MdChevronLeft className="w-7 h-7" aria-hidden />
        </button>

        {/* Flecha derecha */}
        <button
          type="button"
          onClick={() => scrollByCard(1)}
          disabled={!canNext}
          aria-label="Ver siguiente tarjeta"
          className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 z-20 w-11 h-11 sm:w-12 sm:h-12 rounded-full grid place-items-center bg-primary-dark/85 text-white border border-white/25 backdrop-blur-md shadow-[0_12px_30px_-8px_rgba(0,0,0,0.75)] transition-all duration-200 hover:bg-accent hover:text-primary-dark hover:border-accent hover:scale-105 active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-primary-dark/85 disabled:hover:text-white disabled:hover:border-white/25 disabled:hover:scale-100 cursor-pointer"
        >
          <MdChevronRight className="w-7 h-7" aria-hidden />
        </button>

        <div
          ref={viewportRef}
          onScroll={updateScrollState}
          className="mc-h-viewport overflow-x-auto scroll-smooth snap-x snap-mandatory"
        >
          <div
            ref={trackRef}
            className="mc-h-track flex gap-4 lg:gap-6 w-max px-5 sm:px-8 md:px-10 lg:pl-[max(2.5rem,calc((100vw-80rem)/2+2.5rem))] lg:pr-[max(2.5rem,calc((100vw-80rem)/2+2.5rem))]"
          >
            {SCENARIOS.map((item, i) => (
              <article
                key={item.title}
                className="group snap-start relative w-[74vw] sm:w-[46vw] lg:w-[27vw] aspect-[4/4.3] sm:aspect-[4/4.4] lg:aspect-auto lg:h-[46vh] lg:min-h-[320px] lg:max-h-[400px] rounded-[1.5rem] overflow-hidden bg-primary"
              >
                <Photo
                  id={item.img}
                  alt={item.alt}
                  sizes="(min-width: 1024px) 28vw, 74vw"
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1.4s] ease-out group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-primary-dark via-primary-dark/30 to-transparent" />
                <span className="absolute top-5 left-5 font-display text-xs tracking-widest text-white/80">
                  0{i + 1} <span className="text-white/40">/ 0{SCENARIOS.length}</span>
                </span>
                <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
                  <h3 className="font-display font-normal text-2xl sm:text-3xl leading-tight">{item.title}</h3>
                  <p className="mt-2 text-xs sm:text-sm text-white/75 leading-relaxed max-w-md">{item.text}</p>
                </div>
              </article>
            ))}

            <article className="snap-start relative w-[74vw] sm:w-[46vw] lg:w-[25vw] aspect-[4/4.3] sm:aspect-[4/4.4] lg:aspect-auto lg:h-[46vh] lg:min-h-[320px] lg:max-h-[400px] rounded-[1.5rem] bg-accent text-primary-dark p-5 sm:p-6 flex flex-col justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.25em]">El servicio incluye</p>
                <ul className="mt-4 space-y-2">
                  {SERVICE_INCLUDES.map((item) => (
                    <li key={item} className="flex items-center gap-2.5 border-b border-primary-dark/15 pb-2 font-display text-base sm:text-lg">
                      <span className="w-1.5 h-1.5 rounded-full bg-primary-dark" aria-hidden />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
              <Link
<<<<<<< HEAD
                to="/register"
=======
                to="/registro-app"
>>>>>>> 6804b7fef0a3bdd38466213523253ab9ae3a462e
                className="mt-4 inline-flex items-center justify-between gap-3 rounded-full bg-primary-dark text-white pl-5 pr-1.5 py-1.5 text-sm font-semibold no-underline hover:bg-primary transition-colors"
              >
                Pedir un conductor
                <span className="grid place-items-center w-9 h-9 rounded-full bg-accent text-primary-dark">
                  <MdArrowOutward className="w-4 h-4" aria-hidden />
                </span>
              </Link>
            </article>
          </div>
        </div>
      </div>
    </section>
  );
}
