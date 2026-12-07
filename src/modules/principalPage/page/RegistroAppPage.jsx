import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  MdArrowBack,
  MdArrowOutward,
  MdCameraAlt,
  MdCheck,
  MdCheckCircle,
  MdContentCopy,
  MdDirectionsCar,
  MdHistory,
  MdMap,
  MdPhoneIphone,
  MdQrCodeScanner,
  MdSupportAgent,
  MdVerifiedUser,
} from 'react-icons/md';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import logoIcon from '../../../assets/logo-mi-conductor-icon.png';
import qrApp from '../../../assets/qr-app.png';
import '../landing.css';

const ROLE_HIGHLIGHTS = {
  cliente: {
    eyebrow: 'Clientes',
    headline: 'Tu carro y tú, seguros a casa.',
    perks: [
      'Solicita conductor en segundos con tus vehículos guardados.',
      'Inspección fotográfica al recoger y entregar tu auto.',
      'Visualización de la ruta y datos verificados del conductor.',
    ],
  },
  conductor: {
    eyebrow: 'Conductores',
    headline: 'Gestiona tus servicios desde el celular.',
    perks: [
      'Activa tu disponibilidad con un toque.',
      'Recibe asignaciones y visualización de la ruta.',
      'Registra evidencias y consulta tu historial.',
    ],
  },
};

const BENEFITS = [
  {
    icon: MdVerifiedUser,
    tag: 'Confianza',
    title: 'Conductores verificados',
    description: 'Licencia vigente y antecedentes validados.',
  },
  {
    icon: MdCameraAlt,
    tag: 'Respaldo',
    title: 'Inspección fotográfica',
    description: 'Fotos de tu vehículo al inicio y al entregarlo.',
  },
  {
    icon: MdMap,
    tag: 'Trayecto',
    title: 'Visualización de la ruta',
    description: 'Consulta el recorrido entre origen y destino en el mapa.',
  },
  {
    icon: MdDirectionsCar,
    tag: 'Agilidad',
    title: 'Vehículos guardados',
    description: 'Regístralos una sola vez y pide servicio en 2 toques.',
  },
  {
    icon: MdHistory,
    tag: 'Control',
    title: 'Historial completo',
    description: 'Revisa viajes realizados, conductores y calificaciones.',
  },
  {
    icon: MdSupportAgent,
    tag: 'Soporte',
    title: 'Respaldo GoDriver',
    description: 'Reporte de novedades y acompañamiento continuo.',
  },
];

const STEPS = [
  {
    num: '01',
    title: 'Escanea el QR',
    text: 'Apunta con la cámara de tu celular.',
  },
  {
    num: '02',
    title: 'Crea tu cuenta',
    text: 'Registra tus datos y tu vehículo.',
  },
  {
    num: '03',
    title: 'Pide tu conductor',
    text: 'Elige origen, destino y listo.',
  },
];

/**
 * QR vectorial de demostración (placeholder).
 * Cuando tengas el código QR definitivo, reemplaza este componente por tu <img src={qrDefinitivo} alt="QR Mi Conductor" />.
 */
function DemoQrCode() {
  const size = 21;
  const isFinder = (r, c) =>
    (r < 7 && c < 7) || (r < 7 && c >= size - 7) || (r >= size - 7 && c < 7);

  const isCenterLogo = (r, c) => r >= 8 && r <= 12 && c >= 8 && c <= 12;

  const isQuiet = (r, c) =>
    (r === 7 && c <= 7) ||
    (c === 7 && r <= 7) ||
    (r === 7 && c >= size - 8) ||
    (c === size - 8 && r <= 7) ||
    (r === size - 8 && c <= 7) ||
    (c === 7 && r >= size - 8);

  const cells = [];
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      if (isFinder(r, c) || isQuiet(r, c) || isCenterLogo(r, c)) continue;
      const hash = (r * 31 + c * 17 + r * c * 7) % 11;
      if (hash === 0 || hash === 2 || hash === 4 || hash === 7 || hash === 9) {
        cells.push({ r, c });
      }
    }
  }

  const renderFinder = (x, y) => (
    <g key={`finder-${x}-${y}`}>
      <rect x={x} y={y} width="7" height="7" rx="1.2" fill="#012538" />
      <rect x={x + 1} y={y + 1} width="5" height="5" rx="0.7" fill="#FFFFFF" />
      <rect x={x + 2} y={y + 2} width="3" height="3" rx="0.5" fill="#012538" />
    </g>
  );

  return (
    <div className="relative w-44 h-44 sm:w-48 sm:h-48 mx-auto select-none">
      <svg
        viewBox="0 0 21 21"
        className="w-full h-full"
        role="img"
        aria-label="Código QR de demostración para descargar la app Mi Conductor"
      >
        <rect width="21" height="21" fill="#FFFFFF" />
        {renderFinder(0, 0)}
        {renderFinder(14, 0)}
        {renderFinder(0, 14)}
        {cells.map(({ r, c }) => (
          <rect
            key={`${r}-${c}`}
            x={c + 0.08}
            y={r + 0.08}
            width="0.84"
            height="0.84"
            rx="0.2"
            fill="#012538"
          />
        ))}
      </svg>

      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="w-11 h-11 rounded-full bg-white p-1 shadow-md border-2 border-accent/80 flex items-center justify-center overflow-hidden">
          <img
            src={logoIcon}
            alt="Mi Conductor"
            className="w-full h-full object-cover rounded-full"
          />
        </div>
      </div>
    </div>
  );
}

export default function RegistroAppPage() {
  const [activeRole, setActiveRole] = useState('cliente');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  const currentRole = ROLE_HIGHLIGHTS[activeRole];

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    }
  };

  return (
    <div className="min-h-screen bg-[#f6f4f0] font-sans text-slate-900 flex flex-col">
      <Navbar variant="solid" />

      <main className="flex-1">
        {/* HERO COMPACTO + TARJETA QR */}
        <section className="relative min-h-[calc(100svh-65px)] sm:min-h-[calc(100svh-73px)] flex items-center overflow-clip bg-primary-dark text-white">
          <div
            className="pointer-events-none absolute -top-32 -right-32 w-[24rem] h-[24rem] rounded-full bg-accent/20 blur-[110px]"
            aria-hidden
          />
          <div
            className="pointer-events-none absolute -bottom-36 -left-32 w-[22rem] h-[22rem] rounded-full bg-primary/45 blur-[110px]"
            aria-hidden
          />

          <div className="relative max-w-7xl w-full mx-auto px-5 sm:px-8 md:px-10 py-7 sm:py-9 lg:py-10">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-white/70 hover:text-accent transition-colors no-underline mb-4"
            >
              <MdArrowBack className="w-4 h-4" aria-hidden />
              Volver al inicio
            </Link>

            <div className="grid lg:grid-cols-12 gap-7 lg:gap-10 items-center">
              {/* Columna izquierda */}
              <div className="lg:col-span-7">
                <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 backdrop-blur-md px-3 py-1 text-[10px] tracking-[0.22em] uppercase text-white/90 m-0">
                  <span className="h-1.5 w-1.5 rounded-full bg-accent animate-pulse" />
                  Registro en la app móvil
                </p>

                <h1 className="mt-3.5 font-display font-normal text-[clamp(1.9rem,4.2vw,3.3rem)] leading-[1.06] tracking-[-0.02em] m-0">
                  Regístrate y lleva <em className="text-accent">Mi Conductor</em> en tu celular.
                </h1>

                <p className="mt-2.5 max-w-lg text-sm text-white/75 leading-relaxed m-0">
                  Escanea el QR para crear tu cuenta y solicitar un conductor elegido cuando lo necesites.
                </p>

                {/* Selector interactivo Cliente / Conductor */}
                <div className="mt-5">
                  <div className="inline-flex p-1 rounded-full bg-white/10 border border-white/15 backdrop-blur-md">
                    <button
                      type="button"
                      onClick={() => setActiveRole('cliente')}
                      className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer border-none ${
                        activeRole === 'cliente'
                          ? 'bg-accent text-primary-dark shadow-lg'
                          : 'bg-transparent text-white/75 hover:text-white'
                      }`}
                    >
                      Clientes
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveRole('conductor')}
                      className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer border-none ${
                        activeRole === 'conductor'
                          ? 'bg-accent text-primary-dark shadow-lg'
                          : 'bg-transparent text-white/75 hover:text-white'
                      }`}
                    >
                      Conductores
                    </button>
                  </div>

                  <div className="mt-3.5 rounded-2xl bg-white/[0.06] border border-white/15 hover:border-accent/40 backdrop-blur-md p-4 sm:p-5 transition-all duration-300">
                    <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-accent m-0">
                      {currentRole.eyebrow}
                    </p>
                    <h2 className="mt-1 font-display text-lg sm:text-xl font-normal text-white m-0">
                      {currentRole.headline}
                    </h2>
                    <ul className="mt-3 space-y-2 list-none p-0 m-0">
                      {currentRole.perks.map((perk) => (
                        <li
                          key={perk}
                          className="flex items-start gap-2 text-xs sm:text-sm text-white/90"
                        >
                          <MdCheckCircle
                            className="w-4 h-4 text-accent shrink-0 mt-0.5"
                            aria-hidden
                          />
                          <span>{perk}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="mt-4">
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-white/25 hover:border-accent hover:bg-white/10 text-white text-xs sm:text-sm font-medium no-underline transition-colors"
                  >
                    Ya tengo cuenta · Iniciar sesión
                    <MdArrowOutward className="w-4 h-4 text-accent" aria-hidden />
                  </Link>
                </div>
              </div>

              {/* Columna derecha: Tarjeta QR compacta */}
              <div className="lg:col-span-5">
                <div className="relative rounded-[1.75rem] bg-gradient-to-b from-white/[0.12] to-white/[0.04] border border-white/20 hover:border-accent/45 backdrop-blur-xl p-5 sm:p-6 shadow-[0_30px_70px_-20px_rgba(0,0,0,0.7)] transition-all duration-300">
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/85">
                      <MdQrCodeScanner className="w-4 h-4 text-accent shrink-0" aria-hidden />
                      Escanea para registrarte
                    </div>
                    <span className="shrink-0 whitespace-nowrap px-2.5 py-0.5 rounded-full bg-accent/20 border border-accent/40 text-[10px] font-bold uppercase tracking-wider text-accent">
                      App Móvil
                    </span>
                  </div>

                  <div className="relative rounded-2xl bg-white p-4 sm:p-5 shadow-xl">
                    <span className="absolute top-2.5 left-2.5 w-4 h-4 border-t-[3px] border-l-[3px] border-accent rounded-tl-md" aria-hidden />
                    <span className="absolute top-2.5 right-2.5 w-4 h-4 border-t-[3px] border-r-[3px] border-accent rounded-tr-md" aria-hidden />
                    <span className="absolute bottom-2.5 left-2.5 w-4 h-4 border-b-[3px] border-l-[3px] border-accent rounded-bl-md" aria-hidden />
                    <span className="absolute bottom-2.5 right-2.5 w-4 h-4 border-b-[3px] border-r-[3px] border-accent rounded-br-md" aria-hidden />

                    <img
                      src={qrApp}
                      alt="Código QR para descargar la app Mi Conductor"
                      className="w-44 h-44 sm:w-48 sm:h-48 mx-auto object-contain select-none"
                    />

                    <p className="mt-3 pt-2.5 border-t border-slate-100 text-center text-xs font-bold text-primary-dark m-0">
                      Apunta con la cámara de tu celular
                    </p>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2.5">
                    <div className="rounded-xl bg-primary-dark/70 border border-white/10 px-3 py-2 flex items-center gap-2">
                      <MdPhoneIphone className="w-4 h-4 text-accent shrink-0" aria-hidden />
                      <span className="text-xs font-bold text-white">Android · iOS</span>
                    </div>

                    <button
                      type="button"
                      onClick={handleCopyLink}
                      className="rounded-xl bg-accent hover:bg-[#f5a957] text-primary-dark px-3 py-2 flex items-center justify-center gap-1.5 text-xs font-bold transition-colors cursor-pointer border-none"
                    >
                      {copied ? (
                        <>
                          <MdCheck className="w-4 h-4 shrink-0" aria-hidden />
                          ¡Copiado!
                        </>
                      ) : (
                        <>
                          <MdContentCopy className="w-4 h-4 shrink-0" aria-hidden />
                          Copiar enlace
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* BENEFICIOS */}
        <section className="py-10 sm:py-12 bg-white">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 md:px-10">
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
              <div>
                <p className="mc-eyebrow m-0">¿Por qué registrarte?</p>
                <h2 className="mt-2 font-display font-normal text-primary-dark text-2xl sm:text-3xl leading-tight tracking-[-0.02em] m-0">
                  Beneficios de tu cuenta
                </h2>
              </div>
            </div>

            <div className="mt-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {BENEFITS.map((item) => {
                const Icon = item.icon;
                return (
                  <article
                    key={item.title}
                    className="group rounded-2xl bg-[#f8fafb] hover:bg-primary-dark border border-slate-200/80 hover:border-accent/50 p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_20px_45px_-20px_rgba(1,37,56,0.45)]"
                  >
                    <div className="flex items-center justify-between">
                      <span className="grid place-items-center w-10 h-10 rounded-xl bg-primary-dark group-hover:bg-accent text-accent group-hover:text-primary-dark transition-colors">
                        <Icon className="w-5 h-5" aria-hidden />
                      </span>
                      <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-primary group-hover:text-accent bg-primary/10 group-hover:bg-accent/15 px-2.5 py-0.5 rounded-full transition-colors">
                        {item.tag}
                      </span>
                    </div>
                    <h3 className="mt-4 font-display font-normal text-lg text-primary-dark group-hover:text-white transition-colors m-0">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-xs sm:text-sm text-slate-600 group-hover:text-white/75 leading-snug transition-colors m-0">
                      {item.description}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* 3 PASOS COMPACTOS */}
        <section className="py-8 sm:py-10 bg-[#f6f4f0]">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 md:px-10">
            <div className="rounded-[1.75rem] bg-primary-dark text-white p-6 sm:p-8 shadow-[0_24px_60px_-25px_rgba(1,37,56,0.55)]">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <p className="mc-eyebrow m-0">Empieza rápido</p>
                  <h2 className="mt-1.5 font-display font-normal text-xl sm:text-2xl leading-tight m-0">
                    Solo <em className="text-accent">3 pasos</em> para usar la app
                  </h2>
                </div>
                <a
                  href="#top"
                  onClick={(e) => {
                    e.preventDefault();
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="inline-flex items-center gap-2 self-start sm:self-auto bg-accent text-primary-dark font-semibold text-xs sm:text-sm px-4 py-2 rounded-full no-underline hover:bg-[#f5a957] transition-colors"
                >
                  <MdQrCodeScanner className="w-4 h-4" aria-hidden />
                  Subir al QR
                </a>
              </div>

              <div className="mt-5 grid sm:grid-cols-3 gap-3.5">
                {STEPS.map((step) => (
                  <div
                    key={step.num}
                    className="group rounded-xl bg-white/[0.06] hover:bg-white/[0.11] border border-white/10 hover:border-accent/40 p-4 transition-all duration-300 hover:-translate-y-0.5 flex items-start gap-3"
                  >
                    <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-accent text-primary-dark text-xs font-extrabold shrink-0">
                      {step.num}
                    </span>
                    <div>
                      <h3 className="font-display text-base font-normal text-white m-0">
                        {step.title}
                      </h3>
                      <p className="mt-1 text-xs text-white/70 m-0">
                        {step.text}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
