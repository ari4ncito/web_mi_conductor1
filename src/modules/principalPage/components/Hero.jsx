import { Link } from 'react-router-dom';
import { MdArrowOutward, MdCheckCircle } from 'react-icons/md';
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
              to="/register"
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

        {/* Mockup teléfono */}
        <div className="hidden lg:flex lg:col-span-4 justify-end" data-speed="-0.12">
          <div className="mc-hero__card relative w-60 xl:w-64 h-[415px] xl:h-[445px] bg-primary-dark rounded-[2.5rem] p-3 border border-white/15 shadow-[0_35px_70px_-20px_rgba(0,0,0,0.75)]">
            <div className="w-full h-full bg-gradient-to-b from-primary to-primary-dark rounded-[2rem] overflow-hidden relative">
              {/* Notch */}
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-24 h-5 bg-primary-dark rounded-b-xl z-10" />
              {/* Mapa / puntos */}
              <div className="absolute inset-0 flex items-center justify-center pb-16">
                <svg viewBox="0 0 200 200" className="w-36 h-36 opacity-85">
                  <polygon
                    points="100,20 180,60 180,140 100,180 20,140 20,60"
                    fill="none"
                    stroke="#FB9833"
                    strokeWidth="1.2"
                  />
                  <circle cx="100" cy="60" r="5" fill="#FB9833" />
                  <circle cx="60" cy="110" r="4" fill="#ffffff" />
                  <circle cx="140" cy="120" r="4" fill="#ffffff" />
                </svg>
              </div>
              {/* Tarjeta inferior */}
              <div className="absolute bottom-4 left-4 right-4 bg-white rounded-xl p-3 shadow-lg">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-primary/10" />
                    <p className="text-xs font-semibold text-slate-800">
                      Ricardo Silva
                    </p>
                  </div>
                  <span className="text-slate-400 text-xs">•••</span>
                </div>
                <div className="bg-primary/5 rounded-lg px-3 py-2">
                  <p className="text-[9px] text-slate-400 tracking-wide">
                    DESTINO SUGERIDO
                  </p>
                  <p className="text-xs text-slate-700 font-medium">
                    Aeropuerto El Dorado
                  </p>
                </div>
              </div>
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
