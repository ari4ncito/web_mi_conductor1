import { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { useDropzone } from 'react-dropzone';
import { FiCheck, FiCheckCircle, FiAlertCircle, FiSlash, FiTag } from 'react-icons/fi';
import VehiculoService from '../services/VehiculoService';
import ClienteService from '../../clients/services/ClienteService';
import CloudinaryService from '../../../services/cloudinaryService';
import { VEHICLE_BRANDS_MODELS, VEHICLE_COLORS, VEHICLE_TYPES } from '../data/vehicleData';
import DynamicSelectField from '../components/DynamicSelectField';

// Icons
function ArrowLeftIcon({ className = "w-5 h-5" }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
    </svg>
  );
}

function CameraIcon({ className = "w-6 h-6" }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
      <path d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  );
}

function DocumentIcon({ className = "w-5 h-5" }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
    </svg>
  );
}

function CalendarIcon({ className = "w-5 h-5" }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
    </svg>
  );
}

function AttachIcon({ className = "w-4 h-4" }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
    </svg>
  );
}

function CheckIcon({ className = "w-5 h-5" }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
    </svg>
  );
}

function TrashIcon({ className = "w-4 h-4" }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
    </svg>
  );
}

function ZoomInIcon({ className = "w-4 h-4" }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
      <circle cx="11" cy="11" r="7" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M11 8v6M8 11h6" />
    </svg>
  );
}

function ZoomOutIcon({ className = "w-4 h-4" }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
      <circle cx="11" cy="11" r="7" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M8 11h6" />
    </svg>
  );
}

function ImageZoomModal({ src, title, onClose }) {
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  if (!src) return null;

  const zoomIn = () => setScale((s) => Math.min(s + 0.5, 4));
  const zoomOut = () => setScale((s) => Math.max(s - 0.5, 0.5));
  const resetZoom = () => setScale(1);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex flex-col items-center justify-center p-4"
      onClick={onClose}
    >
      {/* Top Toolbar */}
      <div
        className="w-full max-w-4xl flex items-center justify-between bg-slate-900/90 border border-slate-700/80 text-white px-4 py-2.5 rounded-2xl mb-3 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-sm font-bold truncate">{title || 'Vista previa'}</span>
          <span className="text-xs px-2 py-0.5 rounded-md bg-white/10 text-slate-300 font-semibold">
            {Math.round(scale * 100)}%
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={zoomOut}
            disabled={scale <= 0.5}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-40 text-white transition cursor-pointer"
            title="Alejar"
          >
            <ZoomOutIcon className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={resetZoom}
            className="px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white transition cursor-pointer"
            title="Restablecer tamaño"
          >
            100%
          </button>
          <button
            type="button"
            onClick={zoomIn}
            disabled={scale >= 4}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-40 text-white transition cursor-pointer"
            title="Acercar"
          >
            <ZoomInIcon className="w-4 h-4" />
          </button>
          <div className="w-px h-5 bg-white/15 mx-1" />
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-red-500/80 hover:bg-red-500 text-white transition cursor-pointer"
            title="Cerrar (Esc)"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      {/* Image Viewport */}
      <div
        className="relative w-full max-w-4xl h-[75vh] overflow-auto rounded-2xl bg-slate-900/60 border border-slate-800 flex items-center justify-center p-4"
        onClick={(e) => e.stopPropagation()}
        onWheel={(e) => {
          e.preventDefault();
          if (e.deltaY < 0) zoomIn();
          else zoomOut();
        }}
      >
        <img
          src={src}
          alt={title || 'Imagen'}
          onClick={() => setScale((s) => (s < 2 ? s + 0.5 : 1))}
          style={{
            transform: `scale(${scale})`,
            transformOrigin: 'center center',
            transition: 'transform 0.18s ease-out'
          }}
          className={`max-w-full max-h-full object-contain select-none rounded-lg shadow-2xl ${
            scale < 2 ? 'cursor-zoom-in' : 'cursor-zoom-out'
          }`}
        />
      </div>

      <p className="text-xs text-slate-400 mt-2.5 font-medium">
        Haz clic sobre la imagen o usa la rueda del mouse / botones superiores para hacer zoom
      </p>
    </div>
  );
}

// Dropzone for Single Document (Tarjeta de Propiedad) — con preview de imagen y zoom
function DocumentDropzone({ label, file, onFileChange, readOnly = false, required = false, error = null }) {
  const [dropError, setDropError] = useState('');
  const [zoomOpen, setZoomOpen] = useState(false);
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: {
      'image/jpeg': ['.jpg', '.jpeg'],
      'image/png': ['.png'],
      'image/webp': ['.webp']
    },
    disabled: readOnly,
    maxFiles: 1,
    onDropRejected: () => {
      setDropError('Formato no válido. La tarjeta de propiedad debe ser una imagen JPG, PNG o WEBP.');
    },
    onDrop: (acceptedFiles) => {
      if (acceptedFiles && acceptedFiles[0]) {
        setDropError('');
        const selected = acceptedFiles[0];
        const previewUrl = URL.createObjectURL(selected);
        onFileChange({ file: selected, name: selected.name, previewUrl });
      }
    }
  });

  const finalLabel = (typeof label === 'string' && required)
    ? <>{label} <span className="text-red-500">*</span></>
    : label;

  const preview = file?.previewUrl || (typeof file === 'string' ? file : null);

  return (
    <div>
      {/* Si hay preview, mostrar la imagen */}
      {preview ? (
        <div className={`relative group rounded-2xl overflow-hidden border ${
          error ? 'border-red-500 ring-2 ring-red-100' : 'border-slate-200'
        } shadow-xs transition`}>
          <img
            src={preview}
            alt={label}
            onClick={() => setZoomOpen(true)}
            title="Haz clic para hacer zoom"
            className="w-full h-auto max-h-72 object-contain bg-slate-50 cursor-zoom-in"
          />
          {/* Botón flotante superior para ampliar */}
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); setZoomOpen(true); }}
            className="absolute top-2.5 left-2.5 z-10 px-2.5 py-1.5 rounded-xl bg-slate-900/75 hover:bg-slate-900 text-white text-[11px] font-bold flex items-center gap-1.5 shadow-md backdrop-blur-sm transition cursor-pointer"
            title="Ampliar y hacer zoom"
          >
            <ZoomInIcon className="w-3.5 h-3.5" />
            <span>Ampliar / Zoom</span>
          </button>
          {/* Overlay con controles */}
          {!readOnly && (
            <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-slate-900/80 via-slate-900/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-between p-3">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-white/20 backdrop-blur-sm flex items-center justify-center">
                  <DocumentIcon className="w-4 h-4 text-white" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white truncate">{finalLabel}</p>
                  <p className="text-[10px] text-white/70 truncate">{file?.name || 'Imagen cargada'}</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); setZoomOpen(true); }}
                  className="w-8 h-8 rounded-lg bg-white/20 hover:bg-white/30 text-white flex items-center justify-center transition cursor-pointer"
                  title="Hacer zoom"
                >
                  <ZoomInIcon className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); onFileChange(null); }}
                  className="w-8 h-8 rounded-lg bg-red-500/80 hover:bg-red-500 text-white flex items-center justify-center transition cursor-pointer"
                  title="Quitar documento"
                >
                  <TrashIcon className="w-3.5 h-3.5" />
                </button>
                <div
                  {...getRootProps()}
                  className="px-3 py-1.5 rounded-lg bg-white/20 backdrop-blur-sm hover:bg-white/30 text-white text-[11px] font-bold flex items-center gap-1.5 transition cursor-pointer"
                >
                  <input {...getInputProps()} id="vehicle-tarjeta-propiedad-change" name="tarjetaPropiedad" aria-label="Cambiar tarjeta de propiedad" />
                  <AttachIcon className="w-3.5 h-3.5" />
                  Cambiar
                </div>
              </div>
            </div>
          )}
          {readOnly && (
            <div className="absolute top-2 right-2">
              <span className="text-[10px] px-2.5 py-1 rounded-full font-bold bg-emerald-500/90 text-white shadow-sm inline-flex items-center gap-1">
                <FiCheck size={11} />
                <span>Adjuntado</span>
              </span>
            </div>
          )}
        </div>
      ) : (
        /* Sin archivo: mostrar dropzone vacío */
        <div
          {...(!readOnly ? getRootProps() : {})}
          className={`p-6 border-2 border-dashed rounded-2xl transition text-center ${
            error
              ? 'border-red-400 bg-red-50/30'
              : isDragActive
                ? 'border-[#F4A261] bg-orange-50/50'
                : readOnly
                  ? 'border-slate-200 bg-slate-50 cursor-default'
                  : 'border-slate-200 bg-slate-50/50 hover:bg-orange-50/20 hover:border-orange-300 cursor-pointer'
          }`}
        >
          {!readOnly && <input {...getInputProps()} id="vehicle-tarjeta-propiedad" name="tarjetaPropiedad" aria-label="Subir tarjeta de propiedad" />}
          <div className="flex flex-col items-center gap-2">
            <div className="w-12 h-12 rounded-2xl bg-white shadow-xs border border-slate-100 flex items-center justify-center text-slate-400">
              <DocumentIcon className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-700">{finalLabel}</p>
              <p className="text-xs text-slate-400 mt-0.5">
                {readOnly ? 'No adjuntado' : 'Arrastra o haz clic para subir (JPG, PNG, WEBP)'}
              </p>
            </div>
          </div>
        </div>
      )}
      {(dropError || (error && typeof error === 'string')) && (
        <p className="text-xs text-red-500 mt-1.5 ml-1 font-medium">{dropError || error}</p>
      )}
      {zoomOpen && preview && (
        <ImageZoomModal
          src={preview}
          title={typeof label === 'string' ? label : 'Tarjeta de Propiedad'}
          onClose={() => setZoomOpen(false)}
        />
      )}
    </div>
  );
}

// Dropzone multi-foto: un solo dropzone para subir hasta 3 fotos con galería de thumbnails y zoom
function MultiPhotoDropzone({ photos = [], onPhotosChange, readOnly = false, maxPhotos = 3, error = null }) {
  const currentCount = photos.filter(Boolean).length;
  const canAddMore = currentCount < maxPhotos;
  const [dropError, setDropError] = useState('');
  const [zoomImage, setZoomImage] = useState(null);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: { 'image/*': ['.png', '.jpg', '.jpeg', '.webp'] },
    maxSize: 10 * 1024 * 1024,
    disabled: readOnly || !canAddMore,
    multiple: true,
    onDropRejected: (rejections) => {
      const firstErr = rejections?.[0]?.errors?.[0];
      if (firstErr?.code === 'file-too-large') {
        setDropError('Cada imagen debe pesar máximo 10 MB.');
      } else {
        setDropError('Formato no permitido. Solo se aceptan imágenes JPG, PNG o WEBP.');
      }
    },
    onDrop: (acceptedFiles) => {
      if (!acceptedFiles || acceptedFiles.length === 0) return;
      setDropError('');
      const newPhotos = [...photos];
      for (const f of acceptedFiles) {
        // Buscar el primer slot vacío
        const emptyIdx = newPhotos.findIndex((p) => !p);
        if (emptyIdx === -1 && newPhotos.length >= maxPhotos) break;
        const photoObj = { file: f, previewUrl: URL.createObjectURL(f) };
        if (emptyIdx !== -1) {
          newPhotos[emptyIdx] = photoObj;
        } else if (newPhotos.length < maxPhotos) {
          newPhotos.push(photoObj);
        }
      }
      // Rellenar slots vacíos hasta maxPhotos
      while (newPhotos.length < maxPhotos) newPhotos.push(null);
      onPhotosChange(newPhotos.slice(0, maxPhotos));
    }
  });

  const handleRemove = (index) => {
    const newPhotos = [...photos];
    newPhotos[index] = null;
    onPhotosChange(newPhotos);
  };

  const getPreview = (photo) => photo?.previewUrl || (typeof photo === 'string' ? photo : null);

  return (
    <div className="space-y-4">
      {/* Galería de thumbnails */}
      {currentCount > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {photos.map((photo, i) => {
            const preview = getPreview(photo);
            if (!preview) return null;
            return (
              <div key={i} className="relative group rounded-xl overflow-hidden border border-slate-200 shadow-xs aspect-4/3 bg-slate-50">
                <img
                  src={preview}
                  alt={`Foto ${i + 1}`}
                  onClick={() => setZoomImage({ src: preview, title: `Foto ${i + 1} del Vehículo` })}
                  className="w-full h-full object-cover cursor-zoom-in"
                />
                <div className="absolute inset-0 bg-slate-900/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => setZoomImage({ src: preview, title: `Foto ${i + 1} del Vehículo` })}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/90 hover:bg-white text-slate-800 text-[11px] font-bold transition cursor-pointer shadow-lg"
                    title="Ampliar foto"
                  >
                    <ZoomInIcon className="w-3.5 h-3.5" />
                    Zoom
                  </button>
                  {!readOnly && (
                    <button
                      type="button"
                      onClick={() => handleRemove(i)}
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-500 hover:bg-red-600 text-white text-[11px] font-bold transition cursor-pointer shadow-lg"
                    >
                      <TrashIcon className="w-3.5 h-3.5" />
                      Quitar
                    </button>
                  )}
                </div>
                <span className="absolute top-1.5 left-1.5 text-[9px] font-bold bg-white/90 text-slate-600 px-1.5 py-0.5 rounded-md shadow-sm">
                  Foto {i + 1}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {zoomImage && (
        <ImageZoomModal
          src={zoomImage.src}
          title={zoomImage.title}
          onClose={() => setZoomImage(null)}
        />
      )}

      {/* Dropzone para agregar fotos */}
      {!readOnly && canAddMore && (
        <div
          {...getRootProps()}
          className={`p-5 border-2 border-dashed rounded-2xl transition text-center cursor-pointer ${
            error || dropError
              ? 'border-red-400 bg-red-50/30'
              : isDragActive
                ? 'border-[#F4A261] bg-orange-50/50'
                : 'border-slate-200 bg-slate-50/50 hover:bg-orange-50/20 hover:border-orange-300'
          }`}
        >
          <input {...getInputProps()} id="vehicle-fotos" name="fotos" aria-label="Subir fotos del vehículo" />
          <div className="flex flex-col items-center gap-2">
            <div className="w-11 h-11 rounded-2xl bg-white shadow-xs border border-slate-100 flex items-center justify-center text-slate-400">
              <CameraIcon className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-700">
                {currentCount === 0 ? 'Arrastra o haz clic para subir fotos *' : 'Agregar más fotos'}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {currentCount} de {maxPhotos} fotos (mínimo 1 obligatoria) • JPG, PNG o WEBP
              </p>
            </div>
          </div>
        </div>
      )}

      {(dropError || (error && typeof error === 'string')) && (
        <p className="text-xs text-red-500 mt-1 ml-1 font-medium flex items-center gap-1.5">
          <FiAlertCircle size={13} className="shrink-0" />
          <span>{dropError || error}</span>
        </p>
      )}

      {/* Mensaje en modo lectura si no hay fotos */}
      {readOnly && currentCount === 0 && (
        <div className="p-5 border-2 border-dashed border-slate-200 bg-slate-50 rounded-2xl text-center">
          <p className="text-xs text-slate-400 font-medium">Sin fotos del vehículo</p>
        </div>
      )}

      {/* Barra de estado */}
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-1.5">
          {Array.from({ length: maxPhotos }).map((_, i) => (
            <div
              key={i}
              className={`w-2 h-2 rounded-full transition ${
                getPreview(photos[i]) ? 'bg-emerald-500' : 'bg-slate-200'
              }`}
            />
          ))}
        </div>
        <span className={`text-[11px] font-bold ${
          currentCount === maxPhotos ? 'text-emerald-600' : 'text-slate-400'
        }`}>
          {currentCount}/{maxPhotos} fotos
        </span>
      </div>
    </div>
  );
}

// Seguridad: bloquea inyección de código (HTML/XSS/JS/SQL) en cualquier campo
function contieneInyeccionCodigo(texto) {
  if (!texto || typeof texto !== 'string') return false;
  const str = texto.trim();
  if (/<\s*\/?\s*[a-zA-Z][\s\S]*>/i.test(str)) return true;
  if (/(javascript\s*:|eval\s*\(|alert\s*\(|console\s*\.|<script|<iframe|<img|<svg|onload\s*=|onerror\s*=|onclick\s*=|onmouseover\s*=)/i.test(str)) return true;
  if (/(\bfunction\s*\(|\bconst\s+\w+\s*=|\blet\s+\w+\s*=|\bvar\s+\w+\s*=|\bimport\s+.*from|\bexport\s+|\bclass\s+\w+)/i.test(str)) return true;
  if (/(\bUNION\s+ALL\s+SELECT\b|\bUNION\s+SELECT\b|\bDROP\s+TABLE\b|\bINSERT\s+INTO\b|\bDELETE\s+FROM\b|\bOR\s+1\s*=\s*1\b|;\s*DROP\b|;\s*DELETE\b|--|\$where)/i.test(str)) return true;
  if (/[<>{}[\]$`\\]/.test(str)) return true;
  return false;
}

function normalizarTextoBusqueda(texto) {
  return String(texto || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

// Buscador interactivo de Cliente Propietario (mismo estilo/tamaño exacto de FormField)
function ClientOwnerSearchField({
  label = 'CLIENTE PROPIETARIO',
  value = '',
  clients = [],
  onChange,
  onBlur,
  error = null,
  required = true,
  icon,
  placeholder = 'Selecciona un cliente...',
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [draftQuery, setDraftQuery] = useState(null);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const [codeError, setCodeError] = useState('');
  const containerRef = useRef(null);

  const activeClients = clients.filter((c) => c.estado !== false && c.usuario?.estado !== false);

  const getClientFullName = (c) => {
    if (!c) return '';
    if (c.usuario) {
      const full = `${c.usuario.nombre || ''} ${c.usuario.apellido || ''}`.trim();
      if (full) return full;
    }
    return c.nombre || 'Cliente sin nombre';
  };

  const getClientDoc = (c) => c?.usuario?.documento || c?.documento || '';
  const getClientTipoDoc = (c) => c?.usuario?.tipoDocumento || c?.tipoDocumento || 'CC';
  const getClientEmail = (c) => c?.usuario?.correo || c?.correo || '';

  const selectedClient = activeClients.find((c) => String(c._id) === String(value));
  const resolvedLabel = selectedClient
    ? `${getClientFullName(selectedClient)} (${getClientDoc(selectedClient) || 'Sin doc'})`
    : '';
  const inputValue = draftQuery !== null ? draftQuery : resolvedLabel;

  const searchWords = normalizarTextoBusqueda(inputValue).split(/\s+/).filter(Boolean);
  const filteredClients =
    searchWords.length > 0
      ? activeClients.filter((c) => {
          const corpus = normalizarTextoBusqueda(
            [getClientFullName(c), getClientDoc(c), getClientTipoDoc(c), getClientEmail(c)]
              .filter(Boolean)
              .join(' ')
          );
          return searchWords.every((w) => corpus.includes(w));
        })
      : activeClients;

  const safeHighlight =
    filteredClients.length > 0 ? Math.min(highlightedIndex, filteredClients.length - 1) : 0;

  useEffect(() => {
    function handleOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
        setDraftQuery(null);
        setCodeError('');
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [isOpen]);

  const handleChoose = (client) => {
    setDraftQuery(null);
    setIsOpen(false);
    setHighlightedIndex(0);
    setCodeError('');
    onChange(client._id);
  };

  const handleClear = (e) => {
    e.stopPropagation();
    setDraftQuery('');
    setIsOpen(true);
    setHighlightedIndex(0);
    setCodeError('');
    onChange('');
  };

  const handleInputChange = (e) => {
    const nextVal = e.target.value;
    if (contieneInyeccionCodigo(nextVal)) {
      setCodeError('No se permite ingresar código o scripts en este campo.');
      return;
    }
    setCodeError('');
    setDraftQuery(nextVal);
    setIsOpen(true);
    setHighlightedIndex(0);
    if (value) {
      onChange('');
    }
  };

  const handleKeyDown = (e) => {
    if (!isOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      setIsOpen(true);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (filteredClients.length > 0) {
        setHighlightedIndex((prev) => (prev + 1) % filteredClients.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (filteredClients.length > 0) {
        setHighlightedIndex((prev) => (prev - 1 + filteredClients.length) % filteredClients.length);
      }
    } else if (e.key === 'Enter' && isOpen && filteredClients.length > 0) {
      e.preventDefault();
      handleChoose(filteredClients[safeHighlight]);
    } else if (e.key === 'Escape') {
      setIsOpen(false);
      setDraftQuery(null);
      setCodeError('');
    }
  };

  const effectiveError = codeError || error;
  const finalLabel =
    typeof label === 'string' && required ? (
      <>
        {label} <span className="text-red-500">*</span>
      </>
    ) : (
      label
    );

  return (
    <div className="mb-4" ref={containerRef}>
      <div className="relative">
        {icon && (
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
            {icon}
          </div>
        )}

        <input
          id="vehicle-cliente"
          name="cliente"
          aria-label={label || "Cliente propietario"}
          type="text"
          value={inputValue}
          onChange={handleInputChange}
          onFocus={() => setIsOpen(true)}
          onBlur={() => {
            if (typeof onBlur === 'function') onBlur();
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          autoComplete="off"
          role="combobox"
          aria-expanded={isOpen}
          aria-autocomplete="list"
          aria-required={required}
          className={`w-full ${icon ? 'pl-11' : 'pl-4'} pr-9 py-3 rounded-xl border ${
            effectiveError
              ? 'border-red-500 bg-red-50/30 ring-2 ring-red-100'
              : 'border-slate-200 bg-white'
          } focus:border-[#F4A261] focus:ring-4 focus:ring-orange-100 outline-none transition text-sm font-medium text-slate-700`}
        />

        {inputValue && (
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={handleClear}
            aria-label="Limpiar búsqueda de cliente"
            className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        )}

        {isOpen && (
          <div
            className="absolute z-50 left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden max-h-60 overflow-y-auto divide-y divide-slate-100"
            role="listbox"
          >
            {filteredClients.length === 0 ? (
              <div className="px-4 py-3 text-xs text-slate-500 text-center font-medium">
                No se encontraron clientes con ese criterio.
              </div>
            ) : (
              filteredClients.map((client, idx) => {
                const cId = String(client._id);
                const cName = getClientFullName(client);
                const cDoc = getClientDoc(client);
                const cTipoDoc = getClientTipoDoc(client);
                const cEmail = getClientEmail(client);
                const isSelected = String(value) === cId;
                const isHighlighted = idx === safeHighlight;

                return (
                  <button
                    key={cId}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onMouseDown={(e) => e.preventDefault()}
                    onMouseEnter={() => setHighlightedIndex(idx)}
                    onClick={() => handleChoose(client)}
                    className={`w-full text-left px-4 py-2.5 transition flex items-center justify-between gap-3 cursor-pointer ${
                      isSelected
                        ? 'bg-orange-50/90 text-slate-900 border-l-4 border-l-orange-500'
                        : isHighlighted
                        ? 'bg-slate-50 text-slate-900'
                        : 'bg-white text-slate-800 hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[13px] font-bold truncate text-slate-900">
                          {cName}
                        </span>
                        {cDoc && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded-md font-semibold bg-slate-100 text-slate-600 shrink-0">
                            {cTipoDoc} {cDoc}
                          </span>
                        )}
                      </div>
                      {cEmail && (
                        <span className="text-[11px] text-slate-500 block truncate mt-0.5">
                          {cEmail}
                        </span>
                      )}
                    </div>
                    {isSelected && <FiCheck className="w-4 h-4 text-[#F4A261] shrink-0" />}
                  </button>
                );
              })
            )}
          </div>
        )}

        {label && (
          <label
            className={`absolute -top-2 left-3 bg-white px-1.5 text-[10px] font-bold uppercase tracking-wider rounded ${
              effectiveError ? 'text-red-500' : 'text-slate-500'
            }`}
          >
            {finalLabel}
          </label>
        )}
      </div>
      {effectiveError && <p className="text-xs text-red-500 mt-1 ml-1">{effectiveError}</p>}
    </div>
  );
}

// Reusable Input Field
function FormField({ label, icon, type = "text", value, onChange, onBlur, placeholder, options, error, readOnly = false, min, max, required = false, rightElement }) {
  // MAGIA: Si es requerido y el label es texto, le agregamos el asterisco automáticamente
  const finalLabel = (typeof label === 'string' && required)
    ? <>{label} <span className="text-red-500">*</span></>
    : label;

  return (
    <div className="mb-4">
      <div className="relative">
        {icon && (
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
            {icon}
          </div>
        )}

        {readOnly ? (
          <div className={`w-full ${icon ? 'pl-11' : 'pl-4'} pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold text-slate-800 min-h-[46px] flex items-center`}>
            {value ? String(value) : <span className="text-slate-400 font-normal italic">No especificado</span>}
          </div>
        ) : type === 'select' ? (
          <select
            value={value}
            onChange={onChange}
            onBlur={onBlur}
            className={`w-full ${icon ? 'pl-11' : 'pl-4'} pr-8 py-3 rounded-xl border ${error ? 'border-red-500 bg-red-50/30 ring-2 ring-red-100' : 'border-slate-200 bg-white'
              } focus:border-[#F4A261] focus:ring-4 focus:ring-orange-100 outline-none transition text-sm font-medium text-slate-700 appearance-none`}
          >
            {options.map((opt, i) => (
              <option key={i} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        ) : (
          <input
            id={label ? `vehicle-${String(label).toLowerCase().replace(/[^a-z0-9]+/g, '-')}` : undefined}
            name={label ? String(label).toLowerCase().replace(/[^a-z0-9]+/g, '_') : undefined}
            aria-label={label}
            type={type}
            value={value}
            onChange={onChange}
            onBlur={onBlur}
            placeholder={placeholder}
            min={min}
            max={max}
            step="1"
            className={`w-full ${icon ? 'pl-11' : 'pl-4'} ${rightElement ? 'pr-24' : 'pr-4'} py-3 rounded-xl border ${error ? 'border-red-500 bg-red-50/30 ring-2 ring-red-100' : 'border-slate-200 bg-white'
              } focus:border-[#F4A261] focus:ring-4 focus:ring-orange-100 outline-none transition text-sm font-medium text-slate-700`}
          />
        )}

        {rightElement && (
          <div className="absolute inset-y-0 right-2 flex items-center">
            {rightElement}
          </div>
        )}

        {label && (
          <label className={`absolute -top-2 left-3 bg-white px-1.5 text-[10px] font-bold uppercase tracking-wider rounded ${error ? 'text-red-500' : 'text-slate-500'
            }`}>
            {finalLabel} {/* <-- AQUÍ USAMOS LA MAGIA */}
          </label>
        )}
      </div>
      {error && <p className="text-xs text-red-500 mt-1 ml-1">{error}</p>}
    </div>
  );
}

export default function VehicleFormPage({ mode: propMode }) {
  const navigate = useNavigate();
  const { id } = useParams();
  const location = useLocation();

  // Determine mode
  const computedMode = propMode || (() => {
    if (location.pathname.endsWith('/edit')) return 'edit';
    if (location.pathname.endsWith('/new') || location.pathname.endsWith('/register')) return 'create';
    if (id) return 'detail';
    return 'create';
  })();

  const mode = computedMode;
  const isReadOnly = mode === 'detail';

  // State with updated fields
  const [formData, setFormData] = useState({
    cliente: '',
    marca: '',
    modelo: '',
    placa: '',
    anio: '',
    color: '',
    tipoVehiculo: '',
    fechaVencimientoSoat: '',
    fechaVencimientoTecnomecanica: '',
  });

  // Files state
  const [tarjetaPropiedadFile, setTarjetaPropiedadFile] = useState(null);
  const [foto1, setFoto1] = useState(null);
  const [foto2, setFoto2] = useState(null);
  const [foto3, setFoto3] = useState(null);

  const [rawVehicle, setRawVehicle] = useState(location.state?.vehicle || null);
  const [clientesList, setClientesList] = useState([]);
  const [existingVehicles, setExistingVehicles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [uploadStatus, setUploadStatus] = useState('');
  const [error, setError] = useState(null);

  const [placaChecking, setPlacaChecking] = useState(false);
  const [placaCheckResult, setPlacaCheckResult] = useState(null);
  // Evita que una respuesta de verificación antigua sobrescriba la de la placa actual
  const lastPlacaCheckedRef = useRef('');
  const [touched, setTouched] = useState({});

  const markTouched = (field) => {
    setTouched((prev) => (prev[field] ? prev : { ...prev, [field]: true }));
  };

  // Load clients & existing vehicles for real-time duplicate plate check
  useEffect(() => {
    ClienteService.getAll()
      .then((data) => {
        let clientesData = [];
        if (Array.isArray(data)) clientesData = data;
        else if (data && Array.isArray(data.data)) clientesData = data.data;
        else if (data && data.data && Array.isArray(data.data.rows)) clientesData = data.data.rows;
        else if (data && Array.isArray(data.rows)) clientesData = data.rows;
        else if (data && Array.isArray(data.clientes)) clientesData = data.clientes;

        setClientesList(clientesData);
      })
      .catch((err) => console.error("Error al cargar clientes", err));

    VehiculoService.getAll()
      .then((res) => {
        const data = res?.data || res;
        const rows = Array.isArray(data) ? data : (data?.vehiculos || data?.rows || []);
        setExistingVehicles(rows);
      })
      .catch(() => {});
  }, []);

  // Populate vehicle data
  useEffect(() => {
    if (!id) return undefined;

    let cancelled = false;

    const populateData = (veh) => {
      if (cancelled) return;
      setRawVehicle(veh);
      setFormData({
        cliente: veh.cliente?._id || veh.cliente || '',
        marca: veh.marca || '',
        modelo: veh.modelo || '',
        placa: veh.placa || '',
        anio: veh.anio || '',
        color: veh.color || '',
        tipoVehiculo: veh.tipoVehiculo || '',
        fechaVencimientoSoat: veh.fechaVencimientoSoat
          ? veh.fechaVencimientoSoat.split('T')[0]
          : veh.certificadoSoat
            ? ''
            : '',
        fechaVencimientoTecnomecanica: veh.fechaVencimientoTecnomecanica
          ? veh.fechaVencimientoTecnomecanica.split('T')[0]
          : veh.fechaRevisionTecnicoMecanica
            ? veh.fechaRevisionTecnicoMecanica.split('T')[0]
            : '',
      });

      if (veh.tarjetaPropiedad || veh.tarjetaCirculacion) {
        setTarjetaPropiedadFile({ name: 'tarjeta_propiedad.jpg', previewUrl: veh.tarjetaPropiedad || veh.tarjetaCirculacion });
      }
      if (veh.foto1 || veh.foto) {
        setFoto1({ previewUrl: veh.foto1 || veh.foto });
      }
      if (veh.foto2 || (veh.fotos && veh.fotos[1])) {
        setFoto2({ previewUrl: veh.foto2 || veh.fotos[1] });
      }
      if (veh.foto3 || (veh.fotos && veh.fotos[2])) {
        setFoto3({ previewUrl: veh.foto3 || veh.fotos[2] });
      }
    };

    const timer = setTimeout(() => {
      if (cancelled) return;
      if (location.state?.vehicle && location.state.vehicle._id === id) {
        populateData(location.state.vehicle);
      } else {
        setLoading(true);
        VehiculoService.getById(id)
          .then((res) => {
            const veh = res.data || res;
            populateData(veh);
          })
          .catch((err) => {
            if (cancelled) return;
            console.error('Error al obtener vehículo:', err);
            setError('No se pudo encontrar la información del vehículo.');
          })
          .finally(() => {
            if (!cancelled) setLoading(false);
          });
      }
    }, 0);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [id, location.state]);

  const todayDate = new Date();
  const tomorrowDate = new Date(todayDate.getFullYear(), todayDate.getMonth(), todayDate.getDate() + 1);
  const tomorrowStr = `${tomorrowDate.getFullYear()}-${String(tomorrowDate.getMonth() + 1).padStart(2, '0')}-${String(tomorrowDate.getDate()).padStart(2, '0')}`;
  const PLACA_REGEX = /^[A-Z]{3}[0-9]{3}$/;

  const brandNames = Object.keys(VEHICLE_BRANDS_MODELS);
  const isKnownBrand = Boolean(
    formData.marca &&
    brandNames.some((b) => b.toLowerCase() === formData.marca.toLowerCase())
  );
  const matchedBrandKey = isKnownBrand
    ? brandNames.find((b) => b.toLowerCase() === formData.marca.toLowerCase())
    : null;
  const currentModels = matchedBrandKey ? (VEHICLE_BRANDS_MODELS[matchedBrandKey] || []) : [];

  const handleMarcaChange = (newMarca) => {
    const matched = brandNames.find((b) => b.toLowerCase() === (newMarca || '').toLowerCase());
    const modelsForNewBrand = matched ? VEHICLE_BRANDS_MODELS[matched] : [];
    const modelBelongs = modelsForNewBrand.some((m) => m.toLowerCase() === (formData.modelo || '').toLowerCase());
    setFormData((prev) => ({
      ...prev,
      marca: newMarca,
      modelo: modelBelongs ? prev.modelo : '',
    }));
  };

  const handleCheckPlaca = async (customPlaca) => {
    const p = (customPlaca !== undefined ? customPlaca : formData.placa || '').trim().toUpperCase();
    if (!p || !PLACA_REGEX.test(p) || isReadOnly) return;
    lastPlacaCheckedRef.current = p;
    setPlacaChecking(false);

    // En modo edición, si la placa es la misma original del vehículo actual, no está duplicada
    if (mode === 'edit' && rawVehicle?.placa && p === String(rawVehicle.placa).trim().toUpperCase()) {
      setPlacaCheckResult(null);
      return;
    }

    // Verificación inmediata en memoria contra vehículos existentes
    const repeatedLocal = existingVehicles.find((v) => {
      const vid = String(v._id || v.id || '');
      if (mode === 'edit' && id && vid === String(id)) return false;
      const vPlaca = String(v.placa || '').trim().toUpperCase();
      const vEstado = v.estadoVehiculo || (v.estado === false ? 'inactivo' : 'activo');
      return vPlaca === p && vEstado !== 'vendido';
    });

    if (repeatedLocal) {
      setPlacaCheckResult({
        type: 'blocked',
        message: 'La placa ingresada ya se encuentra registrada en otro vehículo.',
        vehiculo: repeatedLocal,
      });
      return;
    }

    try {
      setPlacaChecking(true);
      setError(null);
      const res = await VehiculoService.verificarPlaca(p, mode === 'edit' ? id : undefined);
      if (lastPlacaCheckedRef.current !== p) return;
      const data = res.data || res;

      const isSameVehicle =
        mode === 'edit' &&
        data?.vehiculo &&
        String(data.vehiculo._id || data.vehiculo.id) === String(id);

      if (data.existe && !isSameVehicle) {
        if (mode === 'create' && data.estadoVehiculo === 'vendido') {
          setPlacaCheckResult({
            type: 'sold',
            message: data.mensaje || 'Vehículo vendido previamente. Puedes registrarlo como nuevo dueño.',
            vehiculo: data.vehiculo,
          });
          if (data.vehiculo) {
            setFormData((prev) => ({
              ...prev,
              marca: data.vehiculo.marca || prev.marca,
              modelo: data.vehiculo.modelo || prev.modelo,
              anio: data.vehiculo.anio ? String(data.vehiculo.anio) : prev.anio,
              color: data.vehiculo.color || prev.color,
              tipoVehiculo: data.vehiculo.tipoVehiculo || prev.tipoVehiculo,
              numeroChasis: data.vehiculo.numeroChasis || prev.numeroChasis,
            }));
          }
        } else {
          setPlacaCheckResult({
            type: 'blocked',
            message:
              data.mensaje ||
              'La placa ingresada ya se encuentra registrada y activa en otro vehículo dentro de la plataforma.',
            vehiculo: data.vehiculo,
          });
        }
      } else {
        setPlacaCheckResult({
          type: 'available',
          message: 'Placa verificada y disponible.',
        });
      }
    } catch (err) {
      console.error('Error al verificar placa:', err);
      if (lastPlacaCheckedRef.current === p && err.response?.status === 400) {
        setPlacaCheckResult({
          type: 'blocked',
          message: err.response?.data?.message || 'La placa ingresada no es válida.',
        });
      }
    } finally {
      if (lastPlacaCheckedRef.current === p) setPlacaChecking(false);
    }
  };

  // Validaciones legales y técnicas por campo
  const clienteError = (() => {
    if (isReadOnly) return null;
    if (!formData.cliente) return "El cliente propietario es obligatorio.";
    return null;
  })();

  const tipoVehiculoError = (() => {
    if (isReadOnly) return null;
    const val = (formData.tipoVehiculo || '').trim();
    if (!val) return "El tipo de vehículo es obligatorio.";
    if (contieneInyeccionCodigo(val)) return "No se permite ingresar código o scripts en este campo.";
    if (val.length < 2 || val.length > 40) return "El tipo de vehículo debe tener entre 2 y 40 caracteres.";
    if (!/^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s/-]+$/.test(val)) {
      return "El tipo de vehículo solo debe contener letras.";
    }
    return null;
  })();

  const placaError = (() => {
    if (isReadOnly) return null;
    const rawVal = String(formData.placa || '').trim();
    if (contieneInyeccionCodigo(rawVal)) return "No se permite ingresar código o scripts en este campo.";
    const val = rawVal.toUpperCase();
    if (!val) return "La placa del vehículo es obligatoria.";
    if (!PLACA_REGEX.test(val)) {
      return "La placa debe estar en mayúsculas con formato ABC123.";
    }
    const repeatedInList = existingVehicles.some((v) => {
      const vid = String(v._id || v.id || '');
      if (mode === 'edit' && id && vid === String(id)) return false;
      const vPlaca = String(v.placa || '').trim().toUpperCase();
      const vEstado = v.estadoVehiculo || (v.estado === false ? 'inactivo' : 'activo');
      return vPlaca === val && vEstado !== 'vendido';
    });
    if (repeatedInList || placaCheckResult?.type === 'blocked') {
      return "La placa ya se encuentra registrada en otro vehículo.";
    }
    return null;
  })();

  const marcaError = (() => {
    if (isReadOnly) return null;
    const val = (formData.marca || '').trim();
    if (!val) return "La marca del vehículo es obligatoria.";
    if (contieneInyeccionCodigo(val)) return "No se permite ingresar código o scripts en este campo.";
    if (val.length < 2 || val.length > 50) return "La marca debe tener entre 2 y 50 caracteres.";
    return null;
  })();

  const modeloError = (() => {
    if (isReadOnly) return null;
    const val = (formData.modelo || '').trim();
    if (contieneInyeccionCodigo(val)) return "No se permite ingresar código o scripts en este campo.";
    if (!formData.marca || !formData.marca.trim()) {
      return val ? "Primero debes seleccionar la marca del vehículo." : "El modelo del vehículo es obligatorio.";
    }
    if (!val) return "El modelo del vehículo es obligatorio.";
    if (val.length < 2 || val.length > 60) return "El modelo debe tener entre 2 y 60 caracteres.";
    return null;
  })();

  const colorError = (() => {
    if (isReadOnly) return null;
    const val = (formData.color || '').trim();
    if (!val) return "El color del vehículo es obligatorio.";
    if (contieneInyeccionCodigo(val)) return "No se permite ingresar código o scripts en este campo.";
    if (val.length < 3 || val.length > 40) return "El color debe tener entre 3 y 40 caracteres.";
    if (!/^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s/,-]+$/.test(val)) {
      return "El color solo debe contener letras (ej. Negro, Blanco).";
    }
    return null;
  })();

  const soatDateError = (() => {
    if (isReadOnly) return null;
    if (!formData.fechaVencimientoSoat) return "La fecha de vencimiento del SOAT es obligatoria.";
    const parts = formData.fechaVencimientoSoat.split('-');
    if (parts.length === 3) {
      const dt = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
      if (isNaN(dt.getTime())) return "La fecha de vencimiento del SOAT no es válida.";
      dt.setHours(0, 0, 0, 0);
      const now = new Date();
      now.setHours(0, 0, 0, 0);
      if (dt <= now) {
        return "La fecha de vencimiento del SOAT debe ser posterior a hoy.";
      }
    }
    return null;
  })();

  const tecnomecanicaDateError = (() => {
    if (isReadOnly) return null;
    if (!formData.fechaVencimientoTecnomecanica) {
      return "La fecha de vencimiento de la tecnomecánica es obligatoria.";
    }
    const parts = formData.fechaVencimientoTecnomecanica.split('-');
    if (parts.length === 3) {
      const dt = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
      if (isNaN(dt.getTime())) return "La fecha de vencimiento de la tecnomecánica no es válida.";
      dt.setHours(0, 0, 0, 0);
      const now = new Date();
      now.setHours(0, 0, 0, 0);
      if (dt <= now) {
        return "La fecha de vencimiento de la tecnomecánica debe ser posterior a hoy.";
      }
    }
    return null;
  })();

  const anioError = (() => {
    if (isReadOnly) return null;
    const raw = String(formData.anio ?? '').trim();
    if (!raw) return "El año del vehículo es obligatorio.";
    if (!/^\d{4}$/.test(raw)) return "El año debe tener exactamente 4 dígitos numéricos.";
    const numero = Number(raw);
    const anioActual = new Date().getFullYear();
    if (numero < 1980 || numero > anioActual + 1) {
      return `El año debe estar entre 1980 y ${anioActual + 1}.`;
    }
    return null;
  })();

  const isValidImageFormat = (fileOrUrl) => {
    if (!fileOrUrl) return false;
    if (fileOrUrl.file) {
      const type = (fileOrUrl.file.type || '').toLowerCase();
      const name = (fileOrUrl.file.name || '').toLowerCase();
      return (
        type === 'image/jpeg' ||
        type === 'image/jpg' ||
        type === 'image/png' ||
        type === 'image/webp' ||
        /\.(jpg|jpeg|png|webp)$/i.test(name)
      );
    }
    const urlStr = typeof fileOrUrl === 'string' ? fileOrUrl : (fileOrUrl.previewUrl || '');
    return Boolean(urlStr);
  };

  const hasTarjetaPropiedad = Boolean(
    isValidImageFormat(tarjetaPropiedadFile) ||
    rawVehicle?.tarjetaPropiedad ||
    rawVehicle?.tarjetaCirculacion
  );

  const tarjetaPropiedadError =
    !isReadOnly && !hasTarjetaPropiedad
      ? "La tarjeta de propiedad es obligatoria (formato JPG, PNG o WEBP)."
      : null;

  const validPhotosCount = [foto1, foto2, foto3].filter((f) => isValidImageFormat(f)).length;
  const hasPhoto = validPhotosCount >= 1 && validPhotosCount <= 3;

  const fotosError =
    !isReadOnly && !hasPhoto
      ? "Debes subir mínimo 1 y máximo 3 fotos del vehículo (formato JPG, PNG o WEBP)."
      : null;

  const isFormValid =
    isReadOnly ||
    (!clienteError &&
      !tipoVehiculoError &&
      !placaError &&
      !marcaError &&
      !modeloError &&
      !anioError &&
      !colorError &&
      !soatDateError &&
      !tecnomecanicaDateError &&
      !tarjetaPropiedadError &&
      !fotosError &&
      !placaChecking &&
      placaCheckResult?.type !== 'blocked');

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (isReadOnly) return;

    setHasSubmitted(true);
    setTouched({
      cliente: true,
      tipoVehiculo: true,
      placa: true,
      marca: true,
      modelo: true,
      anio: true,
      color: true,
      fechaVencimientoSoat: true,
      fechaVencimientoTecnomecanica: true,
      tarjetaPropiedad: true,
      fotos: true,
    });

    // 1. Validar si la placa está bloqueada por estar activa en otro vehículo
    if (placaCheckResult?.type === 'blocked') {
      setError(
        placaCheckResult.message ||
        "El vehículo con esta placa ya se encuentra registrado y activo en la plataforma."
      );
      window.scrollTo({ top: 120, behavior: 'smooth' });
      return;
    }

    const firstValidationError =
      clienteError ||
      tipoVehiculoError ||
      placaError ||
      marcaError ||
      modeloError ||
      anioError ||
      colorError ||
      soatDateError ||
      tecnomecanicaDateError ||
      tarjetaPropiedadError ||
      fotosError;

    if (firstValidationError) {
      setError(`Por favor corrige los campos señalados antes de guardar: ${firstValidationError}`);
      window.scrollTo({ top: 120, behavior: 'smooth' });
      return;
    }

    if (placaChecking) {
      setError('Espera un momento, estamos verificando la placa.');
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);

      // Re-verificar la placa en el servidor antes de subir imágenes: la lista local puede estar incompleta
      const placaNormalizada = (formData.placa || '').trim().toUpperCase();
      const placaOriginal = String(rawVehicle?.placa || '').trim().toUpperCase();
      if (mode === 'create' || placaNormalizada !== placaOriginal) {
        setUploadStatus('Verificando placa...');
        const resPlaca = await VehiculoService.verificarPlaca(placaNormalizada, mode === 'edit' ? id : undefined);
        const dataPlaca = resPlaca?.data || resPlaca;
        const permitidoPorVenta = mode === 'create' && dataPlaca?.estadoVehiculo === 'vendido';
        if (dataPlaca?.existe && !permitidoPorVenta) {
          const mensajePlaca =
            dataPlaca.mensaje || 'La placa ingresada ya se encuentra registrada en otro vehículo.';
          setPlacaCheckResult({ type: 'blocked', message: mensajePlaca, vehiculo: dataPlaca.vehiculo });
          setError(mensajePlaca);
          window.scrollTo({ top: 120, behavior: 'smooth' });
          return;
        }
      }

      // 1. Subida de imágenes a Cloudinary
      setUploadStatus('Subiendo imágenes a Cloudinary...');

      let finalTarjeta = rawVehicle?.tarjetaPropiedad || null;
      if (tarjetaPropiedadFile?.file) {
        setUploadStatus('Subiendo tarjeta de propiedad a Cloudinary...');
        const res = await CloudinaryService.uploadImage(tarjetaPropiedadFile.file, {
          folder: 'vehiculos/documentos'
        });
        finalTarjeta = res.secure_url;
      } else if (typeof tarjetaPropiedadFile?.previewUrl === 'string' && tarjetaPropiedadFile.previewUrl.startsWith('http')) {
        finalTarjeta = tarjetaPropiedadFile.previewUrl;
      }

      let finalFoto1 = rawVehicle?.foto1 || rawVehicle?.foto || null;
      if (foto1?.file) {
        setUploadStatus('Subiendo foto 1 a Cloudinary...');
        const res = await CloudinaryService.uploadImage(foto1.file, {
          folder: 'vehiculos/fotos'
        });
        finalFoto1 = res.secure_url;
      } else if (typeof foto1?.previewUrl === 'string' && foto1.previewUrl.startsWith('http')) {
        finalFoto1 = foto1.previewUrl;
      }

      let finalFoto2 = rawVehicle?.foto2 || null;
      if (foto2?.file) {
        setUploadStatus('Subiendo foto 2 a Cloudinary...');
        const res = await CloudinaryService.uploadImage(foto2.file, {
          folder: 'vehiculos/fotos'
        });
        finalFoto2 = res.secure_url;
      } else if (typeof foto2?.previewUrl === 'string' && foto2.previewUrl.startsWith('http')) {
        finalFoto2 = foto2.previewUrl;
      }

      let finalFoto3 = rawVehicle?.foto3 || null;
      if (foto3?.file) {
        setUploadStatus('Subiendo foto 3 a Cloudinary...');
        const res = await CloudinaryService.uploadImage(foto3.file, {
          folder: 'vehiculos/fotos'
        });
        finalFoto3 = res.secure_url;
      } else if (typeof foto3?.previewUrl === 'string' && foto3.previewUrl.startsWith('http')) {
        finalFoto3 = foto3.previewUrl;
      }

      const allFotos = [finalFoto1, finalFoto2, finalFoto3].filter(Boolean);

      setUploadStatus('Guardando datos del vehículo...');

      const payload = {
        ...formData,
        anio: Number(formData.anio) || new Date().getFullYear(),
        numeroPuertas: 4,
        numeroChasis: rawVehicle?.numeroChasis || `VIN-${Date.now()}`,
        tipoCombustible: rawVehicle?.tipoCombustible || 'Gasolina',
        estadoSeguro: rawVehicle?.estadoSeguro || 'Activo',
        companiaAseguradora: rawVehicle?.companiaAseguradora || 'N/A',
        fechaVencimientoSoat: formData.fechaVencimientoSoat
          ? new Date(formData.fechaVencimientoSoat).toISOString()
          : null,
        fechaVencimientoTecnomecanica: formData.fechaVencimientoTecnomecanica
          ? new Date(formData.fechaVencimientoTecnomecanica).toISOString()
          : null,
        fechaRevisionTecnicoMecanica: formData.fechaVencimientoTecnomecanica
          ? new Date(formData.fechaVencimientoTecnomecanica).toISOString()
          : null,
        tarjetaPropiedad: finalTarjeta,
        foto1: finalFoto1,
        foto2: finalFoto2,
        foto3: finalFoto3,
        foto: finalFoto1 || (allFotos.length > 0 ? allFotos[0] : null),
        fotos: allFotos,
        ...(mode === 'create' ? { estado: true } : {})
      };

      if (mode === 'create') {
        await VehiculoService.create(payload);
        navigate('/vehicles', {
          state: { successMessage: 'Vehículo registrado exitosamente con imágenes en Cloudinary.' }
        });
      } else {
        await VehiculoService.update(id, payload);
        navigate('/vehicles', {
          state: { successMessage: 'Vehículo actualizado exitosamente con imágenes en Cloudinary.' }
        });
      }
    } catch (err) {
      console.error(err);
      // Priorizar el mensaje del backend (p. ej. placa duplicada 409) sobre el genérico de axios
      setError(
        err.response?.data?.message ||
        err.response?.data?.error ||
        err.message ||
        "Hubo un error al procesar el vehículo. Por favor revisa los datos."
      );
    } finally {
      setIsSubmitting(false);
      setUploadStatus('');
    }
  };

  const selectedClienteObj = clientesList.find(
    (c) => c._id === formData.cliente || c._id === rawVehicle?.cliente?._id
  );

  const clienteDisplayName = selectedClienteObj?.usuario
    ? `${selectedClienteObj.usuario.nombre} ${selectedClienteObj.usuario.apellido}`
    : selectedClienteObj?.nombre || rawVehicle?.cliente?.usuario
      ? `${rawVehicle.cliente.usuario.nombre} ${rawVehicle.cliente.usuario.apellido}`
      : rawVehicle?.cliente?.nombre || 'Sin cliente asignado';


  // Permite escribir dígitos del año y marca el campo como tocado
  const handleAnioChange = (e) => {
    const value = e.target.value.replace(/[^\d]/g, '').slice(0, 4);
    setFormData((prev) => ({ ...prev, anio: value }));
    markTouched('anio');
  };

  // Marca el campo año como tocado al salir para mostrar validación clara
  const handleAnioBlur = () => {
    markTouched('anio');
  };


  return (
    <div className="p-3 sm:p-6 md:p-8 mx-auto max-w-full overflow-x-hidden">
      {/* Top Header & Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => navigate('/vehicles')}
            className="w-10 h-10 shrink-0 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900 flex items-center justify-center transition shadow-xs cursor-pointer"
            title="Volver al listado"
          >
            <ArrowLeftIcon />
          </button>
          <div className="min-w-0">
            
            <h1 className="text-xl sm:text-2xl font-bold text-[#11384a] tracking-tight break-words" style={{ fontFamily: 'Arial, Helvetica, sans-serif' }}>
              {mode === 'create'
                ? 'Registrar Nuevo Vehículo'
                : mode === 'edit'
                  ? `Editar Vehículo ${formData.placa ? `(${formData.placa})` : ''}`
                  : `Detalle del Vehículo: ${formData.marca} ${formData.modelo}`}
            </h1>
          </div>
        </div>

       
      </div>

      {/* Error alert */}
      {error && (
        <div className="mb-6 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium flex items-center gap-3 shadow-xs">
          <svg className="w-5 h-5 shrink-0 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <div className="flex-1">{error}</div>
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-100 shadow-sm">
          <div className="w-10 h-10 border-4 border-[#F4A261] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-sm font-semibold text-slate-600">Cargando información del vehículo...</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

            {/* Left Column (7 cols): Client, Basic Info & Expiration Dates */}
            <div className="lg:col-span-7 flex flex-col gap-6">

              {/* Card 1: Propietario */}
              <div className="bg-white rounded-3xl p-4 sm:p-7 border border-slate-200/80 shadow-xs">
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-1.5 h-4 bg-[#F4A261] rounded-full" />
                  <h2 className="text-base font-bold text-[#11384a]" style={{ fontFamily: 'Arial, Helvetica, sans-serif' }}>Dueño del Vehículo</h2>
                </div>
                <p className="text-xs text-slate-500 mb-5 ml-3.5">
                  {isReadOnly
                    ? 'Cliente propietario asignado al vehículo'
                    : 'Selecciona el cliente al que pertenecerá este vehículo'}
                </p>

                {isReadOnly ? (
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-orange-100 text-orange-700 flex items-center justify-center font-bold text-lg">
                      {clienteDisplayName.charAt(0)}
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900">{clienteDisplayName}</div>
                      {selectedClienteObj?.usuario?.correo && (
                        <div className="text-xs text-slate-500">{selectedClienteObj.usuario.correo}</div>
                      )}
                      {selectedClienteObj?.usuario?.telefono && (
                        <div className="text-xs text-slate-500">Tel: {selectedClienteObj.usuario.telefono}</div>
                      )}
                    </div>
                  </div>
                ) : (
                  <ClientOwnerSearchField
                    label="CLIENTE PROPIETARIO"
                    required
                    value={formData.cliente}
                    clients={clientesList}
                    error={(hasSubmitted || touched.cliente) ? clienteError : null}
                    onChange={(clientId) => {
                      markTouched('cliente');
                      setFormData((prev) => ({ ...prev, cliente: clientId }));
                    }}
                    onBlur={() => markTouched('cliente')}
                    placeholder="Selecciona un cliente..."
                    icon={
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeWidth="1.5" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                    }
                  />
                )}
              </div>

              {/* Card 2: Datos Básicos */}
              <div className="bg-white rounded-3xl p-4 sm:p-7 border border-slate-200/80 shadow-xs">
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-1.5 h-4 bg-[#F4A261] rounded-full" />
                  <h2 className="text-base font-bold text-slate-800">Datos Básicos del Vehículo</h2>
                </div>
                <p className="text-xs text-slate-500 mb-6 ml-3.5">
                  Información principal de identificación del vehículo
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4">
                  <DynamicSelectField
                    label="TIPO DE VEHÍCULO"
                    required
                    value={formData.tipoVehiculo}
                    readOnly={isReadOnly}
                    options={VEHICLE_TYPES}
                    error={(hasSubmitted || touched.tipoVehiculo) ? tipoVehiculoError : null}
                    onChange={(val) => {
                      markTouched('tipoVehiculo');
                      setFormData({ ...formData, tipoVehiculo: val });
                    }}
                    onBlur={() => markTouched('tipoVehiculo')}
                    placeholder="Selecciona o busca el tipo..."
                    customPlaceholder="Escribe el tipo de vehículo (ej. Camioneta, Sedán)..."
                    icon={
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeWidth="1.5" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                      </svg>
                    }
                  />

                  <div className="flex flex-col">
                    <FormField
                      label="PLACA"
                      required
                      value={formData.placa}
                      readOnly={isReadOnly}
                      error={(hasSubmitted || touched.placa) ? placaError : null}
                      onChange={(e) => {
                        const val = e.target.value.replace(/[\s-]/g, '').toUpperCase().slice(0, 6);
                        markTouched('placa');
                        setFormData({ ...formData, placa: val });
                        lastPlacaCheckedRef.current = val;
                        setPlacaChecking(false);
                        setPlacaCheckResult(null);
                        if (PLACA_REGEX.test(val)) {
                          handleCheckPlaca(val);
                        }
                      }}
                      onBlur={() => {
                        markTouched('placa');
                        if (PLACA_REGEX.test(formData.placa || '')) {
                          handleCheckPlaca(formData.placa);
                        }
                      }}
                      placeholder="Ej. ABC123"
                      rightElement={
                        !isReadOnly && PLACA_REGEX.test(formData.placa || '') ? (
                          <button
                            type="button"
                            onClick={() => handleCheckPlaca(formData.placa)}
                            disabled={placaChecking}
                            className="px-2.5 py-1 text-xs font-bold rounded-lg bg-orange-100 hover:bg-orange-200 text-orange-800 transition flex items-center gap-1 cursor-pointer disabled:opacity-50"
                          >
                            {placaChecking ? 'Verificando...' : 'Verificar'}
                          </button>
                        ) : null
                      }
                      icon={
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeWidth="1.5" d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
                        </svg>
                      }
                    />

                    {/* Alerta de bloqueo: vehículo activo con otro conductor */}
                    {placaCheckResult?.type === 'blocked' && (
                      <div className="mb-4 p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-xs sm:text-sm flex items-start gap-2.5 animate-fadeIn">
                        <FiSlash size={17} className="shrink-0 mt-0.5 text-red-600" />
                        <div>
                          <p className="font-bold text-red-900">Vehículo no disponible para registro</p>
                          <p className="mt-0.5 leading-relaxed text-red-700">{placaCheckResult.message}</p>
                        </div>
                      </div>
                    )}

                    {/* Alerta de vehículo vendido: reactivación / traspaso */}
                    {placaCheckResult?.type === 'sold' && (
                      <div className="mb-4 p-3.5 rounded-2xl bg-purple-50 border border-purple-200 text-purple-950 text-xs sm:text-sm flex items-start gap-2.5 animate-fadeIn">
                        <FiTag size={17} className="shrink-0 mt-0.5 text-purple-700" />
                        <div>
                          <p className="font-bold text-purple-950">Vehículo vendido previamente</p>
                          <p className="mt-0.5 leading-relaxed text-purple-800">
                            {placaCheckResult.message}
                          </p>
                          <p className="mt-1 font-semibold text-purple-900 flex items-start gap-1.5">
                            <FiCheckCircle size={14} className="shrink-0 mt-0.5" />
                            <span>Datos técnicos precargados. Debes subir obligatoriamente la nueva tarjeta de propiedad y actualizar las fechas de SOAT y tecnomecánica.</span>
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Placa disponible */}
                    {placaCheckResult?.type === 'available' && !placaError && (
                      <div className="mb-3 text-xs font-semibold text-emerald-600 flex items-center gap-1.5 ml-1">
                        <FiCheckCircle size={14} className="shrink-0" />
                        <span>Placa verificada y disponible (formato RUNT válido)</span>
                      </div>
                    )}
                  </div>


                  <DynamicSelectField
                    label="MARCA"
                    required
                    value={formData.marca}
                    readOnly={isReadOnly}
                    options={brandNames}
                    error={(hasSubmitted || touched.marca) ? marcaError : null}
                    onChange={(val) => {
                      markTouched('marca');
                      handleMarcaChange(val);
                    }}
                    onBlur={() => markTouched('marca')}
                    placeholder="Selecciona o busca la marca..."
                    customPlaceholder="Escribe la marca del vehículo..."
                    icon={
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                      </svg>
                    }
                  />

                  <DynamicSelectField
                    label="MODELO"
                    required
                    value={formData.modelo}
                    readOnly={isReadOnly}
                    options={currentModels}
                    forceManual={!isKnownBrand && Boolean(formData.marca)}
                    error={(hasSubmitted || touched.modelo) ? modeloError : null}
                    onChange={(val) => {
                      markTouched('modelo');
                      setFormData({ ...formData, modelo: val });
                    }}
                    onBlur={() => markTouched('modelo')}
                    placeholder={
                      !formData.marca
                        ? "Primero selecciona una marca"
                        : "Selecciona o busca el modelo..."
                    }
                    customPlaceholder="Escribe el modelo o línea del vehículo..."
                    icon={
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeWidth="1.5" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                      </svg>
                    }
                  />


                  <FormField
                    label="AÑO"
                    required
                    type="number"
                    min="1980"
                    max={new Date().getFullYear() + 1}
                    value={formData.anio}
                    readOnly={isReadOnly}
                    onChange={handleAnioChange}
                    onBlur={handleAnioBlur}
                    error={(hasSubmitted || touched.anio) ? anioError : null}
                    placeholder="Ej. 2024"
                    icon={
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeWidth="1.5" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    }
                  />

                  <DynamicSelectField
                    label="COLOR"
                    required
                    value={formData.color}
                    readOnly={isReadOnly}
                    options={VEHICLE_COLORS}
                    error={(hasSubmitted || touched.color) ? colorError : null}
                    onChange={(val) => {
                      markTouched('color');
                      setFormData({ ...formData, color: val });
                    }}
                    onBlur={() => markTouched('color')}
                    placeholder="Selecciona o busca el color..."
                    customPlaceholder="Escribe el color (ej. Blanco perlado)..."
                    icon={
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeWidth="1.5" d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
                      </svg>
                    }
                  />


                </div>
              </div>

              {/* Card 3: Fechas de Vencimiento */}
              <div className="bg-white rounded-3xl p-4 sm:p-7 border border-slate-200/80 shadow-xs">
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-1.5 h-4 bg-[#F4A261] rounded-full" />
                  <h2 className="text-base font-bold text-slate-800">Vigencia de Documentación Legal</h2>
                </div>
                <p className="text-xs text-slate-500 mb-6 ml-3.5">
                  Fechas de vencimiento legal del SOAT y de la Revisión Técnico-Mecánica (deben ser posteriores a hoy)
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4">
                  <div>
                    <FormField
                      label="FECHA DE VENCIMIENTO DEL SOAT"
                      required
                      type="date"
                      value={formData.fechaVencimientoSoat}
                      readOnly={isReadOnly}
                      min={!isReadOnly ? tomorrowStr : undefined}
                      error={(hasSubmitted || touched.fechaVencimientoSoat) ? soatDateError : null}
                      onChange={(e) => {
                        markTouched('fechaVencimientoSoat');
                        setFormData({ ...formData, fechaVencimientoSoat: e.target.value });
                      }}
                      onBlur={() => markTouched('fechaVencimientoSoat')}
                      icon={<CalendarIcon className="w-5 h-5" />}
                    />
                    {!isReadOnly && formData.fechaVencimientoSoat && !soatDateError && (
                      <p className="text-[11px] font-semibold text-emerald-600 -mt-2 mb-3 ml-1 flex items-center gap-1">
                        <FiCheckCircle size={13} className="shrink-0" />
                        <span>Póliza SOAT vigente</span>
                      </p>
                    )}
                  </div>

                  <div>
                    <FormField
                      label="FECHA DE VENCIMIENTO TECNOMECÁNICA"
                      required
                      type="date"
                      value={formData.fechaVencimientoTecnomecanica}
                      readOnly={isReadOnly}
                      min={!isReadOnly ? tomorrowStr : undefined}
                      error={(hasSubmitted || touched.fechaVencimientoTecnomecanica) ? tecnomecanicaDateError : null}
                      onChange={(e) => {
                        markTouched('fechaVencimientoTecnomecanica');
                        setFormData({ ...formData, fechaVencimientoTecnomecanica: e.target.value });
                      }}
                      onBlur={() => markTouched('fechaVencimientoTecnomecanica')}
                      icon={<CalendarIcon className="w-5 h-5" />}
                    />
                    {!isReadOnly && formData.fechaVencimientoTecnomecanica && !tecnomecanicaDateError && (
                      <p className="text-[11px] font-semibold text-emerald-600 -mt-2 mb-3 ml-1 flex items-center gap-1">
                        <FiCheckCircle size={13} className="shrink-0" />
                        <span>Revisión Técnico-Mecánica vigente</span>
                      </p>
                    )}
                  </div>
                </div>
              </div>

            </div>

            {/* Right Column (5 cols): Tarjeta de Propiedad & 3 Fotos */}
            <div className="lg:col-span-5 flex flex-col gap-6">

              {/* Card 4: Tarjeta de Propiedad */}
              <div className="bg-white rounded-3xl p-4 sm:p-7 border border-slate-200/80 shadow-xs">
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-1.5 h-4 bg-[#F4A261] rounded-full" />
                  <h2 className="text-base font-bold text-slate-800">Tarjeta de Propiedad</h2>
                </div>
                <p className="text-xs text-slate-500 mb-5 ml-3.5">
                  Licencia de Tránsito obligatoria (Art. 34 Código Nacional de Tránsito)
                </p>

                <DocumentDropzone
                  label="Tarjeta de Propiedad"
                  required
                  file={tarjetaPropiedadFile}
                  onFileChange={(f) => {
                    markTouched('tarjetaPropiedad');
                    setTarjetaPropiedadFile(f);
                  }}
                  readOnly={isReadOnly}
                  error={(hasSubmitted || touched.tarjetaPropiedad) ? tarjetaPropiedadError : null}
                />
              </div>

              {/* Card 5: Fotos del Vehículo — un solo dropzone multi-foto */}
              <div className="bg-white rounded-3xl p-4 sm:p-7 border border-slate-200/80 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                  <div className="flex items-center gap-2">
                    <div className="w-1.5 h-4 bg-[#F4A261] rounded-full" />
                    <h2 className="text-base font-bold text-slate-800">
                      Fotos del Vehículo {!isReadOnly && <span className="text-red-500">*</span>}
                    </h2>
                  </div>
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    Mínimo 1 • Máximo 3 Fotos
                  </span>
                </div>
                <p className="text-xs text-slate-500 mb-5 ml-3.5">
                  Sube entre 1 y 3 fotografías claras para verificar el estado físico del vehículo
                </p>

                <MultiPhotoDropzone
                  photos={[foto1, foto2, foto3]}
                  onPhotosChange={([f1, f2, f3]) => {
                    markTouched('fotos');
                    setFoto1(f1 || null);
                    setFoto2(f2 || null);
                    setFoto3(f3 || null);
                  }}
                  readOnly={isReadOnly}
                  maxPhotos={3}
                  error={(hasSubmitted || touched.fotos) ? fotosError : null}
                />
              </div>

            </div>

          </div>

          {/* Sticky Bottom Actions Bar */}
          <div className="sticky bottom-4 mt-8 bg-white/95 backdrop-blur-md p-4 rounded-2xl border border-slate-200/80 shadow-lg flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => navigate('/vehicles')}
              className="w-full sm:w-auto px-6 h-12 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold transition cursor-pointer"
            >
              {isReadOnly ? 'Volver a Vehículos' : 'Cancelar'}
            </button>

            {!isReadOnly && (
              <button
                type="submit"
                disabled={isSubmitting || !isFormValid}
                title={!isFormValid ? 'Completa correctamente todos los campos obligatorios (*) para guardar' : undefined}
                className={`w-full sm:w-auto justify-center px-8 h-12 rounded-xl border-0 text-white text-sm font-bold transition flex items-center gap-2 shadow-md ${
                  isSubmitting || !isFormValid
                    ? 'bg-slate-400 cursor-not-allowed opacity-70'
                    : 'bg-[#0e3b43] hover:bg-[#155662] cursor-pointer shadow-[0_4px_14px_rgba(14,59,67,0.3)]'
                }`}
              >
                {isSubmitting ? (
                  <svg className="animate-spin w-5 h-5 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                ) : (
                  <CheckIcon className="w-5 h-5" />
                )}
                {isSubmitting
                  ? (uploadStatus || 'Procesando...')
                  : mode === 'create'
                    ? 'Guardar Vehículo'
                    : 'Guardar Cambios'}
              </button>
            )}
          </div>
        </form>
      )}
    </div>
  );
}
