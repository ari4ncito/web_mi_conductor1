import { Link } from 'react-router-dom';
import { MdArrowOutward, MdCheckCircle, MdStar } from 'react-icons/md';
import Photo from './Photo';
import { IMG } from '../data/landingContent';
import { scrollToId } from '../utils/landingScroll';

export default function Hero() {
  return (
    <section id="inicio" className="mc-hero relative min-h-[100svh] flex items-center overflow-clip bg-primary-dark text-white">
      <div className="mc-hero__media absolute inset-0 overflow-hidden will-change-transform">
        <Photo
          id={IMG.hero}
          alt="Conductor profesional manejando un vehículo al atardecer"
          eager
          className="h-full w-full object-cover object-[60%_center]"
        />
      </div>
      <div className="absolute inset-0 bg-gradient-to-t from-primary-dark via-primary-dark/55 to-primary-dark/30" />
      <div className="absolute inset-0 bg-gradient-to-r from-primary-dark/90 via-primary-dark/45 to-transparent" />

      <div className="mc-hero__content relative z-10 max-w-7xl mx-auto w-full px-5 sm:px-8 md:px-10 pt-28 pb-20 sm:pb-24 grid lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-8">
          <p className="mc-hero__fade inline-flex items-center gap-2.5 rounded-full border border-white/20 bg-white/10 backdrop-blur-md px-3.5 py-1 text-[10px] sm:text-[11px] tracking-[0.25em] uppercase text-white/85">
            <span className="h-1.5 w-1.5 rounded-full bg-accent animate-pulse" />
            Servicio de conductor elegido
          </p>

          <h1 className="mc-hero__title mt-5 font-display font-normal text-[clamp(2.4rem,5.8vw,4.9rem)] leading-[1.02] tracking-[-0.02em]">
            Tú disfruta la noche.
            <br />
            Nosotros te llevamos <em className="text-accent">a casa</em>.
          </h1>

          <p className="mc-hero__fade mt-5 max-w-xl text-sm sm:text-base text-white/75 leading-relaxed">
            ¿Tomaste, estás cansado o tu carro quedó en otro lugar? Un conductor profesional maneja{' '}
            <span className="text-white">tu propio vehículo</span> hasta tu destino, con la ruta visible en todo momento.
          </p>

          <div className="mc-hero__fade mt-7 flex flex-col sm:flex-row gap-3 sm:gap-4">
            <Link
              to="/registro-app"
              data-magnetic
              className="group inline-flex items-center justify-center gap-3 bg-accent text-primary-dark font-semibold text-sm sm:text-base pl-6 pr-2 py-1.5 rounded-full no-underline shadow-[0_20px_50px_-15px_rgba(251,152,51,0.6)]"
            >
              Solicita tu conductor
              <span className="grid place-items-center w-9 h-9 rounded-full bg-primary-dark text-accent transition-transform duration-500 group-hover:rotate-45">
                <MdArrowOutward className="w-4 h-4" />
              </span>
            </Link>
            <a
              href="#como-funciona"
              onClick={(e) => {
                e.preventDefault();
                scrollToId('como-funciona');
              }}
              className="inline-flex items-center justify-center gap-2 border border-white/30 hover:border-white hover:bg-white/10 transition-colors text-white text-sm sm:text-base font-medium px-6 py-3 rounded-full no-underline backdrop-blur-sm"
            >
              Cómo funciona
            </a>
          </div>

          <ul className="mc-hero__fade mt-8 flex flex-wrap gap-x-6 gap-y-2 text-xs sm:text-sm text-white/70">
            {['Conductores verificados', 'Inspección fotográfica', 'Ruta en vivo'].map((item) => (
              <li key={item} className="inline-flex items-center gap-2">
                <MdCheckCircle className="w-4 h-4 text-accent" aria-hidden />
                {item}
              </li>
            ))}
          </ul>
        </div>

        {/* Tarjeta Servicio en Curso (sin ETA) */}
        <div className="hidden lg:flex lg:col-span-4 justify-end" data-speed="-0.12">
          <div className="mc-hero__card relative w-full max-w-[360px] rounded-[1.75rem] p-6 bg-white/10 backdrop-blur-xl border border-white/15 shadow-[0_35px_70px_-20px_rgba(0,0,0,0.75)] text-white">
            {/* Encabezado */}
            <div className="flex items-center justify-between gap-2 mb-5">
              <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/65">
                Servicio en curso
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                En ruta
              </span>
            </div>

            {/* Conductor */}
            <div className="flex items-center gap-3.5 mb-5">
              <div className="w-12 h-12 rounded-full border-2 border-accent bg-primary-dark flex items-center justify-center text-sm font-bold text-accent shrink-0">
                MC
              </div>
              <div className="min-w-0">
                <p className="text-base font-bold text-white leading-tight m-0">
                  Conductor asignado
                </p>
                <p className="mt-1 flex items-center gap-1 text-xs text-white/75 m-0">
                  <MdStar className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden />
                  <span>Verificado · Licencia al día</span>
                </p>
              </div>
            </div>

            {/* Ruta */}
            <div className="rounded-2xl bg-primary-dark/80 border border-white/10 p-4 mb-5">
              <div className="relative pl-6 space-y-4">
                <span
                  className="absolute left-[5px] top-2.5 bottom-2.5 border-l border-dashed border-white/30"
                  aria-hidden
                />

                <div className="relative">
                  <span
                    className="absolute -left-6 top-1 w-3 h-3 rounded-full border-2 border-white/80 bg-primary-dark"
                    aria-hidden
                  />
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-white/50 m-0">
                    Recogida
                  </p>
                  <p className="text-sm font-semibold text-white mt-0.5 m-0">
                    Bocagrande, Cartagena
                  </p>
                </div>

                <div className="relative">
                  <span
                    className="absolute -left-6 top-1 w-3 h-3 rounded-full bg-accent"
                    aria-hidden
                  />
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-white/50 m-0">
                    Destino
                  </p>
                  <p className="text-sm font-semibold text-white mt-0.5 m-0">
                    Tu casa · en tu carro
                  </p>
                </div>
              </div>
            </div>

            {/* Pie (sin ETA) */}
            <div className="flex items-center gap-2 text-xs sm:text-sm font-medium text-white/85">
              <MdCheckCircle className="w-4 h-4 text-accent shrink-0" aria-hidden />
              <span>Vehículo inspeccionado</span>
            </div>
          </div>
        </div>
      </div>

      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10 hidden sm:flex flex-col items-center gap-2 text-[10px] tracking-[0.3em] uppercase text-white/50">
        Desliza
        <span className="relative h-8 w-px bg-white/15 overflow-hidden">
          <span className="mc-scroll-cue absolute inset-0 bg-accent" />
        </span>
      </div>
    </section>
  );
}
