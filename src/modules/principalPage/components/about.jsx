import { MdCheck } from 'react-icons/md';
import Photo from './Photo';
import { IMG, STATS, WHEN_TO_USE } from '../data/landingContent';

export default function About() {
  return (
    <section id="sobre-mi-conductor" className="relative bg-white py-12 sm:py-16 overflow-clip">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 md:px-10 grid lg:grid-cols-12 gap-10 lg:gap-10 items-center">
        {/* Composición de imágenes */}
        <div className="lg:col-span-6 relative pb-10 sm:pb-12">
          <div data-reveal-img className="mc-parallax aspect-[4/3.7] sm:aspect-[5/4.4] w-[86%] rounded-[1.75rem] shadow-[0_30px_60px_-30px_rgba(1,37,56,0.5)]">
            <Photo
              id={IMG.party}
              alt="Amigos brindando juntos durante una celebración"
              sizes="(min-width: 1024px) 45vw, 90vw"
              className="mc-parallax__img"
            />
          </div>
          <div
            data-speed="-0.2"
            className="absolute right-0 bottom-0 w-[42%] aspect-square rounded-[1.25rem] overflow-hidden border-[5px] sm:border-[6px] border-white shadow-2xl"
          >
            <Photo id={IMG.whiskey} alt="Bebida servida en la barra de un bar" sizes="(min-width: 1024px) 22vw, 45vw" className="h-full w-full object-cover" />
          </div>
          <div
            data-speed="0.12"
            className="absolute left-4 sm:left-6 bottom-4 sm:bottom-6 rounded-2xl bg-primary-dark text-white px-4 py-3 shadow-xl max-w-[200px]"
          >
            <p className="font-display text-lg sm:text-xl leading-none text-accent">Si tomas,</p>
            <p className="font-display text-lg sm:text-xl leading-tight">no manejes.</p>
          </div>
        </div>

        {/* Texto */}
        <div className="lg:col-span-6 lg:pl-4">
          <p className="mc-eyebrow" data-reveal>¿Qué es Mi Conductor?</p>
          <h2 data-split className="mt-3 font-display font-normal text-primary-dark text-3xl sm:text-4xl lg:text-[2.8rem] leading-[1.08] tracking-[-0.02em]">
            Tu vehículo, en las mejores manos.
          </h2>
          <p data-reveal className="mt-4 text-sm sm:text-base text-slate-600 leading-relaxed">
            La empresa <strong className="text-primary-dark">GoDriver</strong> ofrece servicios de conducción segura y
            profesional a través de <strong className="text-primary-dark">Mi Conductor</strong>: un conductor capacitado
            traslada tu automóvil a tu destino cuando tú no puedes o no debes manejar.
          </p>

          <ul data-stagger className="mt-5 space-y-2.5">
            {WHEN_TO_USE.map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-slate-700">
                <span className="mt-0.5 grid place-items-center w-5 h-5 shrink-0 rounded-full bg-accent/15 text-accent">
                  <MdCheck className="w-3.5 h-3.5" aria-hidden />
                </span>
                <span className="text-sm leading-snug">{item}</span>
              </li>
            ))}
          </ul>

          <dl className="mt-7 grid grid-cols-3 gap-4 sm:gap-6 border-t border-slate-200 pt-5">
            {STATS.map((stat) => (
              <div key={stat.label}>
                <dt className="sr-only">{stat.label}</dt>
                <dd className="m-0">
                  <span className="font-display text-3xl sm:text-4xl text-primary-dark tabular-nums">
                    <span data-count={stat.value}>{stat.value}</span>
                    <span className="text-accent">{stat.suffix}</span>
                  </span>
                  <span className="mt-1.5 block text-[10px] sm:text-[11px] uppercase tracking-[0.12em] text-slate-500 leading-snug">
                    {stat.label}
                  </span>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
