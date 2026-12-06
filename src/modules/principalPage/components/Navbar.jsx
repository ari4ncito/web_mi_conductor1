import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../../contexts/AuthContext';
import { NAV_LINKS } from '../data/landingContent';
import { scrollToId } from '../utils/landingScroll';
import logoIcon from '../../../assets/logo-mi-conductor-icon.png';

function DashboardIcon({ size = 15 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="3" y="3" width="7" height="7" />
      <rect x="14" y="3" width="7" height="7" />
      <rect x="14" y="14" width="7" height="7" />
      <rect x="3" y="14" width="7" height="7" />
    </svg>
  );
}

/**
 * variant="landing": fija arriba siempre visible, transparente sobre el hero y semitransparente con blur al hacer scroll.
 * variant="solid": barra sólida y sticky (páginas legales).
 */
export default function Navbar({ variant = 'solid' }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  const isLanding = variant === 'landing';

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(() => (typeof window !== 'undefined' ? window.scrollY > 40 : false));

  useEffect(() => {
    if (!isLanding) return undefined;
    const onScroll = () => {
      setScrolled(window.scrollY > 40);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [isLanding]);

  const goToSection = (id) => (e) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    if (location.pathname === '/' && scrollToId(id)) return;
    navigate(`/#${id}`);
  };

  const handleLogin = () => {
    setMobileMenuOpen(false);
    navigate('/login');
  };

  const bgClass = !isLanding
    ? 'bg-primary-dark/95 backdrop-blur-md shadow-[0_10px_30px_-15px_rgba(0,0,0,0.45)]'
    : mobileMenuOpen
      ? 'bg-primary-dark/95 backdrop-blur-xl shadow-[0_10px_40px_-20px_rgba(0,0,0,0.6)]'
      : scrolled
        ? 'bg-primary-dark/65 backdrop-blur-md border-b border-white/10 shadow-[0_10px_30px_-15px_rgba(0,0,0,0.45)]'
        : 'bg-transparent';

  const headerClass = [
    isLanding ? 'fixed inset-x-0 top-0' : 'sticky top-0',
    'z-50 w-full text-white transition-[background-color,box-shadow,border-color] duration-300 ease-out',
    bgClass,
  ].join(' ');

  return (
    <header className={headerClass}>
      <nav className="max-w-7xl mx-auto flex items-center justify-between px-5 sm:px-8 md:px-10 h-[65px] sm:h-[73px]">
        <Link to="/" className="group inline-flex items-center gap-3 no-underline text-white" aria-label="Mi Conductor, inicio">
          <span className="relative w-10 h-10 sm:w-11 sm:h-11 rounded-full overflow-hidden border border-white/25 ring-1 ring-accent/40 bg-primary-dark shadow-[0_4px_16px_rgba(0,0,0,0.35)] shrink-0 transition-all duration-300 group-hover:scale-105 group-hover:border-accent/80">
            <img
              src={logoIcon}
              alt=""
              aria-hidden="true"
              className="w-full h-full object-cover scale-[1.07] block"
            />
          </span>
          <span className="font-display text-xl tracking-tight">
            Mi Conductor<span className="text-accent">.</span>
          </span>
        </Link>

        <ul className="hidden lg:flex items-center gap-8 text-[13px] tracking-wide">
          {NAV_LINKS.map((link) => (
            <li key={link.id}>
              <a
                href={`/#${link.id}`}
                onClick={goToSection(link.id)}
                className="relative text-white/75 hover:text-white transition-colors no-underline after:absolute after:left-0 after:-bottom-1.5 after:h-px after:w-full after:origin-left after:scale-x-0 after:bg-accent after:transition-transform after:duration-300 hover:after:scale-x-100"
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-3">
          {isAuthenticated ? (
            <Link
              to="/dashboard"
              className="hidden sm:inline-flex items-center gap-2 bg-[#F4A261] hover:bg-[#E76F51] hover:text-white transition-colors text-[#012538] text-xs font-semibold px-4 py-2 rounded-full no-underline"
            >
              <DashboardIcon />
              <span>Panel administrativo</span>
            </Link>
          ) : (
            <>
              <Link
                to="/registro-app"
                className="hidden sm:inline text-sm font-medium text-white/80 hover:text-white transition-colors no-underline"
              >
                Regístrate
              </Link>
              <button
                type="button"
                onClick={handleLogin}
                className="hidden md:inline-flex items-center gap-2 bg-[#F4A261] hover:bg-[#E76F51] hover:text-white transition-colors text-[#012538] text-xs font-semibold px-4 py-2 rounded-full cursor-pointer border-none"
              >
                Iniciar sesión
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="lg:hidden w-10 h-10 rounded-full border border-white/20 bg-white/5 text-white flex items-center justify-center p-0 cursor-pointer"
            aria-label={mobileMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={mobileMenuOpen}
          >
            <span className="relative block w-4 h-3" aria-hidden>
              <span className={`absolute left-0 h-px w-4 bg-current transition-all duration-300 ${mobileMenuOpen ? 'top-1.5 rotate-45' : 'top-0'}`} />
              <span className={`absolute left-0 top-1.5 h-px w-4 bg-current transition-opacity duration-300 ${mobileMenuOpen ? 'opacity-0' : 'opacity-100'}`} />
              <span className={`absolute left-0 h-px w-4 bg-current transition-all duration-300 ${mobileMenuOpen ? 'top-1.5 -rotate-45' : 'top-3'}`} />
            </span>
          </button>
        </div>
      </nav>

      <div
        className={`lg:hidden overflow-hidden transition-[max-height,opacity] duration-500 ease-out ${mobileMenuOpen ? 'max-h-[560px] opacity-100' : 'max-h-0 opacity-0'}`}
      >
        <div className="px-5 sm:px-8 pb-6 pt-2 flex flex-col">
          {NAV_LINKS.map((link) => (
            <a
              key={link.id}
              href={`/#${link.id}`}
              onClick={goToSection(link.id)}
              className="font-display text-2xl text-white/90 hover:text-accent py-2.5 border-b border-white/10 no-underline transition-colors"
            >
              {link.label}
            </a>
          ))}
          <div className="pt-5 flex flex-col gap-2.5">
            {isAuthenticated ? (
              <Link
                to="/dashboard"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full inline-flex items-center justify-center gap-2 py-3 text-sm font-semibold text-primary-dark bg-accent rounded-full no-underline"
              >
                <DashboardIcon size={16} />
                Ir al panel administrativo
              </Link>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleLogin}
                  className="w-full py-3 text-sm font-semibold text-primary-dark bg-accent rounded-full cursor-pointer border-none"
                >
                  Iniciar sesión
                </button>
                <Link
                  to="/registro-app"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center py-3 text-sm font-medium text-white border border-white/20 rounded-full no-underline"
                >
                  ¿No tienes cuenta? Regístrate
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
