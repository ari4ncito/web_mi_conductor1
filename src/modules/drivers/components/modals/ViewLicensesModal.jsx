import { useState } from 'react';
import useModalA11y from '../../../../hooks/useModalA11y.js';
import { MdWarning } from 'react-icons/md';

function CloseIcon({ className = 'w-5 h-5' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  );
}

function DocumentIcon({ className = 'w-5 h-5' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.7">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
    </svg>
  );
}

const formatearFecha = (fecha) => {
  if (!fecha) return 'N/A';
  const fechaObj = new Date(fecha);
  if (Number.isNaN(fechaObj.getTime())) return 'N/A';
  return fechaObj.toLocaleDateString('es-CO', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
};

export default function ViewLicensesModal({ driver, open, onClose }) {
  const modalRef = useModalA11y(open, onClose);
  const [zoomImg, setZoomImg] = useState(null);

  if (!open || !driver) return null;

  const usr = driver.usuario || {};
  const nombreCompleto =
    usr.nombreCompleto ||
    `${usr.nombre || driver.nombre || ''} ${usr.apellido || driver.apellido || ''}`.trim() ||
    driver.name ||
    'Conductor';

  const tipoDoc = usr.tipoDocumento || driver.tipoDocumento || 'CC';
  const doc = usr.documento || driver.documento || 'N/A';

  // Consolidar licencia única con sus categorías y fotos (frontal y trasera)
  const licBase = Array.isArray(driver.licencias) && driver.licencias.length > 0 ? driver.licencias[0] : null;
  const numero = licBase?.numero || licBase?.licencia || driver.licencia || '';
  const lugarExpedicion = licBase?.lugarExpedicion || driver.lugarExpedicion || '';
  const fotoFrontal = licBase?.fotoLicenciaFrontal || licBase?.fotoLicencia || driver.fotoLicenciaFrontal || driver.fotoLicencia || null;
  const fotoTrasera = licBase?.fotoLicenciaTrasera || driver.fotoLicenciaTrasera || null;

  let categoriasDetalle = [];
  if (Array.isArray(licBase?.categoriasDetalle) && licBase.categoriasDetalle.length > 0) {
    categoriasDetalle = licBase.categoriasDetalle;
  } else if (Array.isArray(driver.categoriasDetalle) && driver.categoriasDetalle.length > 0) {
    categoriasDetalle = driver.categoriasDetalle;
  } else if (Array.isArray(driver.licencias) && driver.licencias.length > 0) {
    const mapByCat = new Map();
    driver.licencias.forEach((l) => {
      const cats =
        Array.isArray(l.categorias) && l.categorias.length > 0
          ? l.categorias
          : Array.isArray(l.categoriasLicencia) && l.categoriasLicencia.length > 0
          ? l.categoriasLicencia
          : [l.categoria || 'B1'];
      cats.forEach((c) => {
        if (!mapByCat.has(c)) {
          mapByCat.set(c, {
            categoria: c,
            fechaExpedicion: l.fechaExpedicion,
            fechaVencimiento: l.fechaVencimiento,
          });
        }
      });
    });
    categoriasDetalle = Array.from(mapByCat.values());
  } else if (numero) {
    const cats =
      Array.isArray(driver.categoriasLicencia) && driver.categoriasLicencia.length > 0
        ? driver.categoriasLicencia
        : driver.categoriaLicencia
        ? [driver.categoriaLicencia]
        : ['B1'];
    categoriasDetalle = cats.map((c) => ({
      categoria: c,
      fechaExpedicion: driver.fechaExpedicion,
      fechaVencimiento: driver.fechaVencimiento,
    }));
  }

  const hoy = new Date();

  const renderVigenciaBadge = (fechaVencimiento) => {
    const fechaVenc = fechaVencimiento ? new Date(fechaVencimiento) : null;
    const dias = fechaVenc && !Number.isNaN(fechaVenc.getTime())
      ? Math.ceil((fechaVenc - hoy) / (1000 * 60 * 60 * 24))
      : null;

    if (dias === null) {
      return (
        <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 text-slate-600">
          Sin vigencia
        </span>
      );
    }
    if (dias <= 0) {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-700 border border-rose-200 inline-flex items-center gap-1">
          ✕ Vencida hace {Math.abs(dias)}d
        </span>
      );
    }
    if (dias <= 30) {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-200 inline-flex items-center gap-1">
          <MdWarning className="text-amber-600 text-xs" /> Vence en {dias}d
        </span>
      );
    }
    return (
      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
        ✓ Válida ({dias}d vigentes)
      </span>
    );
  };

  return (
    <>
      <div className="mc-modal-overlay" onClick={onClose}>
        <div
          className="mc-modal"
          style={{ maxWidth: 760, width: '95vw', maxHeight: '90vh', overflowY: 'auto' }}
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-title-view-licenses"
          ref={modalRef}
          tabIndex={-1}
        >
          {/* ENCABEZADO */}
          <div className="mc-modal-header border-b border-slate-100 pb-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-cyan-100 text-cyan-800 flex items-center justify-center">
                <DocumentIcon className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 id="modal-title-view-licenses" className="text-lg font-bold text-[#11384a]" style={{ fontFamily: 'Arial, Helvetica, sans-serif' }}>
                    Licencia de Conducción
                  </h2>
                  <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-cyan-100 text-cyan-800">
                    {categoriasDetalle.length} {categoriasDetalle.length === 1 ? 'categoría' : 'categorías'}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Conductor: <strong className="text-slate-700">{nombreCompleto}</strong> ({tipoDoc} {doc})
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar modal"
              className="mc-modal-close"
            >
              <CloseIcon className="w-5 h-5" />
            </button>
          </div>

          {/* CONTENIDO DE LA LICENCIA ÚNICA */}
          <div className="px-6 py-5 space-y-4">
            {!numero ? (
              <div className="p-8 text-center text-slate-400 text-xs">
                No hay licencia registrada para este conductor.
              </div>
            ) : (
              <div className="p-5 rounded-2xl border border-slate-200 bg-white shadow-2xs space-y-5">
                {/* Datos generales */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-4 border-b border-slate-100">
                  <div>
                    <span className="text-slate-400 font-semibold block text-[10.5px] uppercase tracking-wider">
                      Número de licencia
                    </span>
                    <span className="text-slate-900 font-bold text-base tracking-wide mt-0.5 block">
                      {numero}
                    </span>
                  </div>

                  <div>
                    <span className="text-slate-400 font-semibold block text-[10.5px] uppercase tracking-wider">
                      Secretaría / Organismo de expedición
                    </span>
                    <span className="text-slate-700 font-semibold text-sm mt-0.5 block">
                      {lugarExpedicion || 'No registrado'}
                    </span>
                  </div>
                </div>

                {/* Categorías y vigencias */}
                <div>
                  <span className="text-slate-500 font-bold block text-[11px] uppercase tracking-wider mb-2.5">
                    Categorías autorizadas y vigencias
                  </span>
                  <div className="space-y-2.5">
                    {categoriasDetalle.map((cat, idx) => (
                      <div
                        key={`${cat.categoria}-${idx}`}
                        className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/70 grid grid-cols-1 sm:grid-cols-4 gap-3 items-center text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-1 rounded-lg text-xs font-extrabold bg-cyan-100 text-cyan-900 border border-cyan-200">
                            {cat.categoria}
                          </span>
                        </div>

                        <div>
                          <span className="text-slate-400 font-medium block text-[10px] uppercase">Expedición</span>
                          <span className="text-slate-700 font-semibold">{formatearFecha(cat.fechaExpedicion)}</span>
                        </div>

                        <div>
                          <span className="text-slate-400 font-medium block text-[10px] uppercase">Vencimiento</span>
                          <span className="text-slate-900 font-bold">{formatearFecha(cat.fechaVencimiento)}</span>
                        </div>

                        <div className="sm:text-right">
                          {renderVigenciaBadge(cat.fechaVencimiento)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Fotos de la licencia: Frontal y Trasera */}
                <div className="pt-4 border-t border-slate-100">
                  <span className="text-slate-500 font-bold block text-[11px] uppercase tracking-wider mb-3">
                    Documento digital de la licencia (Frontal y Trasera)
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {fotoFrontal ? (
                      <div className="min-h-[82px] p-3 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center gap-3">
                        <img
                          src={fotoFrontal}
                          alt={`Licencia ${numero} frontal`}
                          className="w-20 h-14 object-cover rounded-lg border border-slate-200 cursor-pointer hover:opacity-90 transition shrink-0"
                          onClick={() => setZoomImg(fotoFrontal)}
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-800">Foto frontal</p>
                          <button
                            type="button"
                            onClick={() => setZoomImg(fotoFrontal)}
                            className="text-xs text-orange-600 hover:text-orange-700 font-semibold cursor-pointer underline mt-0.5"
                          >
                            Ver completa
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="min-h-[82px] p-3 rounded-xl border border-dashed border-slate-200 bg-slate-50/50 flex items-center justify-center text-center">
                        <div>
                          <p className="text-xs font-bold text-slate-600">Foto frontal</p>
                          <p className="text-[11px] text-slate-400 mt-0.5">Sin foto adjunta</p>
                        </div>
                      </div>
                    )}

                    {fotoTrasera ? (
                      <div className="min-h-[82px] p-3 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center gap-3">
                        <img
                          src={fotoTrasera}
                          alt={`Licencia ${numero} trasera`}
                          className="w-20 h-14 object-cover rounded-lg border border-slate-200 cursor-pointer hover:opacity-90 transition shrink-0"
                          onClick={() => setZoomImg(fotoTrasera)}
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-800">Foto trasera</p>
                          <button
                            type="button"
                            onClick={() => setZoomImg(fotoTrasera)}
                            className="text-xs text-orange-600 hover:text-orange-700 font-semibold cursor-pointer underline mt-0.5"
                          >
                            Ver completa
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="min-h-[82px] p-3 rounded-xl border border-dashed border-slate-200 bg-slate-50/50 flex items-center justify-center text-center">
                        <div>
                          <p className="text-xs font-bold text-slate-600">Foto trasera</p>
                          <p className="text-[11px] text-slate-400 mt-0.5">Sin foto adjunta</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* PIE */}
          <div className="px-6 py-3 border-t border-slate-100 flex items-center justify-end bg-slate-50/50 rounded-b-3xl">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded-xl text-xs font-bold text-slate-600 bg-white border border-slate-200 hover:bg-slate-100 transition cursor-pointer"
            >
              Cerrar
            </button>
          </div>
        </div>
      </div>

      {/* ZOOM MODAL */}
      {zoomImg && (
        <div className="mc-modal-overlay" onClick={() => setZoomImg(null)} style={{ zIndex: 9999 }}>
          <div className="relative max-w-3xl max-h-[85vh] p-2 bg-white rounded-2xl shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setZoomImg(null)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-900/70 text-white flex items-center justify-center hover:bg-slate-900 transition"
            >
              ✕
            </button>
            <img
              src={zoomImg}
              alt="Licencia de conducción"
              className="w-full h-auto max-h-[80vh] object-contain rounded-xl"
            />
          </div>
        </div>
      )}
    </>
  );
}

