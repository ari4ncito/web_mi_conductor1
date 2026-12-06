import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import AuthService from '../services/authService';
import logoIcon from '../../../assets/logo-mi-conductor-icon.png';
import {
  validateRegistrationPassword,
  getPasswordRequirements,
} from '../../../utils/validators';

function parseJwtPayload(token) {
  try {
    const base64Url = token.split('.')[1];
    if (!base64Url) return null;
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}

export default function ActivarCuenta() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');

  const [verifying, setVerifying] = useState(true);
  const [tokenValid, setTokenValid] = useState(false);
  const [userInfo, setUserInfo] = useState(null);

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!token) {
      setVerifying(false);
      setTokenValid(false);
      setError('No se proporcionó ningún token de activación.');
      return;
    }

    const checkToken = async () => {
      try {
        setVerifying(true);
        const res = await AuthService.verifyActivationToken(token);
        const data = res?.data || res || {};
        const jwtPayload = parseJwtPayload(token) || {};
        setUserInfo({ ...jwtPayload, ...data });
        setTokenValid(true);
      } catch (err) {
        console.error('Error al verificar token:', err);
        const jwtPayload = parseJwtPayload(token);
        if (jwtPayload) {
          setUserInfo(jwtPayload);
        }
        setTokenValid(false);
        setError(
          err.response?.data?.message ||
          'El enlace de activación es inválido o ha expirado. Comunícate con el administrador.'
        );
      } finally {
        setVerifying(false);
      }
    };

    checkToken();
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!tokenValid) {
      setError('El enlace de activación no es válido.');
      return;
    }

    const pwdErr = validateRegistrationPassword(password);
    if (pwdErr) {
      setError(pwdErr);
      return;
    }

    if (password !== confirmPassword) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    try {
      setLoading(true);
      await AuthService.activateAccount({ token, password });
      setSuccess(true);
    } catch (err) {
      console.error('Error activando cuenta:', err);
      setError(
        err.response?.data?.message ||
        'No se pudo activar la cuenta. Es posible que el enlace haya expirado.'
      );
    } finally {
      setLoading(false);
    }
  };

  // Determine user role
  const rawRole = (userInfo?.rol || userInfo?.role || userInfo?.tipo_usuario || '').toUpperCase();
  const isDriver = rawRole.includes('CONDUCTOR') || rawRole.includes('DRIVER');
  const isClient = rawRole.includes('CLIENT') || (!rawRole.includes('ADMIN') && !isDriver);
  const isAdmin = rawRole.includes('ADMIN') || rawRole.includes('SUPER');

  const roleBadgeLabel = isDriver
    ? 'CONDUCTOR'
    : isAdmin
    ? 'ADMINISTRADOR'
    : 'CLIENTE';

  const userDisplayName = userInfo?.nombre_completo || userInfo?.nombre || userInfo?.name || '';
  const userEmail = userInfo?.correo || userInfo?.email || '';

  return (
    <div
      className="min-h-screen w-full relative overflow-hidden flex flex-col items-center justify-center p-4 sm:p-6"
      style={{
        background: 'radial-gradient(ellipse at 50% 20%, #154e63 0%, #092c3b 48%, #04141f 100%)',
        fontFamily: 'Arial, Helvetica, sans-serif',
      }}
    >
      {/* Destellos ambientales sutiles de marca */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full opacity-25 blur-3xl"
        style={{ background: 'radial-gradient(circle, #FB9833 0%, transparent 70%)' }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 -left-24 w-96 h-96 rounded-full opacity-30 blur-3xl"
        style={{ background: 'radial-gradient(circle, #1B768E 0%, transparent 70%)' }}
      />

      {/* Marca superior */}
      <Link
        to="/"
        className="relative z-10 flex items-center gap-3 mb-6 group"
      >
        <div className="w-11 h-11 rounded-full p-0.5 bg-gradient-to-br from-[#FB9833] to-[#1B768E] shadow-lg">
          <img
            src={logoIcon}
            alt="Mi Conductor"
            className="w-full h-full rounded-full object-cover bg-[#012538]"
          />
        </div>
        <span className="text-xl font-extrabold tracking-tight text-white">
          Mi Conductor<span className="text-[#FB9833]">.</span>
        </span>
      </Link>

      <div
        className="relative z-10 w-full max-w-[470px] bg-white rounded-[26px] overflow-hidden border border-white/20 animate-in fade-in zoom-in-95 duration-300"
        style={{
          boxShadow: '0 28px 70px rgba(1, 37, 56, 0.55), 0 10px 26px rgba(0, 0, 0, 0.28)',
        }}
      >
        {/* Franja superior corporativa */}
        <div
          className="h-1.5 w-full"
          style={{
            background: 'linear-gradient(90deg, #012538 0%, #1B768E 55%, #FB9833 100%)',
          }}
        />

        <div className="p-7 sm:p-9">
          {/* Badge superior */}
          <div className="flex justify-center mb-5">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[11px] font-bold tracking-[0.12em] uppercase text-[#B45309] bg-[#FFF7ED] border border-[#FED7AA]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#FB9833]" />
              Activación de {roleBadgeLabel}
            </span>
          </div>

          {/* Verificando estado inicial */}
          {verifying && (
            <div className="py-12 text-center text-sm text-slate-600">
              <div className="inline-block animate-spin w-9 h-9 border-[3px] border-[#FB9833] border-t-transparent rounded-full mb-4" />
              <p className="font-semibold text-[#012538]">Verificando enlace de activación...</p>
              <p className="text-xs text-slate-400 mt-1">Esto tomará solo un momento.</p>
            </div>
          )}

          {/* Error de token inválido / expirado */}
          {!verifying && !tokenValid && !success && (
            <div className="text-center">
              {/* Ícono con halo de profundidad */}
              <div className="relative w-16 h-16 mx-auto mb-5 flex items-center justify-center">
                <span className="absolute inset-0 rounded-full bg-rose-100/80 animate-pulse" />
                <div className="relative w-12 h-12 rounded-full bg-gradient-to-br from-rose-500 to-rose-600 text-white flex items-center justify-center shadow-md shadow-rose-500/30">
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m0 3.75h.007v.008H12v-.008zM10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                  </svg>
                </div>
              </div>

              <h2 className="text-[22px] font-extrabold text-[#012538] tracking-tight leading-snug">
                Enlace de activación no disponible
              </h2>
              <p className="text-[13px] text-slate-500 mt-1.5 leading-relaxed max-w-[360px] mx-auto">
                Por tu seguridad, los enlaces de activación son personales, de un solo uso y tienen vigencia limitada.
              </p>

              {/* Caja de detalle del error con espaciado profesional */}
              <div className="mt-5 rounded-2xl bg-[#FFF5F6] border border-[#FECDD3] px-4 py-3.5 text-left flex items-start gap-3">
                <div className="w-7 h-7 rounded-lg bg-rose-100 text-rose-600 flex items-center justify-center shrink-0 mt-0.5">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M12 2a10 10 0 100 20 10 10 0 000-20z" />
                  </svg>
                </div>
                <p className="text-[13px] font-medium text-[#9F1239] leading-relaxed">
                  {error}
                </p>
              </div>

              {/* Pasos sugeridos */}
              <div className="mt-4 rounded-2xl bg-[#F4F8FA] border border-[#DCE6EA] px-4 py-3.5 text-left space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#12566B]">
                  ¿Qué puedes hacer ahora?
                </p>
                <div className="flex items-start gap-2.5 text-[12.5px] text-slate-600 leading-snug">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#FB9833] mt-1.5 shrink-0" />
                  <span>Si ya activaste tu cuenta anteriormente, ingresa directamente desde iniciar sesión.</span>
                </div>
                <div className="flex items-start gap-2.5 text-[12.5px] text-slate-600 leading-snug">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#1B768E] mt-1.5 shrink-0" />
                  <span>Si aún no la has activado, solicita al administrador un nuevo enlace de activación.</span>
                </div>
              </div>

              {/* Acciones */}
              <div className="mt-6 flex flex-col gap-2.5">
                <Link
                  to="/login"
                  className="w-full inline-flex items-center justify-center gap-2.5 py-3.5 px-5 rounded-full text-sm font-bold text-white transition-all duration-200 shadow-lg hover:shadow-xl hover:-translate-y-0.5"
                  style={{
                    background: 'linear-gradient(135deg, #0B3B4A 0%, #012538 100%)',
                    boxShadow: '0 10px 24px rgba(1, 37, 56, 0.28)',
                  }}
                >
                  <span>Ir a Iniciar Sesión</span>
                  <span className="w-6 h-6 rounded-full bg-[#FB9833] text-[#012538] inline-flex items-center justify-center">
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                    </svg>
                  </span>
                </Link>

                <Link
                  to="/"
                  className="w-full inline-flex items-center justify-center py-2.5 px-4 rounded-full text-xs font-semibold text-slate-500 hover:text-[#012538] hover:bg-slate-100 transition-colors"
                >
                  Volver a la página principal
                </Link>
              </div>
            </div>
          )}

        {/* Vista de Éxito (Coincide exactamente con la segunda captura del usuario) */}
        {success && (
          <div className="text-center py-2">
            <h2 className="text-2xl font-black text-slate-900 tracking-tight mb-4">
              ¡Cuenta Activada!
            </h2>

            {/* Checkmark verde estilizado */}
            <div className="w-14 h-14 bg-[#dcfce7] text-[#16a34a] rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm">
              <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>

            <h3 className="text-lg font-bold text-slate-900 mb-1">
              ¡Contraseña guardada exitosamente!
            </h3>

            {(userDisplayName || userEmail) && (
              <p className="text-xs text-slate-500 mb-5">
                {userDisplayName && <>La cuenta de <span className="font-semibold text-slate-700">{userDisplayName}</span><br /></>}
                {userEmail && <span className="text-slate-500">({userEmail})</span>} ya se encuentra activa.
              </p>
            )}

            {/* Si es Conductor o Cliente: Mensaje para continuar en la aplicación móvil */}
            {(isDriver || isClient) && (
              <div className="bg-[#f0fdf4] border border-[#bbf7d0] text-[#166534] p-4 rounded-xl text-xs leading-relaxed text-center mb-5">
                Ahora puedes abrir la aplicación móvil <span className="font-bold">Mi Conductor</span> e iniciar sesión como{' '}
                <span className="font-bold">{isDriver ? 'Conductor' : 'Cliente'}</span> con tu correo y tu nueva contraseña.
              </div>
            )}

            {/* Si es Administrador: Botón para ir al inicio de sesión */}
            {isAdmin && (
              <div className="mt-4">
                <div className="bg-[#eff6ff] border border-[#dbeafe] text-[#1e40af] p-3 rounded-xl text-xs leading-relaxed text-center mb-5">
                  Tu acceso administrativo ha sido activado. Ahora puedes iniciar sesión en el panel web.
                </div>
                <Link
                  to="/login"
                  className="w-full inline-flex items-center justify-center py-3 px-4 bg-[#F4A261] hover:bg-[#E76F51] text-white font-bold rounded-xl text-sm transition-all shadow-md hover:shadow-lg"
                >
                  Ir al inicio de sesión
                </Link>
              </div>
            )}

            {/* Botón opcional para conductor/cliente si desean regresar */}
            {!isAdmin && (
              <div className="mt-3 text-center">
                <p className="text-[11px] text-slate-400">
                  📱 Continúa en tu celular desde la App Móvil
                </p>
              </div>
            )}
          </div>
        )}

        {/* Formulario para ingresar contraseña inicial */}
        {!verifying && tokenValid && !success && (
          <div>
            <div className="text-center mb-5">
              <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
                Configura tu contraseña
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                {userDisplayName
                  ? `Hola ${userDisplayName}, establece tu contraseña para activar tu acceso.`
                  : 'Ingresa tu nueva contraseña para activar tu acceso.'}
              </p>
            </div>

            {error && (
              <div className="mc-alert-error mb-4">
                {error}
              </div>
            )}

            {userEmail && (
              <div className="bg-slate-50 border border-slate-200 px-3.5 py-2.5 rounded-xl text-xs text-slate-600 mb-4 flex items-center justify-between">
                <span className="font-medium text-slate-500">Correo asignado:</span>
                <span className="font-bold text-slate-800">{userEmail}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nueva contraseña
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="Mínimo 8 caracteres (mayúscula, minúscula, número y símbolo)"
                    required
                    className={`w-full px-3.5 py-2.5 text-sm rounded-xl border ${
                      password && validateRegistrationPassword(password)
                        ? 'mc-input-error'
                        : 'border-slate-300'
                    } focus:outline-none focus:ring-2 focus:ring-[#F4A261]/30 focus:border-[#F4A261] transition-all pr-10`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none"
                    aria-label="Mostrar u ocultar contraseña"
                  >
                    {showPassword ? (
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
                      </svg>
                    ) : (
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      </svg>
                    )}
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {getPasswordRequirements(password).map((req) => (
                    <span
                      key={req.id}
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                        req.valid
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-slate-50 text-slate-500 border-slate-200'
                      }`}
                    >
                      {req.valid ? '✓' : '•'} {req.label}
                    </span>
                  ))}
                </div>
                {password && validateRegistrationPassword(password) && (
                  <p className="mc-field-error">{validateRegistrationPassword(password)}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Confirmar contraseña
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="Repite la contraseña"
                    required
                    className={`w-full px-3.5 py-2.5 text-sm rounded-xl border ${
                      confirmPassword && confirmPassword !== password
                        ? 'mc-input-error'
                        : 'border-slate-300'
                    } focus:outline-none focus:ring-2 focus:ring-[#F4A261]/30 focus:border-[#F4A261] transition-all pr-10`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none"
                    aria-label="Mostrar u ocultar confirmación de contraseña"
                  >
                    {showConfirmPassword ? (
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
                      </svg>
                    ) : (
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      </svg>
                    )}
                  </button>
                </div>
                {confirmPassword && confirmPassword !== password && (
                  <p className="mc-field-error">Las contraseñas no coinciden.</p>
                )}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 bg-[#F4A261] hover:bg-[#E76F51] text-white font-bold rounded-xl text-sm transition-all shadow-md hover:shadow-lg disabled:opacity-60 disabled:cursor-not-allowed mt-2"
              >
                {loading ? 'Activando cuenta...' : 'Activar cuenta y guardar contraseña'}
              </button>
            </form>
          </div>
        )}
        </div>
      </div>

      {/* Pie discreto */}
      <p className="relative z-10 mt-6 text-[11px] text-white/45 text-center">
        © {new Date().getFullYear()} Mi Conductor · Seguridad y respaldo en cada trayecto
      </p>
    </div>
  );
}
