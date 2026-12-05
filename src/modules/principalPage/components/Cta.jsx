import { Link } from 'react-router-dom';
import { MdArrowOutward } from 'react-icons/md';
import Photo from './Photo';
import { IMG } from '../data/landingContent';

export default function Cta() {
  return (
    <section className="bg-[#f6f4f0] px-3 sm:px-5 pb-3 sm:pb-5">
      <div className="mc-parallax rounded-[1.75rem] sm:rounded-[2rem] min-h-[42svh] sm:min-h-[46svh] flex items-center justify-center text-center text-white">
        <Photo id={IMG.city} alt="" className="mc-parallax__img" />
        <div className="absolute inset-0 bg-primary-dark/75" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,rgba(1,37,56,0.85)_75%)]" />

        <div className="relative z-10 max-w-4xl px-6 py-12 sm:py-14">
          <p className="mc-eyebrow justify-center" data-reveal>Empieza hoy</p>
          <h2 data-split className="mt-4 font-display font-normal text-[clamp(2rem,5vw,3.8rem)] leading-[1.05] tracking-[-0.02em]">
            La próxima vez, <em className="text-accent">no manejes tú</em>.
          </h2>
          <p data-reveal className="mt-4 mx-auto max-w-xl text-white/75 text-sm sm:text-base leading-relaxed">
            Crea tu cuenta, registra tu vehículo y ten un conductor profesional a un toque de distancia.
          </p>
          <div data-reveal className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              to="/registro-app"
              data-magnetic
              className="group inline-flex items-center gap-3 bg-accent text-primary-dark font-semibold text-sm sm:text-base pl-6 pr-2 py-1.5 rounded-full no-underline shadow-[0_20px_50px_-15px_rgba(251,152,51,0.7)]"
            >
              Registrarme ahora
              <span className="grid place-items-center w-9 h-9 rounded-full bg-primary-dark text-accent transition-transform duration-500 group-hover:rotate-45">
                <MdArrowOutward className="w-4 h-4" aria-hidden />
              </span>
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center px-6 py-3 rounded-full border border-white/30 hover:bg-white hover:text-primary-dark transition-colors text-white text-sm sm:text-base font-medium no-underline"
            >
              Ya tengo cuenta
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
