import { useEffect, useRef, useState } from "react";
import {
  obtenerCoordenadasDireccion,
  validarSintaxisDireccion,
  verificarDireccionTiempoReal,
} from "../../tracking/services/routing/geocodingService.js";
import ServiceRouteDetailSection from "./ServiceRouteDetailSection.jsx";
import DynamicSelectField from "../../vehicles/components/DynamicSelectField.jsx";
import {
  VEHICLE_BRANDS_MODELS,
  VEHICLE_COLORS,
  VEHICLE_TYPES,
} from "../../vehicles/data/vehicleData.js";
import { normalizarDireccionColombiana } from "../services/serviceRequestStorage.js";

const VEHICLE_PLACA_REGEX = /^[A-Z]{3}\d{3}$/;
const VEHICLE_BRAND_NAMES = Object.keys(VEHICLE_BRANDS_MODELS).sort();

function useDireccionRealtimeValidation(direccion = "", { enabled = true } = {}) {
  const normalized = normalizarDireccionColombiana(direccion);
  const syncResult = validarSintaxisDireccion(normalized, { required: false });
  const shouldCheck = Boolean(enabled && normalized && syncResult.isValid);

  const [asyncState, setAsyncState] = useState({
    address: "",
    status: "idle", // "idle" | "checking" | "verified" | "invalid" | "provider_error"
    info: null,
    apiError: "",
  });

  useEffect(() => {
    if (!shouldCheck) {
      return undefined;
    }

    const controller = new AbortController();

    const timer = setTimeout(async () => {
      try {
        const res = await verificarDireccionTiempoReal(normalized, {
          required: true,
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        if (res.status === "verified" && res.verified) {
          setAsyncState({
            address: normalized,
            status: "verified",
            info: res,
            apiError: "",
          });
        } else if (res.status === "provider_error" || res.providerError) {
          setAsyncState({
            address: normalized,
            status: "provider_error",
            info: res,
            apiError: res.error || "Fallo temporal del proveedor de geocodificación.",
          });
        } else {
          setAsyncState({
            address: normalized,
            status: "invalid",
            info: null,
            apiError:
              res.error ||
              "No encontramos esa dirección en la malla vial. Verifica la vía y el número.",
          });
        }
      } catch (err) {
        if (controller.signal.aborted || err?.name === "AbortError") return;
        setAsyncState({
          address: normalized,
          status: "provider_error",
          info: null,
          apiError:
            "Fallo temporal de conexión con el proveedor de geocodificación.",
        });
      }
    }, 400);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [normalized, shouldCheck]);

  const effectiveStatus = !shouldCheck
    ? "idle"
    : asyncState.address === normalized
      ? asyncState.status
      : "checking";
  const effectiveInfo =
    shouldCheck && asyncState.address === normalized ? asyncState.info : null;
  const effectiveApiError =
    shouldCheck && asyncState.address === normalized ? asyncState.apiError : "";

  return {
    status: effectiveStatus,
    syntaxValid: syncResult.syntaxValid,
    verified: effectiveStatus === "verified",
    providerError: effectiveStatus === "provider_error",
    isInvalid:
      (Boolean(normalized) && !syncResult.isValid) ||
      effectiveStatus === "invalid",
    error: syncResult.error || (effectiveStatus === "invalid" ? effectiveApiError : ""),
    providerErrorMessage:
      effectiveStatus === "provider_error" ? effectiveApiError : "",
    verifiedInfo: effectiveInfo,
  };
}

function AddressVerificationStatus({ validation, readOnly = false }) {
  if (readOnly || !validation) return null;

  const { status, verifiedInfo, providerErrorMessage } = validation;

  if (status === "checking") {
    return (
      <p className="mt-1 ml-1 flex items-center gap-1.5 text-[11px] font-semibold text-blue-600">
        <svg className="w-3.5 h-3.5 animate-spin shrink-0" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
        <span>Verificando dirección en tiempo real (ArcGIS + Nominatim)...</span>
      </p>
    );
  }

  if (status === "verified" && verifiedInfo) {
    const ciudad = verifiedInfo.ciudad || "Medellín";
    const barrioText = verifiedInfo.barrio ? ` · Barrio ${verifiedInfo.barrio}` : "";
    return (
      <p className="mt-1 ml-1 flex items-center gap-1.5 text-[11px] font-semibold text-emerald-600">
        <svg className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2">
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
        </svg>
        <span>
          Dirección verificada geográficamente en {ciudad}
          {barrioText}
        </span>
      </p>
    );
  }

  if (status === "provider_error") {
    return (
      <p className="mt-1 ml-1 flex items-center gap-1.5 text-[11px] font-semibold text-amber-600">
        <svg className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
        <span>
          Sintaxis vial válida · {providerErrorMessage || "Fallo temporal del proveedor (no verificada geográficamente)"}
        </span>
      </p>
    );
  }

  return null;
}

// Icons
function ArrowLeftIcon({ className = "w-5 h-5" }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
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

function CloseIcon({ className = "w-4 h-4" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

function DocumentIcon({ className = "w-5 h-5" }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
    </svg>
  );
}

function IdIcon({ className = "w-5 h-5" }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2M15 11h3m-3 4h2" />
    </svg>
  );
}

function UserIcon({ className = "w-5 h-5" }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
    </svg>
  );
}

function MailIcon({ className = "w-5 h-5" }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
    </svg>
  );
}

function PhoneIcon({ className = "w-5 h-5" }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
    </svg>
  );
}

function DriverIcon({ className = "w-5 h-5" }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M5.121 17.804A13.937 13.937 0 0112 16c2.5 0 4.847.655 6.879 1.804M15 10a3 3 0 11-6 0 3 3 0 016 0zm6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}

function CarIcon({ className = "w-5 h-5" }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M8 17a2 2 0 100-4 2 2 0 000 4zm8 0a2 2 0 100-4 2 2 0 000 4z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 9l2-5h14l2 5v7a1 1 0 01-1 1h-1a2 2 0 01-4 0H9a2 2 0 01-4 0H4a1 1 0 01-1-1V9z" />
    </svg>
  );
}

function CarFrontIcon({ className = "w-5 h-5" }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path strokeWidth="1.5" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
    </svg>
  );
}

function ArrowsIcon({ className = "w-5 h-5" }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
    </svg>
  );
}

function PlateIcon({ className = "w-5 h-5" }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path strokeWidth="1.5" d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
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

function ColorIcon({ className = "w-5 h-5" }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path strokeWidth="1.5" d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
    </svg>
  );
}

function MapPinIcon({ className = "w-5 h-5" }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  );
}

function NavigationIcon({ className = "w-5 h-5" }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
    </svg>
  );
}

// Reusable FormField matching VehicleFormPage style
function FormField({
  id,
  name,
  label,
  icon,
  type = "text",
  value,
  onChange,
  onFocus,
  onBlur,
  placeholder = "",
  options = null,
  error = "",
  isWarning = false,
  helperText = "",
  readOnly = false,
  textarea = false,
  rows = 3,
  maxLength,
  min,
  max,
  required = false,
  children
}) {
  const hasError = Boolean(error || isWarning);

  return (
    <div className="mb-4">
      <div className="relative">
        {icon && (
          <div
            className={`absolute ${textarea ? "top-3.5" : "inset-y-0"
              } left-0 pl-4 flex items-center pointer-events-none transition-colors ${hasError ? "text-red-500" : "text-slate-400"
              }`}
          >
            {icon}
          </div>
        )}

        {readOnly ? (
          <input
            id={id}
            name={name}
            type={type}
            value={value ?? ""}
            placeholder={placeholder}
            readOnly
            tabIndex={-1}
            aria-readonly="true"
            className={`w-full ${icon ? "pl-11" : "pl-4"} pr-4 py-3 rounded-xl border border-slate-200 bg-slate-100/75 text-slate-700 text-sm font-semibold outline-none cursor-not-allowed select-none`}
          />
        ) : options ? (
          <select
            id={id}
            name={name}
            value={value ?? ""}
            onChange={onChange}
            onBlur={onBlur}
            disabled={readOnly}
            aria-required={required}
            className={`w-full ${icon ? "pl-11" : "pl-4"} pr-9 py-3 rounded-xl border ${hasError
              ? "border-red-500 bg-red-50/50 text-red-900 focus:border-red-500 focus:ring-4 focus:ring-red-100"
              : "border-slate-200 bg-white text-slate-800 focus:border-[#F4A261] focus:ring-4 focus:ring-orange-100"
              } outline-none transition text-sm font-medium appearance-none cursor-pointer`}
          >
            {options.map((opt, i) => (
              <option key={i} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        ) : textarea ? (
          <textarea
            id={id}
            name={name}
            value={value ?? ""}
            onChange={onChange}
            onBlur={onBlur}
            placeholder={placeholder}
            rows={rows}
            maxLength={maxLength}
            readOnly={readOnly}
            aria-required={required}
            className={`w-full ${icon ? "pl-11" : "pl-4"} pr-4 py-3 rounded-xl border ${hasError
              ? "border-red-500 bg-red-50/50 text-red-900 focus:border-red-500 focus:ring-4 focus:ring-red-100"
              : "border-slate-200 bg-white text-slate-800 focus:border-[#F4A261] focus:ring-4 focus:ring-orange-100"
              } outline-none transition text-sm font-medium resize-y`}
          />
        ) : (
          <input
            id={id}
            name={name}
            type={type}
            value={value ?? ""}
            onChange={onChange}
            onFocus={onFocus}
            onBlur={onBlur}
            placeholder={placeholder}
            maxLength={maxLength}
            min={min}
            max={max}
            readOnly={readOnly}
            aria-required={required}
            className={`w-full ${icon ? "pl-11" : "pl-4"} pr-4 py-3 rounded-xl border ${hasError
              ? "border-red-500 bg-red-50/50 text-red-900 focus:border-red-500 focus:ring-4 focus:ring-red-100"
              : "border-slate-200 bg-white text-slate-800 focus:border-[#F4A261] focus:ring-4 focus:ring-orange-100"
              } outline-none transition text-sm font-medium`}
          />
        )}

        {label && (
          <label
            htmlFor={id}
            className={`absolute -top-2 left-3 bg-white px-1.5 text-[10px] font-bold uppercase tracking-wider rounded ${hasError ? "text-red-500 font-extrabold" : "text-slate-500"
              }`}
          >
            {label}
            {required && !readOnly && <span className="text-red-500 ml-1 font-extrabold">*</span>}
          </label>
        )}

        {options && !readOnly && (
          <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-slate-400">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        )}

        {children}
      </div>

      {error && (
        <p className="text-xs text-red-500 mt-1 ml-1 font-semibold flex items-center gap-1">
          <svg className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          {error}
        </p>
      )}

      {!error && helperText && (
        <p className={`text-xs mt-1 ml-1 flex items-center gap-1 font-semibold ${isWarning ? "text-red-600" : "text-slate-400"}`}>
          {isWarning && (
            <svg className="w-3.5 h-3.5 shrink-0 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          )}
          {helperText}
        </p>
      )}
    </div>
  );
}

function getDriverDocument(driver) {
  if (!driver) return "";
  return driver.documento || driver.usuario?.documento || driver.identificacion || "";
}

function DriverSelectField({
  id = "sr-field-driverId",
  label = "ASIGNAR CONDUCTOR",
  value = "",
  onChange,
  onBlur,
  drivers = [],
  isDriverBusy,
  selectedDriverName = "",
  selectedDriverDoc = "",
  error = "",
  required = false,
  readOnly = false,
  placeholder = "Seleccionar conductor",
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [draftQuery, setDraftQuery] = useState(null);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const containerRef = useRef(null);

  const selectedDriver = drivers.find(d => String(d._id || d.id) === String(value));
  const displayDoc =
    getDriverDocument(selectedDriver) ||
    selectedDriverDoc ||
    "";
  const displayName =
    getDriverName(selectedDriver) ||
    selectedDriverName ||
    "";

  const inputValue = draftQuery !== null ? draftQuery : displayName;

  const normalizedQuery = normalizarTexto(inputValue);
  const searchWords = normalizedQuery.split(/\s+/).filter(Boolean);
  const filteredDrivers = searchWords.length > 0
    ? drivers.filter(d => {
      const searchCorpus = normalizarTexto(
        [
          getDriverName(d),
          d?.usuario?.nombre,
          d?.usuario?.apellido,
          d?.usuario?.nombreCompleto,
          d?.nombre,
          d?.apellido,
          d?.nombreCompleto,
          getDriverDocument(d),
          d?.usuario?.correo,
          d?.correo,
        ]
          .filter(Boolean)
          .join(" ")
      );
      return searchWords.every(word => searchCorpus.includes(word));
    })
    : drivers;

  const safeHighlight =
    filteredDrivers.length > 0
      ? Math.min(highlightedIndex, filteredDrivers.length - 1)
      : 0;

  useEffect(() => {
    function handleClickOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
        setDraftQuery(null);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  const handleChoose = driver => {
    if (typeof isDriverBusy === "function" && isDriverBusy(driver)) return;
    const dId = String(driver._id || driver.id);
    setDraftQuery(null);
    setIsOpen(false);
    setHighlightedIndex(0);
    onChange(dId);
  };

  const handleInputChange = e => {
    const nextText = e.target.value;
    setDraftQuery(nextText);
    setIsOpen(true);
    setHighlightedIndex(0);

    if (!nextText.trim()) {
      if (value) {
        onChange("");
      }
      return;
    }

    if (value && normalizarTexto(nextText) !== normalizarTexto(displayName)) {
      onChange("");
    }
  };

  const handleClear = () => {
    setDraftQuery("");
    setIsOpen(true);
    setHighlightedIndex(0);
    onChange("");
  };

  const handleKeyDown = e => {
    if (!isOpen && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      setIsOpen(true);
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (filteredDrivers.length > 0) {
        setHighlightedIndex(prev => (prev + 1) % filteredDrivers.length);
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (filteredDrivers.length > 0) {
        setHighlightedIndex(prev =>
          prev <= 0 ? filteredDrivers.length - 1 : prev - 1
        );
      }
    } else if (e.key === "Enter" && isOpen) {
      e.preventDefault();
      if (filteredDrivers.length > 0) {
        handleChoose(filteredDrivers[safeHighlight]);
      }
    } else if (e.key === "Escape") {
      setIsOpen(false);
    }
  };

  const hasError = Boolean(error);

  return (
    <div className="mb-4" ref={containerRef}>
      <div className="relative">
        {/* Left Icon */}
        <div
          className={`absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none transition-colors ${hasError ? "text-red-500" : "text-slate-400"
            }`}
        >
          <DriverIcon />
        </div>

        {readOnly ? (
          <div
            id={id}
            aria-readonly="true"
            className="w-full pl-11 pr-4 py-2 min-h-12 rounded-xl border border-slate-200 bg-slate-100/75 flex flex-col justify-center cursor-not-allowed select-none"
          >
            {value && (displayDoc || displayName) ? (
              <div className="flex flex-col justify-center leading-tight">
                <span className="text-[13px] font-bold text-slate-800 tracking-wide">
                  {displayDoc ? `Doc: ${displayDoc}` : "Conductor asignado"}
                </span>
                <span className="text-[12px] font-medium text-slate-600 truncate mt-0.5">
                  {displayName}
                </span>
              </div>
            ) : (
              <span className="text-sm font-semibold text-slate-500">
                Sin conductor asignado
              </span>
            )}
          </div>
        ) : (
          <>
            <input
              id={id}
              name="driverId"
              type="text"
              value={inputValue}
              onChange={handleInputChange}
              onFocus={() => setIsOpen(true)}
              onBlur={() => {
                if (typeof onBlur === "function") {
                  onBlur();
                }
              }}
              onKeyDown={handleKeyDown}
              placeholder={placeholder}
              autoComplete="off"
              role="combobox"
              aria-expanded={isOpen}
              aria-autocomplete="list"
              aria-required={required}
              className={`w-full pl-11 pr-10 py-3 rounded-xl border ${hasError
                ? "border-red-500 bg-red-50/50 text-red-900 focus:border-red-500 focus:ring-4 focus:ring-red-100"
                : "border-slate-200 bg-white text-slate-800 focus:border-[#F4A261] focus:ring-4 focus:ring-orange-100"
                } outline-none transition text-sm font-medium`}
            />

            {inputValue && (
              <button
                type="button"
                onMouseDown={e => e.preventDefault()}
                onClick={handleClear}
                aria-label="Limpiar búsqueda de conductor"
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <CloseIcon className="w-4 h-4" />
              </button>
            )}

            {isOpen && (
              <div
                className="absolute z-50 left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden max-h-60 overflow-y-auto divide-y divide-slate-100"
                role="listbox"
              >
                {filteredDrivers.length === 0 ? (
                  <div className="px-4 py-3 text-xs text-slate-500 text-center font-medium">
                    No se encontraron conductores con ese nombre.
                  </div>
                ) : (
                  filteredDrivers.map((driver, idx) => {
                    const dId = String(driver._id || driver.id);
                    const dDoc = getDriverDocument(driver);
                    const dName = getDriverName(driver) || "Conductor sin nombre";
                    const isSelected = String(value) === dId;
                    const isHighlighted = idx === safeHighlight;
                    const busy = typeof isDriverBusy === "function" && isDriverBusy(driver);
                    const isAvailable = !busy && driver.disponible !== false;

                    return (
                      <button
                        key={dId}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        aria-disabled={busy}
                        disabled={busy}
                        onMouseDown={e => e.preventDefault()}
                        onMouseEnter={() => {
                          if (!busy) setHighlightedIndex(idx);
                        }}
                        onClick={() => handleChoose(driver)}
                        className={`w-full text-left px-4 py-2.5 transition flex items-center justify-between gap-3 ${busy
                          ? "bg-slate-50/90 text-slate-400 opacity-60 cursor-not-allowed select-none"
                          : isSelected
                            ? "bg-orange-50/90 text-slate-900 border-l-4 border-l-orange-500 cursor-pointer"
                            : isHighlighted
                              ? "bg-slate-50 text-slate-900 cursor-pointer"
                              : "bg-white hover:bg-slate-50 text-slate-800 cursor-pointer"
                          }`}
                      >
                        <div className="flex flex-col justify-center min-w-0">
                          <span className={`text-[13px] font-bold truncate ${busy ? "text-slate-400" : "text-slate-900"}`}>
                            {dName}
                          </span>
                          <span className="text-[11px] font-medium text-slate-500 truncate mt-0.5">
                            {dDoc ? `Doc: ${dDoc}` : "Sin documento"}
                          </span>
                          {busy && (
                            <span className="text-[11px] font-semibold text-amber-600 mt-0.5">
                              En servicio
                            </span>
                          )}
                        </div>

                        <span className={`text-[11px] px-2 py-0.5 rounded-full font-semibold whitespace-nowrap shrink-0 ${isAvailable ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"
                          }`}>
                          {isAvailable ? "• Disponible" : "• En servicio"}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            )}
          </>
        )}

        {/* Floating Label */}
        {label && (
          readOnly ? (
            <span
              className={`absolute -top-2 left-3 bg-white px-1.5 text-[10px] font-bold uppercase tracking-wider rounded ${hasError ? "text-red-500 font-extrabold" : "text-slate-500"
                }`}
            >
              {label}
            </span>
          ) : (
            <label
              htmlFor={id}
              className={`absolute -top-2 left-3 bg-white px-1.5 text-[10px] font-bold uppercase tracking-wider rounded ${hasError ? "text-red-500 font-extrabold" : "text-slate-500"
                }`}
            >
              {label}
              {required && !readOnly && <span className="text-red-500 ml-1 font-extrabold">*</span>}
            </label>
          )
        )}
      </div>

      {error && (
        <p className="text-xs text-red-500 mt-1 ml-1 font-semibold flex items-center gap-1">
          <svg className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          {error}
        </p>
      )}
    </div>
  );
}

// Client helper functions
function getClientId(client) {
  const id = client?._id ?? client?.id ?? "";
  return typeof id === "object" && id !== null ? String(id._id ?? id) : String(id);
}

function getClientDocument(client) {
  if (!client) return "";
  return client.documento || client.usuario?.documento || client.identificacion || "";
}

function getClientTipoDoc(client) {
  if (!client) return "";
  return client.tipoDocumento || client.usuario?.tipoDocumento || "CC";
}

function ClientSearchField({
  id = "sr-field-clientId",
  label = "CLIENTE",
  value = "",
  selectedClientName = "",
  clients = [],
  isClientBusy,
  onSelectClient,
  onBlur,
  error = "",
  required = false,
  readOnly = false,
  placeholder = "Seleccionar cliente",
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [draftQuery, setDraftQuery] = useState(null);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const containerRef = useRef(null);

  const selectedClient = clients.find(c => getClientId(c) === String(value));
  const resolvedName = getClientName(selectedClient) || selectedClientName || "";
  const inputValue = draftQuery !== null ? draftQuery : resolvedName;

  const normalizedQuery = normalizarTexto(inputValue);
  const searchWords = normalizedQuery.split(/\s+/).filter(Boolean);
  const filteredClients = searchWords.length > 0
    ? clients.filter(c => {
      const searchCorpus = normalizarTexto(
        [
          getClientName(c),
          c?.usuario?.nombre,
          c?.usuario?.apellido,
          c?.usuario?.nombreCompleto,
          c?.nombre,
          c?.apellido,
          c?.nombreCompleto,
          getClientDocument(c),
          getClientEmail(c),
        ]
          .filter(Boolean)
          .join(" ")
      );
      return searchWords.every(word => searchCorpus.includes(word));
    })
    : clients;

  const safeHighlight =
    filteredClients.length > 0
      ? Math.min(highlightedIndex, filteredClients.length - 1)
      : 0;

  useEffect(() => {
    function handleClickOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
        if (!value) {
          setDraftQuery(null);
        } else {
          setDraftQuery(null);
        }
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen, value]);

  const handleChoose = client => {
    if (typeof isClientBusy === "function" && isClientBusy(client)) return;
    const idStr = getClientId(client);
    setDraftQuery(null);
    setIsOpen(false);
    setHighlightedIndex(0);
    onSelectClient(idStr);
  };

  const handleInputChange = e => {
    const nextText = e.target.value;
    setDraftQuery(nextText);
    setIsOpen(true);
    setHighlightedIndex(0);

    if (!nextText.trim()) {
      if (value) {
        onSelectClient("");
      }
      return;
    }

    if (value && normalizarTexto(nextText) !== normalizarTexto(resolvedName)) {
      onSelectClient("");
    }
  };

  const handleClear = () => {
    setDraftQuery("");
    setIsOpen(true);
    setHighlightedIndex(0);
    onSelectClient("");
  };

  const handleKeyDown = e => {
    if (!isOpen && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      setIsOpen(true);
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (filteredClients.length > 0) {
        setHighlightedIndex(prev => (prev + 1) % filteredClients.length);
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (filteredClients.length > 0) {
        setHighlightedIndex(prev =>
          prev <= 0 ? filteredClients.length - 1 : prev - 1
        );
      }
    } else if (e.key === "Enter" && isOpen) {
      e.preventDefault();
      if (filteredClients.length > 0) {
        handleChoose(filteredClients[safeHighlight]);
      }
    } else if (e.key === "Escape") {
      setIsOpen(false);
    }
  };

  const hasError = Boolean(error);

  return (
    <div className="mb-4" ref={containerRef}>
      <div className="relative">
        <div
          className={`absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none transition-colors ${hasError ? "text-red-500" : "text-slate-400"
            }`}
        >
          <UserIcon />
        </div>

        <input
          id={id}
          name="clientId"
          type="text"
          value={inputValue}
          onChange={handleInputChange}
          onFocus={() => setIsOpen(true)}
          onBlur={() => {
            if (typeof onBlur === "function") {
              onBlur();
            }
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          autoComplete="off"
          role="combobox"
          aria-expanded={isOpen}
          aria-autocomplete="list"
          aria-required={required}
          className={`w-full pl-11 pr-10 py-3 rounded-xl border ${hasError
            ? "border-red-500 bg-red-50/50 text-red-900 focus:border-red-500 focus:ring-4 focus:ring-red-100"
            : "border-slate-200 bg-white text-slate-800 focus:border-[#F4A261] focus:ring-4 focus:ring-orange-100"
            } outline-none transition text-sm font-medium`}
        />

        {inputValue && (
          <button
            type="button"
            onMouseDown={e => e.preventDefault()}
            onClick={handleClear}
            aria-label="Limpiar búsqueda de cliente"
            className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        )}

        {isOpen && (
          <div
            role="listbox"
            className="absolute z-50 left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden max-h-60 overflow-y-auto divide-y divide-slate-100"
          >
            {filteredClients.length === 0 ? (
              <div className="px-4 py-3 text-xs text-slate-500 text-center font-medium">
                No se encontraron clientes con ese nombre.
              </div>
            ) : (
              filteredClients.map((client, idx) => {
                const cId = getClientId(client);
                const cName = getClientName(client) || "Cliente sin nombre";
                const cDoc = getClientDocument(client);
                const cTipoDoc = getClientTipoDoc(client);
                const cEmail = getClientEmail(client);
                const isSelected = String(value) === cId;
                const isHighlighted = idx === safeHighlight;
                const busy = typeof isClientBusy === "function" && isClientBusy(client);

                return (
                  <button
                    key={cId}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    aria-disabled={busy}
                    disabled={busy}
                    onMouseDown={e => e.preventDefault()}
                    onMouseEnter={() => {
                      if (!busy) setHighlightedIndex(idx);
                    }}
                    onClick={() => handleChoose(client)}
                    className={`w-full text-left px-4 py-2.5 transition flex items-center justify-between gap-3 ${busy
                      ? "bg-slate-50/90 text-slate-400 opacity-60 cursor-not-allowed select-none"
                      : isSelected
                        ? "bg-orange-50/90 text-slate-900 border-l-4 border-l-orange-500 cursor-pointer"
                        : isHighlighted
                          ? "bg-slate-50 text-slate-900 cursor-pointer"
                          : "bg-white text-slate-800 hover:bg-slate-50 cursor-pointer"
                      }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className={`text-[13px] font-bold truncate ${busy ? "text-slate-400" : "text-slate-900"}`}>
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
                      {busy && (
                        <span className="text-[11px] font-semibold text-amber-600 block mt-0.5">
                          En servicio
                        </span>
                      )}
                    </div>
                    {isSelected && !busy && (
                      <CheckIcon className="w-4 h-4 text-[#F4A261] shrink-0" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        )}

        {label && (
          <label
            htmlFor={id}
            className={`absolute -top-2 left-3 bg-white px-1.5 text-[10px] font-bold uppercase tracking-wider rounded ${hasError ? "text-red-500 font-extrabold" : "text-slate-500"
              }`}
          >
            {label}
            {required && !readOnly && <span className="text-red-500 ml-1 font-extrabold">*</span>}
          </label>
        )}
      </div>

      {error && (
        <p className="text-xs text-red-500 mt-1 ml-1 font-semibold flex items-center gap-1">
          <svg className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          {error}
        </p>
      )}
    </div>
  );
}

function getClientName(client) {
  if (!client) return "";
  if (client.usuario) {
    const fullFromParts = `${client.usuario.nombre || ""} ${client.usuario.apellido || ""}`.trim();
    if (fullFromParts) return fullFromParts;
    if (client.usuario.nombreCompleto) return String(client.usuario.nombreCompleto).trim();
  }
  const topParts = `${client.nombre || ""} ${client.apellido || ""}`.trim();
  if (topParts) return topParts;
  return String(client.nombreCompleto || "").trim();
}

function getClientEmail(client) {
  return (
    client?.usuario?.correo ||
    client?.correo ||
    client?.email ||
    client?.usuario?.email ||
    ""
  );
}

function getDriverName(driver) {
  if (!driver) return "";
  if (driver.usuario) {
    const fullFromParts = `${driver.usuario.nombre || ""} ${driver.usuario.apellido || ""}`.trim();
    if (fullFromParts) return fullFromParts;
    if (driver.usuario.nombreCompleto) return String(driver.usuario.nombreCompleto).trim();
  }
  const topParts = `${driver.nombre || ""} ${driver.apellido || ""}`.trim();
  if (topParts) return topParts;
  return String(driver.nombreCompleto || "").trim();
}

function getVehicleId(vehicle) {
  const id = vehicle?._id ?? vehicle?.id ?? "";
  return typeof id === "object" && id !== null ? String(id._id ?? id) : String(id);
}

function getVehicleClientId(vehicle) {
  const client = vehicle?.cliente;
  if (!client) return "";
  if (typeof client === "object") {
    return String(client._id ?? client.id ?? "");
  }
  return String(client);
}

function getVehicleLabel(vehicle) {
  if (!vehicle) return "";
  return [vehicle.placa, vehicle.marca, vehicle.modelo].filter(Boolean).join(" ");
}

function esSolicitudActiva(req) {
  const statusNorm = normalizarTexto(req?.status || req?.estado).replace(/\s+/g, "_");
  return statusNorm === "en_proceso" || statusNorm === "pendiente";
}

function extractPlacaFromRequest(req) {
  if (!req) return "";
  if (req.vehiclePlaca) return String(req.vehiclePlaca).trim().toUpperCase();
  if (req.vehiculo?.placa) return String(req.vehiculo.placa).trim().toUpperCase();
  const label = String(req.vehicle || "").trim();
  if (!label) return "";
  const firstToken = label.split(/\s+/)[0] || "";
  return /^[A-Za-z0-9]{5,7}$/.test(firstToken) ? firstToken.toUpperCase() : "";
}

function VehicleSelectField({
  id = "sr-field-vehicleId",
  label = "VEHÍCULO",
  value = "",
  vehicles = [],
  isVehicleBusy,
  placeholder = "Selecciona un vehículo",
  onChange,
  onBlur,
  error = "",
  isWarning = false,
  helperText = "",
  disabled = false,
  required = false,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  const selectedVehicle = vehicles.find(v => getVehicleId(v) === String(value));
  const selectedLabel = selectedVehicle ? getVehicleLabel(selectedVehicle) : "";

  useEffect(() => {
    function handleClickOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  const hasError = Boolean(error || isWarning);

  return (
    <div className="mb-4" ref={containerRef}>
      <div className="relative">
        <div
          className={`absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none transition-colors ${hasError ? "text-red-500" : "text-slate-400"
            }`}
        >
          <CarIcon />
        </div>

        <button
          id={id}
          type="button"
          disabled={disabled}
          onClick={() => {
            if (!disabled) setIsOpen(prev => !prev);
          }}
          onBlur={() => {
            if (typeof onBlur === "function") onBlur();
          }}
          aria-expanded={isOpen}
          aria-haspopup="listbox"
          aria-required={required}
          className={`w-full pl-11 pr-9 py-3 rounded-xl border text-left outline-none transition text-sm font-medium truncate ${disabled
            ? "border-slate-200 bg-slate-100/75 text-slate-400 cursor-not-allowed"
            : hasError
              ? "border-red-500 bg-red-50/50 text-red-900 focus:border-red-500 focus:ring-4 focus:ring-red-100 cursor-pointer"
              : "border-slate-200 bg-white text-slate-800 focus:border-[#F4A261] focus:ring-4 focus:ring-orange-100 cursor-pointer"
            }`}
        >
          {selectedLabel || <span className="text-slate-400">{placeholder}</span>}
        </button>

        <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-slate-400">
          <svg
            className={`w-4 h-4 transition-transform ${isOpen ? "rotate-180" : ""}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
          </svg>
        </div>

        {isOpen && !disabled && (
          <div
            role="listbox"
            className="absolute z-50 left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden max-h-60 overflow-y-auto divide-y divide-slate-100"
          >
            {vehicles.length === 0 ? (
              <div className="px-4 py-3 text-xs text-slate-500 text-center font-medium">
                {placeholder}
              </div>
            ) : (
              vehicles.map(vehicle => {
                const vId = getVehicleId(vehicle);
                const vLabel = getVehicleLabel(vehicle) || "Vehículo sin descripción";
                const busy = typeof isVehicleBusy === "function" ? isVehicleBusy(vehicle) : false;
                const isSelected = String(value) === vId;

                return (
                  <button
                    key={vId}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    aria-disabled={busy}
                    disabled={busy}
                    onMouseDown={e => e.preventDefault()}
                    onClick={() => {
                      if (busy) return;
                      onChange(vId);
                      setIsOpen(false);
                    }}
                    className={`w-full text-left px-4 py-2.5 transition flex items-center justify-between gap-3 ${busy
                      ? "bg-slate-50/90 text-slate-400 opacity-60 cursor-not-allowed select-none"
                      : isSelected
                        ? "bg-orange-50/90 text-slate-900 border-l-4 border-l-orange-500 cursor-pointer"
                        : "bg-white hover:bg-slate-50 text-slate-800 cursor-pointer"
                      }`}
                  >
                    <div className="min-w-0">
                      <span
                        className={`text-[13px] font-bold block truncate ${busy ? "text-slate-400" : "text-slate-900"
                          }`}
                      >
                        {vLabel}
                      </span>
                      {busy && (
                        <span className="text-[11px] font-semibold text-amber-600 block mt-0.5">
                          Vehículo en servicio
                        </span>
                      )}
                    </div>
                    {isSelected && !busy && (
                      <CheckIcon className="w-4 h-4 text-[#F4A261] shrink-0" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        )}

        {label && (
          <label
            htmlFor={id}
            className={`absolute -top-2 left-3 bg-white px-1.5 text-[10px] font-bold uppercase tracking-wider rounded ${hasError ? "text-red-500 font-extrabold" : "text-slate-500"
              }`}
          >
            {label}
            {required && <span className="text-red-500 ml-1 font-extrabold">*</span>}
          </label>
        )}
      </div>

      {error && (
        <p className="text-xs text-red-500 mt-1 ml-1 font-semibold flex items-center gap-1">
          <svg className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          {error}
        </p>
      )}

      {!error && helperText && (
        <p className={`text-xs mt-1 ml-1 flex items-center gap-1 font-semibold ${isWarning ? "text-red-600" : "text-slate-400"}`}>
          {isWarning && (
            <svg className="w-3.5 h-3.5 shrink-0 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          )}
          {helperText}
        </p>
      )}
    </div>
  );
}

function esDireccionNoEncontrada(error) {
  return (
    typeof error?.message === "string" &&
    error.message.startsWith("No se encontró la dirección:")
  );
}

// Modal dialog for geocoding errors
function ModalErrorDireccion({ campo, direccion, onClose }) {
  return (
    <div className="mc-modal-overlay" style={{ zIndex: 1300 }}>
      <div className="mc-modal mc-modal--sm" role="alertdialog" aria-modal="true" style={{ maxWidth: 480, width: "calc(100% - 32px)" }}>
        <div className="mc-modal-header">
          <p className="mc-modal-subtitle">Validación de dirección</p>
          <h2 className="mc-modal-title" style={{ color: "#b91c1c", fontFamily: "inherit" }}>Dirección no encontrada</h2>
          <p className="mc-modal-desc">No se encontró la dirección de {campo.toLowerCase()}.</p>
          <div style={{ padding: 14, borderRadius: 12, border: "1px solid #fecaca", backgroundColor: "#fff7f7", color: "#7f1d1d", fontSize: 14, marginTop: 12 }}>
            <p style={{ margin: 0, fontWeight: 600 }}>Dirección ingresada:</p>
            <p style={{ margin: "6px 0 0" }}>{direccion}</p>
          </div>
          <p className="mc-modal-desc" style={{ marginTop: 14 }}>Corrige la dirección antes de registrar la solicitud.</p>
        </div>
        <div className="mc-modal-footer">
          <button type="button" className="mc-btn-primary" onClick={onClose} autoFocus>
            Corregir dirección
          </button>
        </div>
      </div>
    </div>
  );
}

function ModalErrorValidacionDireccion({ campo, onClose }) {
  return (
    <div className="mc-modal-overlay" style={{ zIndex: 1300 }}>
      <div className="mc-modal mc-modal--sm" role="alertdialog" aria-modal="true" style={{ maxWidth: 480, width: "calc(100% - 32px)" }}>
        <div className="mc-modal-header">
          <p className="mc-modal-subtitle">Validación de dirección</p>
          <h2 className="mc-modal-title" style={{ color: "#b91c1c", fontFamily: "inherit" }}>No se pudo validar la dirección</h2>
          <p className="mc-modal-desc">
            No fue posible comprobar el {campo.toLowerCase()}. Puede tratarse de un problema de conexión o del servicio de búsqueda. La solicitud no se ha registrado.
          </p>
        </div>
        <div className="mc-modal-footer">
          <button type="button" className="mc-btn-primary" onClick={onClose} autoFocus>
            Volver al formulario
          </button>
        </div>
      </div>
    </div>
  );
}

// Helpers de validación de seguridad y formato
function contieneCodigo(texto) {
  if (!texto || typeof texto !== "string") return false;
  const str = texto.trim();
  // Etiquetas HTML o scripts
  if (/<\/?[a-z][\s\S]*>/i.test(str)) return true;
  // Llamadas de JavaScript, eventos o manipulaciones
  if (/(javascript:|eval\(|alert\(|console\.|<script|<iframe|<img|<svg|onload=|onerror=|onclick=)/i.test(str)) return true;
  // Declaraciones y sintaxis de programación
  if (/(\bfunction\s*\(|\bconst\s+\w+\s*=|\blet\s+\w+\s*=|\bvar\s+\w+\s*=|\bimport\s+.*from|\bexport\s+|\bclass\s+\w+)/i.test(str)) return true;
  // Inyecciones SQL comunes
  if (/(\bUNION\s+SELECT\b|\bDROP\s+TABLE\b|\bINSERT\s+INTO\b|\bDELETE\s+FROM\b|\bOR\s+1\s*=\s*1\b|--|;\s*DROP|\$where)/i.test(str)) return true;
  // Caracteres típicos de código que no corresponden a texto normal
  if (/[<>{}[\]$`\\]/.test(str)) return true;
  return false;
}

// Permite signos especiales habituales pero bloquea inyecciones de código malicioso
function contieneInyeccionCodigo(texto) {
  if (!texto || typeof texto !== "string") return false;
  const str = texto.trim();
  // Etiquetas HTML o scripts (<tag>, </tag>)
  if (/<\s*\/?\s*[a-zA-Z][\s\S]*>/i.test(str)) return true;
  // Pseudo-protocolos de JS, evaluadores o eventos DOM
  if (/(javascript\s*:|eval\s*\(|alert\s*\(|console\s*\.|<script|<iframe|<img|<svg|onload\s*=|onerror\s*=|onclick\s*=|onmouseover\s*=)/i.test(str)) return true;
  // Declaraciones de programación
  if (/(\bfunction\s*\(|\bconst\s+\w+\s*=|\blet\s+\w+\s*=|\bvar\s+\w+\s*=|\bimport\s+.*from|\bexport\s+|\bclass\s+\w+)/i.test(str)) return true;
  // Inyecciones SQL comunes
  if (/(\bUNION\s+ALL\s+SELECT\b|\bUNION\s+SELECT\b|\bDROP\s+TABLE\b|\bINSERT\s+INTO\b|\bDELETE\s+FROM\b|;\s*DROP\b|;\s*DELETE\b|--|\$where)/i.test(str)) return true;
  return false;
}

function normalizarTexto(texto) {
  return (texto || "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function limpiarDigitos(texto) {
  return String(texto || "").replace(/\D/g, "");
}

const ERROR_ORIGEN_IGUAL_DESTINO =
  "El origen no puede ser igual a la dirección de destino.";
const ERROR_DESTINO_IGUAL_ORIGEN =
  "El destino no puede ser igual a la dirección de origen.";

function normalizarDireccionComparacion(direccion) {
  if (!direccion || typeof direccion !== "string") return "";

  return direccion
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\b(cll|cl)\.?/g, "calle")
    .replace(/\b(cra|kr|kra|cr)\.?/g, "carrera")
    .replace(/\b(avda|av)\.?/g, "avenida")
    .replace(/\b(diag|dg)\.?/g, "diagonal")
    .replace(/\b(transv|trans|tv|tr)\.?/g, "transversal")
    .replace(/\b(nro|num|no)\.?\s*/g, "#")
    .replace(/\s*#\s*/g, "#")
    .replace(/\s*-\s*/g, "-")
    .replace(/\s*,\s*/g, ",")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizarViaPrincipal(direccionNorm) {
  if (!direccionNorm) return "";
  return direccionNorm
    .replace(/(?:,|\s)+(medellin|antioquia|colombia)\b/g, "")
    .replace(/,+$/g, "")
    .trim();
}

function normalizarDireccionParaValidacion(raw = "") {
  let dir = String(raw || "").trim().replace(/\s+/g, " ");
  if (!dir) return "";
  dir = dir.replace(/\s*#\s*/g, " # ");
  dir = dir.replace(/(#\s*\d+[a-zA-Z]+)(\d{1,3})\b/g, "$1-$2");
  dir = dir.replace(/(#\s*\d+[a-zA-Z]?)\s+(\d{1,3})\b/g, "$1-$2");
  return dir.replace(/\s+/g, " ").trim();
}

function sonDireccionesIguales(origen, destino) {
  const normOrigen = normalizarDireccionComparacion(normalizarDireccionParaValidacion(origen));
  const normDestino = normalizarDireccionComparacion(normalizarDireccionParaValidacion(destino));
  if (!normOrigen || !normDestino) return false;
  if (normOrigen === normDestino) return true;

  const baseOrigen = normalizarViaPrincipal(normOrigen);
  const baseDestino = normalizarViaPrincipal(normDestino);
  if (baseOrigen && baseDestino && baseOrigen === baseDestino) return true;

  return false;
}

function sonCoordenadasIguales(coordsA, coordsB) {
  if (!coordsA || !coordsB) return false;
  const latA = Number(coordsA.lat);
  const lngA = Number(coordsA.lng);
  const latB = Number(coordsB.lat);
  const lngB = Number(coordsB.lng);
  if (
    !Number.isFinite(latA) ||
    !Number.isFinite(lngA) ||
    !Number.isFinite(latB) ||
    !Number.isFinite(lngB)
  ) {
    return false;
  }
  // Umbral de ~50 metros para cubrir pequeñas variaciones entre proveedores (ArcGIS / Nominatim)
  return Math.abs(latA - latB) < 0.00045 && Math.abs(lngA - lngB) < 0.00045;
}

export default function ServiceRequestFormModal({
  title,
  description = "",
  request,
  readOnly = false,
  submitLabel,
  onClose,
  onSubmit,
  closeLabel = "Cancelar",
  clients = [],
  drivers = [],
  vehicles = [],
  existingRequests = [],
  onLoadVehicles,
  inline = false
}) {
  // Estado para alternar entre formulario normal y modo Invitado
  const [isGuest, setIsGuest] = useState(Boolean(request?.isGuest));

  // El tipo de documento y documento empiezan vacíos hasta que se seleccione un cliente
  const [form, setForm] = useState(() => {
    const initialClientId = String(
      request?.clientId?._id ?? request?.clientId ?? ""
    );
    let initialTipoDoc = request?.tipoDocumento || "";
    let initialDoc = request?.documento || "";

    if (initialClientId && (!initialTipoDoc || !initialDoc)) {
      const selected = clients.find(c => getClientId(c) === initialClientId);
      if (selected) {
        initialTipoDoc =
          initialTipoDoc ||
          selected.tipoDocumento ||
          selected.usuario?.tipoDocumento ||
          "";
        initialDoc =
          initialDoc ||
          selected.documento ||
          selected.usuario?.documento ||
          "";
      }
    }

    let initialClientName = request?.clientName || request?.client || "";
    if (!initialClientName || /^[0-9a-fA-F]{24}$/.test(initialClientName)) {
      const selected = clients.find(c => getClientId(c) === initialClientId);
      if (selected) {
        initialClientName = getClientName(selected);
      }
    }

    let initialDriverName = request?.driver || "";
    let initialDriverDoc = request?.driverDocument || "";
    const initialDriverId = String(request?.driverId?._id ?? request?.driverId ?? "");
    if (initialDriverId && (!initialDriverName || !initialDriverDoc || /^[0-9a-fA-F]{24}$/.test(initialDriverName))) {
      const selDriver = drivers.find(d => String(d._id || d.id) === initialDriverId);
      if (selDriver) {
        initialDriverName = getDriverName(selDriver);
        initialDriverDoc = getDriverDocument(selDriver);
      }
    }

    let initialVehicleLabel = request?.vehicle || "";
    const initialVehicleId = String(request?.vehicleId?._id ?? request?.vehicleId ?? "");
    if (initialVehicleId && (!initialVehicleLabel || /^[0-9a-fA-F]{24}$/.test(initialVehicleLabel))) {
      const selVeh = vehicles.find(v => String(v._id || v.id) === initialVehicleId);
      if (selVeh) {
        initialVehicleLabel = getVehicleLabel(selVeh);
      }
    }

    return {
      ...request,
      tipoDocumento: initialTipoDoc,
      documento: initialDoc,
      client: initialClientName,
      clientName: initialClientName,
      clientPhone: request?.clientPhone || "",
      driver: initialDriverName,
      driverDocument: initialDriverDoc,
      driverId: initialDriverId,
      vehicle: initialVehicleLabel,
      vehicleId: initialVehicleId,
      vehicleMarca: request?.vehicleMarca || "",
      vehicleModelo: request?.vehicleModelo || "",
      vehiclePlaca: request?.vehiclePlaca || "",
      vehicleAnio: request?.vehicleAnio || "",
      vehicleColor: request?.vehicleColor || "",
      vehicleTipoVehiculo: request?.vehicleTipoVehiculo || ""
    };
  });

  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [geocodeError, setGeocodeError] = useState(null);
  const [geocodeServiceError, setGeocodeServiceError] = useState(null);

  const originValidation = useDireccionRealtimeValidation(form.origin, {
    enabled: !readOnly,
  });
  const destinationValidation = useDireccionRealtimeValidation(
    form.destination,
    { enabled: !readOnly }
  );

  const sameAddressRealtime =
    !readOnly &&
    (sonDireccionesIguales(form.origin, form.destination) ||
      (originValidation.verified &&
        destinationValidation.verified &&
        (sonCoordenadasIguales(
          originValidation.verifiedInfo?.coordenadas,
          destinationValidation.verifiedInfo?.coordenadas
        ) ||
          sonDireccionesIguales(
            originValidation.verifiedInfo?.direccion ||
            originValidation.verifiedInfo?.address,
            destinationValidation.verifiedInfo?.direccion ||
            destinationValidation.verifiedInfo?.address
          ))));

  const [clientVehicles, setClientVehicles] = useState(() => {
    const initialClientId = String(
      request?.clientId?._id ?? request?.clientId ?? ""
    );
    return Array.isArray(vehicles)
      ? vehicles.filter(v => getVehicleClientId(v) === initialClientId)
      : [];
  });

  const [loadingVehicles, setLoadingVehicles] = useState(false);
  const [vehicleLoadError, setVehicleLoadError] = useState("");

  const fieldRefs = useRef({});

  // Recursos actualmente ocupados en solicitudes activas (En Proceso / Pendiente), excluyendo la solicitud actual en edición
  const activeRequests = (existingRequests || []).filter(req => {
    if (!req) return false;
    if (request?.id && String(req.id) === String(request.id)) return false;
    return esSolicitudActiva(req);
  });

  const busyDriverIds = new Set();
  const busyDriverDocs = new Set();
  const busyVehicleIds = new Set();
  const busyVehiclePlacas = new Set();
  const busyClientIds = new Set();

  activeRequests.forEach(req => {
    const dId = String(req.driverId?._id ?? req.driverId ?? "").trim();
    if (dId) busyDriverIds.add(dId);
    const dDoc = String(req.driverDocument || "").trim();
    if (dDoc) busyDriverDocs.add(dDoc);

    const vId = String(req.vehicleId?._id ?? req.vehicleId ?? "").trim();
    if (vId) busyVehicleIds.add(vId);
    const placa = extractPlacaFromRequest(req);
    if (placa) busyVehiclePlacas.add(placa);

    const cId = String(req.clientId?._id ?? req.clientId ?? "").trim();
    if (cId) busyClientIds.add(cId);
  });

  const isDriverBusy = driver => {
    if (!driver) return false;
    const dId = String(driver._id || driver.id || "").trim();
    const dDoc = String(getDriverDocument(driver) || "").trim();
    return (Boolean(dId) && busyDriverIds.has(dId)) || (Boolean(dDoc) && busyDriverDocs.has(dDoc));
  };

  const isVehicleBusy = vehicle => {
    if (!vehicle) return false;
    const vId = getVehicleId(vehicle);
    const placa = String(vehicle.placa || "").trim().toUpperCase();
    return (Boolean(vId) && busyVehicleIds.has(vId)) || (Boolean(placa) && busyVehiclePlacas.has(placa));
  };

  // Un cliente está bloqueado ("En servicio") si tiene un servicio activo y NO tiene ningún otro vehículo libre
  const isClientBusy = client => {
    const cId = getClientId(client);
    if (!cId) return false;
    const ownedVehicles = vehicles.filter(v => getVehicleClientId(v) === cId);
    const hasBusyVehicle = ownedVehicles.some(v => isVehicleBusy(v));
    const clientHasActiveService = busyClientIds.has(cId) || hasBusyVehicle;

    if (!clientHasActiveService) {
      return false;
    }

    const freeVehiclesCount = ownedVehicles.filter(v => !isVehicleBusy(v)).length;
    return freeVehiclesCount === 0;
  };

  // Load client vehicles when client changes
  useEffect(() => {
    let cancelado = false;

    async function cargarVehiculosDelCliente() {
      const clientId = String(form.clientId?._id ?? form.clientId ?? "");

      if (!clientId) {
        setClientVehicles([]);
        setLoadingVehicles(false);
        setVehicleLoadError("");
        return;
      }

      if (typeof onLoadVehicles !== "function") {
        setClientVehicles(
          vehicles.filter(v => getVehicleClientId(v) === clientId)
        );
        setLoadingVehicles(false);
        setVehicleLoadError("");
        return;
      }

      setLoadingVehicles(true);
      setVehicleLoadError("");

      try {
        const result = await onLoadVehicles(clientId);
        if (cancelado) return;
        const lista = Array.isArray(result) ? result : [];
        setClientVehicles(
          lista.filter(v => {
            const relId = getVehicleClientId(v);
            return !relId || relId === clientId;
          })
        );
      } catch (err) {
        if (!cancelado) {
          setClientVehicles([]);
          setVehicleLoadError("No se pudieron cargar los vehículos de este cliente.");
          console.error("Error cargando vehículos del cliente:", err);
        }
      } finally {
        if (!cancelado) {
          setLoadingVehicles(false);
        }
      }
    }

    void cargarVehiculosDelCliente();

    return () => {
      cancelado = true;
    };
  }, [form.clientId, onLoadVehicles, vehicles]);

  // Autocompletado y búsqueda en tiempo real de clientes existentes por documento
  const [docSuggestions, setDocSuggestions] = useState([]);
  const [showDocSuggestions, setShowDocSuggestions] = useState(false);
  const [matchedClient, setMatchedClient] = useState(() => {
    const initClientId = String(
      request?.clientId?._id ?? request?.clientId ?? ""
    );
    if (initClientId && Array.isArray(clients)) {
      return clients.find(c => getClientId(c) === initClientId) || null;
    }
    return null;
  });
  const [guestClientVehicles, setGuestClientVehicles] = useState([]);
  const docSearchRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(e) {
      if (docSearchRef.current && !docSearchRef.current.contains(e.target)) {
        setShowDocSuggestions(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Limpia y resetea todos los campos al alternar entre modo normal e invitado
  const cambiarModoInvitado = nuevoModo => {
    setIsGuest(nuevoModo);
    setForm({
      id: "",
      code: "",
      clientId: "",
      client: "",
      clientName: "",
      clientEmail: "",
      clientPhone: "",
      tipoDocumento: "",
      documento: "",
      driverId: "",
      driver: "",
      vehicleId: "",
      vehicle: "",
      vehicleMarca: "",
      vehicleModelo: "",
      vehiclePlaca: "",
      vehicleAnio: "",
      vehicleColor: "",
      vehicleTipoVehiculo: "",
      serviceType: "Transporte Ejecutivo",
      priority: "Media",
      description: "",
      origin: "",
      destination: "",
      isGuest: nuevoModo
    });
    setErrors({});
    setMatchedClient(null);
    setDocSuggestions([]);
    setShowDocSuggestions(false);
    setGuestClientVehicles([]);
    setClientVehicles([]);
    setVehicleLoadError("");
  };

  const applyExistingVehicle = veh => {
    setForm(current => ({
      ...current,
      vehicleId: getVehicleId(veh),
      vehicleMarca: veh.marca || current.vehicleMarca || "",
      vehicleModelo: veh.modelo || current.vehicleModelo || "",
      vehiclePlaca: (veh.placa || current.vehiclePlaca || "").toUpperCase(),
      vehicleAnio: veh.anio || current.vehicleAnio || "",
      vehicleColor: veh.color || current.vehicleColor || "",
      vehicleTipoVehiculo: veh.tipoVehiculo || current.vehicleTipoVehiculo || ""
    }));
    setErrors(current => ({
      ...current,
      vehicleMarca: "",
      vehicleModelo: "",
      vehiclePlaca: ""
    }));
  };

  const applySelectedClient = async client => {
    const clientId = getClientId(client);
    const clientDoc = client.documento || client.usuario?.documento || "";
    const clientTipoDoc =
      client.tipoDocumento || client.usuario?.tipoDocumento || form.tipoDocumento || "CC";
    const clientName = getClientName(client);
    const clientEmail = getClientEmail(client);
    const clientPhone = client.telefono || client.usuario?.telefono || "";

    setForm(current => ({
      ...current,
      clientId,
      tipoDocumento: clientTipoDoc,
      documento: clientDoc,
      clientName,
      client: clientName,
      clientEmail,
      clientPhone
    }));

    setMatchedClient(client);
    setShowDocSuggestions(false);
    setErrors(current => ({
      ...current,
      tipoDocumento: "",
      documento: "",
      clientName: "",
      clientEmail: "",
      clientPhone: ""
    }));

    if (clientId) {
      if (typeof onLoadVehicles === "function") {
        try {
          const vehs = await onLoadVehicles(clientId);
          const lista = Array.isArray(vehs) ? vehs : [];
          setGuestClientVehicles(lista);
          if (lista.length === 1 && !form.vehiclePlaca) {
            applyExistingVehicle(lista[0]);
          }
        } catch (err) {
          console.warn("No se pudieron cargar vehículos del cliente existente:", err);
        }
      } else if (Array.isArray(vehicles)) {
        const lista = vehicles.filter(v => getVehicleClientId(v) === clientId);
        setGuestClientVehicles(lista);
        if (lista.length === 1 && !form.vehiclePlaca) {
          applyExistingVehicle(lista[0]);
        }
      }
    }
  };

  const validarCampoEnTiempoReal = (field, rawValue, nextForm = form) => {
    const value = rawValue ?? "";
    const trimmed = String(value).trim();

    if (field !== "description" && contieneCodigo(String(value))) {
      return "No se permite ingresar código en este campo.";
    }

    if (field === "tipoDocumento") {
      if (isGuest) {
        if (!trimmed) return "Selecciona o ingresa el tipo de documento.";
        if (matchedClient) {
          const tipoDocExistente =
            matchedClient.tipoDocumento || matchedClient.usuario?.tipoDocumento;
          if (tipoDocExistente && trimmed !== tipoDocExistente) {
            return `El tipo de documento debe ser ${tipoDocExistente} para este cliente.`;
          }
        }
      }
      return "";
    }

    if (field === "documento") {
      if (isGuest) {
        if (!trimmed) return "El documento es obligatorio.";
        if (/[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ]/.test(value)) {
          return "No se permiten letras en este campo (solo números).";
        }
        if (/[^0-9]/.test(trimmed)) {
          return "No se admiten signos especiales en este campo.";
        }
        if (trimmed.length < 6 || trimmed.length > 10) {
          return "El documento debe tener entre 6 y 10 números.";
        }
      }
      return "";
    }

    if (field === "clientName") {
      if (isGuest) {
        if (!trimmed) return "El nombre del cliente es obligatorio.";
        if (/[0-9]/.test(value)) {
          return "No se permiten números en este campo (solo letras).";
        }
        if (/[^a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]/.test(value)) {
          return "No se admiten signos especiales en este campo.";
        }
        if (trimmed.length < 5) {
          return "El nombre completo debe tener mínimo 5 caracteres.";
        }
        if (trimmed.length > 45) {
          return "El nombre completo no puede superar los 45 caracteres.";
        }
        if (matchedClient) {
          const nombreExistente = getClientName(matchedClient);
          if (normalizarTexto(value) !== normalizarTexto(nombreExistente)) {
            return `Este documento ya pertenece a ${nombreExistente}. Los datos deben coincidir.`;
          }
        }
      }
      return "";
    }

    if (field === "clientPhone") {
      if (isGuest) {
        if (!trimmed) return "El teléfono del cliente es obligatorio.";
        if (/[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ]/.test(value)) {
          return "No se permiten letras en este campo (solo números).";
        }
        if (/[^0-9]/.test(value)) {
          return "No se admiten signos especiales en este campo.";
        }
        if (trimmed.length !== 10) {
          return "El teléfono debe tener exactamente 10 números.";
        }
        if (matchedClient) {
          const telExistente = limpiarDigitos(
            matchedClient.telefono || matchedClient.usuario?.telefono
          );
          if (telExistente && limpiarDigitos(value) !== telExistente) {
            return "El teléfono no coincide con el registrado para este documento.";
          }
        } else {
          const formPhone = limpiarDigitos(value);
          const formDoc = String(nextForm.documento || "").trim();
          const clientePorTel = clients.find(c => {
            const t = limpiarDigitos(c.telefono || c.usuario?.telefono);
            return t && t === formPhone;
          });
          if (clientePorTel) {
            const docExistente = String(
              clientePorTel.documento || clientePorTel.usuario?.documento || ""
            ).trim();
            if (formDoc && docExistente && formDoc.toLowerCase() !== docExistente.toLowerCase()) {
              return `Este teléfono ya pertenece a otro cliente registrado con documento ${docExistente}.`;
            }
          }
        }
      }
      return "";
    }

    if (field === "clientEmail") {
      if (!trimmed) return "El correo del cliente es obligatorio.";
      if (/[^a-zA-Z0-9@._+-]/.test(trimmed)) {
        return "El correo contiene caracteres especiales no válidos.";
      }
      const emailRegex = isGuest
        ? /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/
        : /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(trimmed)) {
        return "Ingresa un correo electrónico válido.";
      }
      if (isGuest) {
        const lowerEmail = trimmed.toLowerCase();
        if (matchedClient) {
          const emailExistente = getClientEmail(matchedClient).trim().toLowerCase();
          if (emailExistente && lowerEmail !== emailExistente) {
            return `El correo no coincide con el del cliente registrado (${emailExistente}).`;
          }
        } else {
          const formDoc = String(nextForm.documento || "").trim();
          const clientePorEmail = clients.find(c => {
            const em = getClientEmail(c).trim().toLowerCase();
            return em && em === lowerEmail;
          });
          if (clientePorEmail) {
            const docExistente = String(
              clientePorEmail.documento || clientePorEmail.usuario?.documento || ""
            ).trim();
            if (formDoc && docExistente && formDoc.toLowerCase() !== docExistente.toLowerCase()) {
              return `Este correo ya pertenece a otro cliente registrado con documento ${docExistente}.`;
            }
          }
        }
      }
      return "";
    }

    if (field === "clientId") {
      if (!isGuest && !trimmed) {
        return "Selecciona un cliente.";
      }
      return "";
    }

    if (field === "vehicleId") {
      if (!isGuest) {
        if (!trimmed) {
          if (!nextForm.clientId) return "Selecciona primero un cliente.";
          if (clientHasNoVehicles) {
            return "El cliente seleccionado no tiene vehículos para asignar.";
          }
          return "Selecciona un vehículo.";
        }
        const matchedVehicle = clientVehicles.find(
          v => getVehicleId(v) === String(trimmed)
        );
        if (!matchedVehicle) {
          return "Selecciona un vehículo válido para el cliente.";
        }
        if (isVehicleBusy(matchedVehicle)) {
          return "Este vehículo se encuentra actualmente en servicio.";
        }
      }
      return "";
    }

    if (field === "driverId") {
      if (!trimmed) return "Selecciona un conductor.";
      const conductor = drivers.find(d => String(d._id || d.id) === String(trimmed));
      if (!conductor) return "Selecciona un conductor válido.";
      if (isDriverBusy(conductor)) {
        return "Este conductor ya se encuentra asignado a un servicio en proceso.";
      }
      if (conductor.disponible !== true) {
        return "El conductor seleccionado no está disponible.";
      }
      return "";
    }

    if (field === "vehicleTipoVehiculo") {
      if (isGuest && trimmed) {
        if (trimmed.length < 2 || trimmed.length > 40) {
          return "El tipo de vehículo debe tener entre 2 y 40 caracteres.";
        }
        if (!/^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s/-]+$/.test(trimmed)) {
          return "El tipo de vehículo solo debe contener letras.";
        }
      }
      return "";
    }

    if (field === "vehicleMarca") {
      if (isGuest) {
        if (!trimmed) return "La marca del vehículo es obligatoria.";
        if (trimmed.length < 2 || trimmed.length > 50) {
          return "La marca debe tener entre 2 y 50 caracteres.";
        }
      }
      return "";
    }

    if (field === "vehicleModelo") {
      if (isGuest) {
        if (!nextForm.vehicleMarca || !nextForm.vehicleMarca.trim()) {
          return trimmed
            ? "Primero debes seleccionar la marca del vehículo."
            : "El modelo del vehículo es obligatorio.";
        }
        if (!trimmed) return "El modelo del vehículo es obligatorio.";
        if (trimmed.length < 2 || trimmed.length > 60) {
          return "El modelo debe tener entre 2 y 60 caracteres.";
        }
      }
      return "";
    }

    if (field === "vehiclePlaca") {
      if (isGuest) {
        if (!trimmed) return "La placa del vehículo es obligatoria.";
        const placaUpper = trimmed.toUpperCase();
        if (!VEHICLE_PLACA_REGEX.test(placaUpper)) {
          return "La placa debe estar en mayúsculas con formato ABC123.";
        }
        if (busyVehiclePlacas.has(placaUpper)) {
          return "Este vehículo se encuentra actualmente en servicio.";
        }
        const vehExistente = vehicles.find(
          v => (v.placa || "").trim().toUpperCase() === placaUpper
        );
        if (vehExistente) {
          const ownerId = getVehicleClientId(vehExistente);
          const currentClientId = String(
            nextForm.clientId || getClientId(matchedClient) || ""
          );
          if (ownerId && (!currentClientId || ownerId !== currentClientId)) {
            const dueno = clients.find(c => getClientId(c) === ownerId);
            const nombreDueno = dueno
              ? getClientName(dueno)
              : "otro cliente registrado";
            return `Esta placa ya está asociada a ${nombreDueno} y no puede ser utilizada por otro cliente.`;
          }
        }
      }
      return "";
    }

    if (field === "vehicleAnio") {
      if (isGuest && trimmed) {
        if (!/^\d{4}$/.test(trimmed)) {
          return "El año debe tener exactamente 4 dígitos numéricos.";
        }
        const anioNum = Number(trimmed);
        const maxAnio = new Date().getFullYear() + 1;
        if (anioNum < 1980 || anioNum > maxAnio) {
          return `El año debe estar entre 1980 y ${maxAnio}.`;
        }
      }
      return "";
    }

    if (field === "vehicleColor") {
      if (isGuest && trimmed) {
        if (trimmed.length < 3 || trimmed.length > 40) {
          return "El color debe tener entre 3 y 40 caracteres.";
        }
        if (!/^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s/,-]+$/.test(trimmed)) {
          return "El color solo debe contener letras (ej. Negro, Blanco).";
        }
      }
      return "";
    }

    if (field === "description") {
      if (trimmed) {
        if (contieneInyeccionCodigo(String(value))) {
          return "No se permite ingresar código o scripts en la descripción.";
        }
        if (trimmed.length > 500) {
          return "No superes los 500 caracteres.";
        }
      }
      return "";
    }

    if (field === "origin" || field === "destination") {
      if (!trimmed) {
        return field === "origin"
          ? "El origen es obligatorio."
          : "El destino es obligatorio.";
      }
      const normalizedAddress = normalizarDireccionColombiana(value);
      const check = validarSintaxisDireccion(normalizedAddress, { required: true });
      if (!check.isValid) {
        return check.error;
      }
      const otherValue =
        field === "origin" ? nextForm.destination : nextForm.origin;
      if (sonDireccionesIguales(normalizedAddress, normalizarDireccionColombiana(otherValue))) {
        return field === "origin"
          ? ERROR_ORIGEN_IGUAL_DESTINO
          : ERROR_DESTINO_IGUAL_ORIGEN;
      }
      return "";
    }

    return "";
  };

  const handleFieldBlur = field => () => {
    if (readOnly) return;
    const liveError = validarCampoEnTiempoReal(field, form[field], form);
    setErrors(current => ({
      ...current,
      [field]: liveError
    }));
  };

  const handleGuestDocumentChange = e => {
    const query = String(e.target.value || "").slice(0, 10);
    const nextForm = {
      ...form,
      documento: query
    };
    setForm(current => ({
      ...current,
      documento: query
    }));

    const docError = validarCampoEnTiempoReal("documento", query, nextForm);

    setErrors(current => ({
      ...current,
      documento: docError
    }));

    const trimmed = query.trim();
    if (!/^\d+$/.test(trimmed)) {
      setDocSuggestions([]);
      setShowDocSuggestions(false);
      return;
    }
    if (trimmed.length >= 2) {
      const matches = clients.filter(c => {
        const doc = String(c.documento || c.usuario?.documento || "").toLowerCase();
        const numOnly = doc.replace(/\D/g, "");
        const queryOnly = trimmed.toLowerCase().replace(/\D/g, "");
        return (
          doc.includes(trimmed.toLowerCase()) ||
          (queryOnly && numOnly.includes(queryOnly))
        );
      });

      setDocSuggestions(matches);
      setShowDocSuggestions(matches.length > 0);

      const exact = matches.find(c => {
        const doc = String(c.documento || c.usuario?.documento || "").trim();
        return doc.toLowerCase() === trimmed.toLowerCase();
      });

      if (exact) {
        void applySelectedClient(exact);
      } else if (
        matchedClient &&
        trimmed !== String(matchedClient.documento || matchedClient.usuario?.documento || "").trim()
      ) {
        setMatchedClient(null);
        setForm(current => ({ ...current, clientId: "" }));
        setGuestClientVehicles([]);
      }
    } else {
      setDocSuggestions([]);
      setShowDocSuggestions(false);
      if (matchedClient) {
        setMatchedClient(null);
        setForm(current => ({ ...current, clientId: "" }));
        setGuestClientVehicles([]);
      }
    }
  };

  const updateField = (field, { uppercase = false } = {}) => event => {
    let raw = event.target.value;
    if (isGuest && field === "clientPhone") {
      raw = String(raw || "").slice(0, 10);
    } else if (isGuest && field === "clientName") {
      raw = String(raw || "").slice(0, 45);
    }
    const value = uppercase ? raw.toUpperCase() : raw;
    const nextForm = {
      ...form,
      [field]: value
    };

    setForm(current => ({
      ...current,
      [field]: value
    }));

    const liveError = validarCampoEnTiempoReal(field, value, nextForm);

    if (field === "origin" || field === "destination") {
      const otherField = field === "origin" ? "destination" : "origin";
      const otherErrorMsg =
        otherField === "origin"
          ? ERROR_ORIGEN_IGUAL_DESTINO
          : ERROR_DESTINO_IGUAL_ORIGEN;
      const otherValue = nextForm[otherField];
      const areSame = sonDireccionesIguales(nextForm.origin, nextForm.destination);

      setErrors(current => {
        const nextErrors = {
          ...current,
          [field]: liveError
        };
        if (areSame && otherValue?.trim()) {
          nextErrors[otherField] = otherErrorMsg;
        } else if (current[otherField] === otherErrorMsg) {
          nextErrors[otherField] = validarCampoEnTiempoReal(
            otherField,
            otherValue,
            nextForm
          );
        }
        return nextErrors;
      });
      return;
    }

    setErrors(current => ({
      ...current,
      [field]: liveError
    }));
  };

  // Handlers de Datos Básicos del Vehículo en modo Invitado (idénticos al módulo Vehículo)
  const isKnownVehicleBrand = Object.keys(VEHICLE_BRANDS_MODELS).includes(form.vehicleMarca);
  const currentVehicleModels = isKnownVehicleBrand
    ? VEHICLE_BRANDS_MODELS[form.vehicleMarca]
    : [];

  const handleGuestVehicleFieldValue = (field, val) => {
    const nextForm = { ...form, [field]: val };
    setForm(current => ({ ...current, [field]: val }));
    setErrors(current => ({
      ...current,
      [field]: validarCampoEnTiempoReal(field, val, nextForm),
    }));
  };

  const handleGuestVehicleMarcaChange = newMarca => {
    const allowedModels = VEHICLE_BRANDS_MODELS[newMarca] || [];
    const shouldResetModel =
      form.vehicleModelo &&
      allowedModels.length > 0 &&
      !allowedModels.includes(form.vehicleModelo);
    const nextModelo = shouldResetModel ? "" : form.vehicleModelo;
    const nextForm = {
      ...form,
      vehicleMarca: newMarca,
      vehicleModelo: nextModelo,
    };
    setForm(current => ({
      ...current,
      vehicleMarca: newMarca,
      vehicleModelo: nextModelo,
    }));
    setErrors(current => ({
      ...current,
      vehicleMarca: validarCampoEnTiempoReal("vehicleMarca", newMarca, nextForm),
      vehicleModelo: nextModelo
        ? validarCampoEnTiempoReal("vehicleModelo", nextModelo, nextForm)
        : "",
    }));
  };

  const handleGuestVehiclePlacaChange = e => {
    const val = e.target.value.replace(/[\s-]/g, "").toUpperCase().slice(0, 6);
    handleGuestVehicleFieldValue("vehiclePlaca", val);
  };

  const handleGuestVehicleAnioChange = e => {
    const val = e.target.value.replace(/[^\d]/g, "").slice(0, 4);
    handleGuestVehicleFieldValue("vehicleAnio", val);
  };

  // Auto-fill Tipo de documento y Documento al seleccionar cliente
  const handleSelectClient = clientId => {
    const selected = clients.find(c => getClientId(c) === String(clientId));
    const clientTipoDoc =
      selected?.tipoDocumento ||
      selected?.usuario?.tipoDocumento ||
      "";
    const clientDoc =
      selected?.documento ||
      selected?.usuario?.documento ||
      "";
    const nextEmail = getClientEmail(selected);

    const nextForm = {
      ...form,
      clientId,
      client: getClientName(selected),
      clientEmail: nextEmail,
      tipoDocumento: clientId ? (clientTipoDoc || "") : "",
      documento: clientId ? (clientDoc || "") : "",
      vehicleId: "",
      vehicle: ""
    };

    setForm(current => ({
      ...current,
      ...nextForm
    }));

    setClientVehicles([]);
    setVehicleLoadError("");

    setErrors(current => ({
      ...current,
      clientId: clientId ? "" : "Selecciona un cliente.",
      clientEmail: clientId ? validarCampoEnTiempoReal("clientEmail", nextEmail, nextForm) : "",
      vehicleId: ""
    }));
  };

  const handleSelectVehicle = vehicleId => {
    const selected = clientVehicles.find(v => getVehicleId(v) === String(vehicleId));
    const nextForm = {
      ...form,
      vehicleId,
      vehicle: getVehicleLabel(selected)
    };
    setForm(current => ({
      ...current,
      vehicleId,
      vehicle: getVehicleLabel(selected)
    }));
    setErrors(current => ({
      ...current,
      vehicleId: validarCampoEnTiempoReal("vehicleId", vehicleId, nextForm)
    }));
  };

  const handleSelectDriver = driverId => {
    const selected = drivers.find(d => String(d._id || d.id) === String(driverId));
    const nextForm = {
      ...form,
      driverId,
      driver: getDriverName(selected),
      driverDocument: getDriverDocument(selected)
    };
    setForm(current => ({
      ...current,
      driverId,
      driver: getDriverName(selected),
      driverDocument: getDriverDocument(selected)
    }));
    setErrors(current => ({
      ...current,
      driverId: validarCampoEnTiempoReal("driverId", driverId, nextForm)
    }));
  };

  const enfocarCampo = campo => {
    requestAnimationFrame(() => {
      const contenedor = fieldRefs.current[campo];
      if (!contenedor) return;
      const control = contenedor.matches?.("input, select, textarea, button")
        ? contenedor
        : contenedor.querySelector?.("input, select, textarea, button");
      if (control) {
        control.scrollIntoView({ behavior: "smooth", block: "center" });
        control.focus({ preventScroll: true });
      }
    });
  };

  const validarFormulario = () => {
    const siguientesErrores = {};

    if (isGuest) {
      // 1. Tipo de documento
      if (!form.tipoDocumento?.trim()) {
        siguientesErrores.tipoDocumento = "Selecciona o ingresa el tipo de documento.";
      }

      // 2. Documento (solo números, sin letras, sin código ni signos especiales)
      if (!form.documento?.trim()) {
        siguientesErrores.documento = "El documento es obligatorio.";
      } else if (contieneCodigo(form.documento)) {
        siguientesErrores.documento = "No se permite ingresar código en este campo.";
      } else if (/[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ]/.test(form.documento)) {
        siguientesErrores.documento = "No se permiten letras en este campo (solo números).";
      } else if (/[^0-9]/.test(form.documento.trim())) {
        siguientesErrores.documento = "No se admiten signos especiales en este campo.";
      }

      // 3. Nombre completo (solo letras y espacios, sin números, sin código ni signos)
      if (!form.clientName?.trim()) {
        siguientesErrores.clientName = "El nombre del cliente es obligatorio.";
      } else if (contieneCodigo(form.clientName)) {
        siguientesErrores.clientName = "No se permite ingresar código en este campo.";
      } else if (/[0-9]/.test(form.clientName)) {
        siguientesErrores.clientName = "No se permiten números en este campo (solo letras).";
      } else if (/[^a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]/.test(form.clientName.trim())) {
        siguientesErrores.clientName = "No se admiten signos especiales en este campo.";
      }

      // 4. Correo del cliente (permite formato estándar de correo, sin código)
      if (!form.clientEmail?.trim()) {
        siguientesErrores.clientEmail = "El correo del cliente es obligatorio.";
      } else if (contieneCodigo(form.clientEmail)) {
        siguientesErrores.clientEmail = "No se permite ingresar código en este campo.";
      } else if (/[^a-zA-Z0-9@._+-]/.test(form.clientEmail.trim())) {
        siguientesErrores.clientEmail = "El correo contiene caracteres especiales no válidos.";
      } else if (!/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(form.clientEmail.trim())) {
        siguientesErrores.clientEmail = "Ingresa un correo electrónico válido.";
      }

      // 5. Teléfono (solo números, sin letras, sin código ni signos)
      if (!form.clientPhone?.trim()) {
        siguientesErrores.clientPhone = "El teléfono del cliente es obligatorio.";
      } else if (contieneCodigo(form.clientPhone)) {
        siguientesErrores.clientPhone = "No se permite ingresar código en este campo.";
      } else if (/[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ]/.test(form.clientPhone)) {
        siguientesErrores.clientPhone = "No se permiten letras en este campo (solo números).";
      } else if (/[^0-9]/.test(form.clientPhone.trim())) {
        siguientesErrores.clientPhone = "No se admiten signos especiales en este campo.";
      } else if (form.clientPhone.trim().length < 7 || form.clientPhone.trim().length > 15) {
        siguientesErrores.clientPhone = "El teléfono debe tener entre 7 y 15 números.";
      }

      // 6. REGLA: Coherencia estricta con datos de clientes existentes en la base de datos
      const formDoc = form.documento?.trim();
      const formEmail = form.clientEmail?.trim().toLowerCase();
      const formPhone = limpiarDigitos(form.clientPhone);

      // A) Si el documento coincide con un cliente existente
      if (formDoc) {
        const clientePorDoc = clients.find(c => {
          const d = String(c.documento || c.usuario?.documento || "").trim();
          return d && d.toLowerCase() === formDoc.toLowerCase();
        });

        if (clientePorDoc) {
          const nombreExistente = getClientName(clientePorDoc);
          const emailExistente = getClientEmail(clientePorDoc).trim().toLowerCase();
          const telExistente = limpiarDigitos(clientePorDoc.telefono || clientePorDoc.usuario?.telefono);
          const tipoDocExistente = clientePorDoc.tipoDocumento || clientePorDoc.usuario?.tipoDocumento;

          if (form.clientName?.trim() && normalizarTexto(form.clientName) !== normalizarTexto(nombreExistente)) {
            siguientesErrores.clientName = `Este documento ya pertenece a ${nombreExistente}. Los datos deben coincidir.`;
          }

          if (formEmail && emailExistente && formEmail !== emailExistente) {
            siguientesErrores.clientEmail = `El correo no coincide con el registrado para este documento (${emailExistente}).`;
          }

          if (formPhone && telExistente && formPhone !== telExistente) {
            siguientesErrores.clientPhone = "El teléfono no coincide con el registrado para este documento.";
          }

          if (tipoDocExistente && form.tipoDocumento && form.tipoDocumento !== tipoDocExistente) {
            siguientesErrores.tipoDocumento = `El tipo de documento debe ser ${tipoDocExistente} para este cliente.`;
          }
        }
      }

      // B) Si el correo coincide con un cliente existente pero con otro documento
      if (formEmail) {
        const clientePorEmail = clients.find(c => {
          const em = getClientEmail(c).trim().toLowerCase();
          return em && em === formEmail;
        });

        if (clientePorEmail) {
          const docExistente = String(clientePorEmail.documento || clientePorEmail.usuario?.documento || "").trim();
          if (formDoc && docExistente && formDoc.toLowerCase() !== docExistente.toLowerCase()) {
            siguientesErrores.documento = `Este correo ya está asociado al documento ${docExistente}. Los datos deben coincidir.`;
            siguientesErrores.clientEmail = `Este correo ya pertenece a otro cliente registrado con documento ${docExistente}.`;
          }
        }
      }

      // C) Si el teléfono coincide con otro cliente existente
      if (formPhone && formPhone.length >= 7) {
        const clientePorTel = clients.find(c => {
          const t = limpiarDigitos(c.telefono || c.usuario?.telefono);
          return t && t === formPhone;
        });

        if (clientePorTel) {
          const docExistente = String(clientePorTel.documento || clientePorTel.usuario?.documento || "").trim();
          if (formDoc && docExistente && formDoc.toLowerCase() !== docExistente.toLowerCase()) {
            siguientesErrores.clientPhone = `Este teléfono ya pertenece a otro cliente registrado con documento ${docExistente}.`;
          }
        }
      }

      // 7. Marca del vehículo (idéntico al módulo Vehículo)
      const marcaErr = validarCampoEnTiempoReal("vehicleMarca", form.vehicleMarca, form);
      if (marcaErr) siguientesErrores.vehicleMarca = marcaErr;

      // 8. Modelo del vehículo (idéntico al módulo Vehículo)
      const modeloErr = validarCampoEnTiempoReal("vehicleModelo", form.vehicleModelo, form);
      if (modeloErr) siguientesErrores.vehicleModelo = modeloErr;

      // 9. Placa del vehículo (formato RUNT ABC123 + verificación de propietario y servicio activo)
      const placaErr = validarCampoEnTiempoReal("vehiclePlaca", form.vehiclePlaca, form);
      if (placaErr) siguientesErrores.vehiclePlaca = placaErr;

      // 10. Año (4 dígitos entre 1980 y año actual + 1)
      const anioErr = validarCampoEnTiempoReal("vehicleAnio", form.vehicleAnio, form);
      if (anioErr) siguientesErrores.vehicleAnio = anioErr;

      // 11. Color (solo letras y separadores válidos)
      const colorErr = validarCampoEnTiempoReal("vehicleColor", form.vehicleColor, form);
      if (colorErr) siguientesErrores.vehicleColor = colorErr;

      // 12. Tipo de vehículo
      const tipoVehErr = validarCampoEnTiempoReal("vehicleTipoVehiculo", form.vehicleTipoVehiculo, form);
      if (tipoVehErr) siguientesErrores.vehicleTipoVehiculo = tipoVehErr;
    } else {
      // Validaciones formulario estándar
      if (!form.clientId) {
        siguientesErrores.clientId = "Selecciona un cliente.";
      }

      if (!form.clientEmail?.trim()) {
        siguientesErrores.clientEmail = "El correo del cliente es obligatorio.";
      } else if (contieneCodigo(form.clientEmail)) {
        siguientesErrores.clientEmail = "No se permite ingresar código en este campo.";
      } else if (/[^a-zA-Z0-9@._+-]/.test(form.clientEmail.trim())) {
        siguientesErrores.clientEmail = "El correo contiene caracteres especiales no válidos.";
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.clientEmail.trim())) {
        siguientesErrores.clientEmail = "Ingresa un correo electrónico válido.";
      }

      if (!form.vehicleId) {
        if (clientHasNoVehicles) {
          siguientesErrores.vehicleId = "El cliente seleccionado no tiene vehículos para asignar.";
        } else if (!form.clientId) {
          siguientesErrores.vehicleId = "Selecciona primero un cliente.";
        } else {
          siguientesErrores.vehicleId = "Selecciona un vehículo.";
        }
      } else {
        const matchedVehicle = clientVehicles.find(
          v => getVehicleId(v) === String(form.vehicleId)
        );
        if (!matchedVehicle) {
          siguientesErrores.vehicleId = "Selecciona un vehículo válido para el cliente.";
        } else if (isVehicleBusy(matchedVehicle)) {
          siguientesErrores.vehicleId = "Este vehículo se encuentra actualmente en servicio.";
        }
      }
    }

    // Conductor asignado (obligatorio en ambos modos)
    if (!form.driverId) {
      siguientesErrores.driverId = "Selecciona un conductor.";
    } else {
      const conductor = drivers.find(d => String(d._id) === String(form.driverId));
      if (!conductor) {
        siguientesErrores.driverId = "Selecciona un conductor válido.";
      } else if (isDriverBusy(conductor)) {
        siguientesErrores.driverId = "Este conductor ya se encuentra asignado a un servicio en proceso.";
      } else if (conductor.disponible !== true) {
        siguientesErrores.driverId = "El conductor seleccionado no está disponible.";
      }
    }

    // Descripción: TOTALMENTE OPCIONAL (sin mínimo de caracteres, admite signos especiales, bloquea inyecciones de código)
    if (form.description?.trim()) {
      if (contieneInyeccionCodigo(form.description)) {
        siguientesErrores.description = "No se permite ingresar código o scripts en la descripción.";
      } else if (form.description.trim().length > 500) {
        siguientesErrores.description = "No superes los 500 caracteres.";
      }
    }

    // Origen (obligatorio + validación sintáctica vial colombiana)
    if (!form.origin?.trim()) {
      siguientesErrores.origin = "El origen es obligatorio.";
    } else if (contieneCodigo(form.origin)) {
      siguientesErrores.origin = "No se permite ingresar código en la dirección.";
    } else {
      const originCheck = validarSintaxisDireccion(normalizarDireccionColombiana(form.origin), { required: true });
      if (!originCheck.isValid) {
        siguientesErrores.origin = originCheck.error;
      } else if (originValidation.status === "invalid" && originValidation.error) {
        siguientesErrores.origin = originValidation.error;
      }
    }

    // Destino (obligatorio + validación sintáctica vial colombiana)
    if (!form.destination?.trim()) {
      siguientesErrores.destination = "El destino es obligatorio.";
    } else if (contieneCodigo(form.destination)) {
      siguientesErrores.destination = "No se permite ingresar código en la dirección.";
    } else {
      const destCheck = validarSintaxisDireccion(normalizarDireccionColombiana(form.destination), { required: true });
      if (!destCheck.isValid) {
        siguientesErrores.destination = destCheck.error;
      } else if (destinationValidation.status === "invalid" && destinationValidation.error) {
        siguientesErrores.destination = destinationValidation.error;
      }
    }

    // Origen y destino no pueden ser la misma dirección
    if (
      form.origin?.trim() &&
      form.destination?.trim() &&
      (sonDireccionesIguales(form.origin, form.destination) || sameAddressRealtime)
    ) {
      siguientesErrores.origin = ERROR_ORIGEN_IGUAL_DESTINO;
      siguientesErrores.destination = ERROR_DESTINO_IGUAL_ORIGEN;
    }

    setErrors(siguientesErrores);

    const primerCampo = Object.keys(siguientesErrores)[0];
    if (primerCampo) {
      enfocarCampo(primerCampo);
      return false;
    }

    return true;
  };

  const handleSubmit = async event => {
    event.preventDefault();
    if (readOnly || submitting) return;

    setGeocodeError(null);
    setGeocodeServiceError(null);

    if (!isGuest && loadingVehicles) {
      setErrors(current => ({
        ...current,
        vehicleId: "Espera a que terminen de cargar los vehículos."
      }));
      enfocarCampo("vehicleId");
      return;
    }

    if (!isGuest && vehicleLoadError && form.vehicleId) {
      setErrors(current => ({
        ...current,
        vehicleId: vehicleLoadError
      }));
      enfocarCampo("vehicleId");
      return;
    }

    if (!validarFormulario()) return;

    setSubmitting(true);

    try {
      const originNormalizado = normalizarDireccionColombiana(form.origin);
      const destinationNormalizado = normalizarDireccionColombiana(form.destination);

      // 1. Validar origen
      let originGeo = null;
      try {
        originGeo = await obtenerCoordenadasDireccion(originNormalizado);
      } catch (error) {
        if (esDireccionNoEncontrada(error)) {
          setGeocodeError({ campo: "Origen", direccion: form.origin.trim() });
        } else {
          setGeocodeServiceError({ campo: "Origen" });
          setErrors(current => ({
            ...current,
            origin: "No se pudo comprobar el origen. Inténtalo nuevamente."
          }));
        }
        return;
      }

      // 2. Validar destino
      let destGeo = null;
      try {
        destGeo = await obtenerCoordenadasDireccion(destinationNormalizado);
      } catch (error) {
        if (esDireccionNoEncontrada(error)) {
          setGeocodeError({ campo: "Destino", direccion: form.destination.trim() });
        } else {
          setGeocodeServiceError({ campo: "Destino" });
          setErrors(current => ({
            ...current,
            destination: "No se pudo comprobar el destino. Inténtalo nuevamente."
          }));
        }
        return;
      }

      // 2.5 Verificar que origen y destino no correspondan a la misma dirección o ubicación geográfica
      const mismaDireccionResuelta = sonDireccionesIguales(
        originGeo?.direccion,
        destGeo?.direccion
      );
      const mismasCoordenadas = sonCoordenadasIguales(
        originGeo?.coordenadas,
        destGeo?.coordenadas
      );
      if (
        sonDireccionesIguales(form.origin, form.destination) ||
        mismaDireccionResuelta ||
        mismasCoordenadas
      ) {
        setErrors(current => ({
          ...current,
          origin: ERROR_ORIGEN_IGUAL_DESTINO,
          destination: ERROR_DESTINO_IGUAL_ORIGEN
        }));
        enfocarCampo("destination");
        return;
      }

      // 3. Enviar datos al onSubmit
      if (isGuest) {
        const vehicleLabel = [
          form.vehiclePlaca?.trim().toUpperCase(),
          form.vehicleMarca?.trim(),
          form.vehicleModelo?.trim()
        ].filter(Boolean).join(" ");

        await onSubmit({
          ...form,
          isGuest: true,
          clientId: form.clientId || "",
          vehicleId: form.vehicleId || "",
          client: form.clientName?.trim(),
          clientName: form.clientName?.trim(),
          clientEmail: form.clientEmail?.trim().toLowerCase(),
          clientPhone: form.clientPhone?.trim(),
          tipoDocumento: form.tipoDocumento?.trim(),
          documento: form.documento?.trim(),
          vehicle: vehicleLabel,
          vehicleMarca: form.vehicleMarca?.trim(),
          vehicleModelo: form.vehicleModelo?.trim(),
          vehiclePlaca: form.vehiclePlaca?.trim().toUpperCase(),
          vehicleAnio: form.vehicleAnio,
          vehicleColor: form.vehicleColor?.trim(),
          vehicleTipoVehiculo: form.vehicleTipoVehiculo?.trim(),
          serviceType: form.serviceType?.trim() || "Transporte Ejecutivo",
          priority: form.priority || "Media",
          origin: originNormalizado,
          destination: destinationNormalizado,
          description: form.description?.trim() || ""
        });
      } else {
        await onSubmit({
          ...form,
          isGuest: false,
          serviceType: form.serviceType?.trim() || "Transporte Ejecutivo",
          priority: form.priority || "Media",
          origin: originNormalizado,
          destination: destinationNormalizado,
          description: form.description?.trim() || "",
          clientEmail: form.clientEmail.trim().toLowerCase()
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const tipoDocumentoOptions = [
    { value: "", label: "Seleccionar tipo" },
    { value: "CC", label: "Cédula de Ciudadanía (CC)" },
    { value: "CE", label: "Cédula de Extranjería (CE)" },
    { value: "NIT", label: "NIT" },
    { value: "PASAPORTE", label: "Pasaporte" }
  ];

  // Regla: si el cliente seleccionado no tiene vehículos o todos están en servicio
  const clientHasNoVehicles =
    !isGuest &&
    Boolean(form.clientId) &&
    !loadingVehicles &&
    !vehicleLoadError &&
    clientVehicles.length === 0;

  const clientAllVehiclesBusy =
    !isGuest &&
    Boolean(form.clientId) &&
    !loadingVehicles &&
    !vehicleLoadError &&
    clientVehicles.length > 0 &&
    clientVehicles.every(v => isVehicleBusy(v));

  const vehiclePlaceholder = !form.clientId
    ? "Selecciona primero un cliente"
    : loadingVehicles
      ? "Cargando vehículos..."
      : vehicleLoadError
        ? "No se pudieron cargar los vehículos"
        : clientHasNoVehicles
          ? "El cliente no tiene vehículos registrados"
          : clientAllVehiclesBusy
            ? "Todos los vehículos están en servicio"
            : "Selecciona un vehículo";

  const driverOptions = drivers.filter(driver => {
    const dId = String(driver._id || driver.id || "");
    return (
      driver.disponible === true ||
      isDriverBusy(driver) ||
      (Boolean(form.driverId) && dId === String(form.driverId))
    );
  });

  const originErrorMessage =
    errors.origin ||
    (sameAddressRealtime ? ERROR_ORIGEN_IGUAL_DESTINO : "") ||
    (!readOnly && originValidation.status === "invalid" ? originValidation.error : "");

  const destinationErrorMessage =
    errors.destination ||
    (sameAddressRealtime ? ERROR_DESTINO_IGUAL_ORIGEN : "") ||
    (!readOnly && destinationValidation.status === "invalid" ? destinationValidation.error : "");

  // ─────────────────────────────────────────────────────────────
  // VISTA DENTRO DEL MAIN (como el módulo de Vehículos)
  // ─────────────────────────────────────────────────────────────
  if (inline) {
    return (
      <div className="p-6 md:p-8 mx-auto">
        {/* Top Header & Breadcrumb */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="w-10 h-10 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900 flex items-center justify-center transition shadow-xs cursor-pointer"
              title="Volver al listado"
            >
              <ArrowLeftIcon />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <span className={`text-xs px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider ${readOnly
                  ? "bg-blue-100 text-blue-800"
                  : isGuest
                    ? "bg-amber-100 text-amber-800"
                    : "bg-orange-100 text-orange-700"
                  }`}>
                  {readOnly ? (form.code || "Detalle") : isGuest ? "Cliente Invitado" : "Nuevo Registro"}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-3 mt-0.5">
                <h1 className="text-2xl font-extrabold text-slate-900">
                  {readOnly
                    ? (title || "Detalle de la Solicitud")
                    : isGuest ? (
                      <>
                        Registrar Nueva Solicitud<span className="font-extrabold">-Invitado</span>
                      </>
                    ) : (
                      title
                    )}
                </h1>

                {/* Botón para alternar a Invitado solo si no es readOnly */}
                {!readOnly && (
                  isGuest ? (
                    <button
                      type="button"
                      onClick={() => cambiarModoInvitado(false)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 transition shadow-2xs cursor-pointer"
                      title="Volver al formulario Registrar Nueva Solicitud"
                    >
                      <ArrowLeftIcon className="w-3.5 h-3.5" />
                      Registrar Nueva Solicitud
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => cambiarModoInvitado(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-[#F4A261]/15 hover:bg-[#F4A261]/25 text-[#d97706] border border-[#F4A261]/30 transition shadow-2xs cursor-pointer"
                      title="Abrir formulario para cliente invitado"
                    >
                      <UserIcon className="w-3.5 h-3.5" />
                      Invitado
                    </button>
                  )
                )}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {description || (readOnly ? "Información de la solicitud en modo de solo lectura." : "Ingresa los datos del servicio solicitado.")}
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          {isGuest ? (
            /* ── MODO CLIENTE INVITADO ── */
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Card 1: Datos del Cliente (Invitado - Todos editables) */}
              <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-xs">
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-1.5 h-4 bg-[#F4A261] rounded-full" />
                  <h2 className="text-base font-bold text-slate-800">Datos del Cliente</h2>
                </div>
                <p className="text-xs text-slate-500 mb-6 ml-3.5">
                  Información personal y de contacto del cliente invitado
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4">
                  {/* 1. Tipo de documento */}
                  <div ref={el => { fieldRefs.current.tipoDocumento = el; }}>
                    <FormField
                      id="sr-guest-tipoDocumento"
                      name="tipoDocumento"
                      label="TIPO DE DOCUMENTO"
                      type="select"
                      options={tipoDocumentoOptions}
                      value={form.tipoDocumento}
                      onChange={updateField("tipoDocumento")}
                      onBlur={handleFieldBlur("tipoDocumento")}
                      error={errors.tipoDocumento}
                      icon={<DocumentIcon />}
                      required
                    />
                  </div>

                  {/* 2. Documento con búsqueda y sugerencias */}
                  <div
                    ref={el => {
                      fieldRefs.current.documento = el;
                      docSearchRef.current = el;
                    }}
                    className="relative"
                  >
                    <FormField
                      id="sr-guest-documento"
                      name="documento"
                      label="DOCUMENTO"
                      type="text"
                      maxLength={10}
                      value={form.documento}
                      onChange={handleGuestDocumentChange}
                      onBlur={handleFieldBlur("documento")}
                      onFocus={() => {
                        if (docSuggestions.length > 0) {
                          setShowDocSuggestions(true);
                        }
                      }}
                      placeholder="Ej. 1020304050"
                      error={errors.documento}
                      icon={<IdIcon />}
                      required
                    >
                      {showDocSuggestions && docSuggestions.length > 0 && (
                        <div className="absolute top-full left-0 right-0 z-50 mt-1.5 bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden divide-y divide-slate-100 max-h-56 overflow-y-auto">
                          <div className="px-3.5 py-2 bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center justify-between">
                            <span>Clientes existentes ({docSuggestions.length})</span>
                            <span className="text-[10px] text-slate-400 font-normal">Clic para autorrellenar</span>
                          </div>
                          {docSuggestions.map(client => {
                            const cDoc = client.documento || client.usuario?.documento || "Sin doc";
                            const cTipoDoc = client.tipoDocumento || client.usuario?.tipoDocumento || "CC";
                            const cName = getClientName(client);
                            const cEmail = getClientEmail(client);
                            return (
                              <button
                                key={getClientId(client)}
                                type="button"
                                onClick={() => void applySelectedClient(client)}
                                className="w-full text-left px-3.5 py-2.5 hover:bg-orange-50/80 transition flex items-center justify-between gap-3 cursor-pointer group"
                              >
                                <div>
                                  <div className="flex items-center gap-2">
                                    <span className="text-xs font-bold text-slate-900 group-hover:text-[#F4A261] transition">
                                      {cName || "Cliente"}
                                    </span>
                                    <span className="text-[10px] px-1.5 py-0.5 rounded-md font-semibold bg-slate-100 text-slate-600">
                                      {cTipoDoc} {cDoc}
                                    </span>
                                  </div>
                                  {cEmail && (
                                    <span className="text-[11px] text-slate-400 block truncate">
                                      {cEmail}
                                    </span>
                                  )}
                                </div>
                                <span className="text-xs font-semibold text-[#F4A261] shrink-0 opacity-0 group-hover:opacity-100 transition">
                                  Seleccionar →
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </FormField>
                  </div>

                  {/* 3. Nombre completo */}
                  <div ref={el => { fieldRefs.current.clientName = el; }}>
                    <FormField
                      id="sr-guest-clientName"
                      name="clientName"
                      label="NOMBRE COMPLETO"
                      type="text"
                      maxLength={45}
                      value={form.clientName}
                      onChange={updateField("clientName")}
                      onBlur={handleFieldBlur("clientName")}
                      placeholder="Ej. Carlos Pérez"
                      error={errors.clientName}
                      icon={<UserIcon />}
                      required
                    />
                  </div>

                  {/* 4. Correo del cliente */}
                  <div ref={el => { fieldRefs.current.clientEmail = el; }}>
                    <FormField
                      id="sr-guest-clientEmail"
                      name="clientEmail"
                      label="CORREO DEL CLIENTE"
                      type="email"
                      value={form.clientEmail}
                      onChange={updateField("clientEmail")}
                      onBlur={handleFieldBlur("clientEmail")}
                      placeholder="cliente@ejemplo.com"
                      error={errors.clientEmail}
                      icon={<MailIcon />}
                      required
                    />
                  </div>

                  {/* 5. Teléfono */}
                  <div ref={el => { fieldRefs.current.clientPhone = el; }} className="md:col-span-2">
                    <FormField
                      id="sr-guest-clientPhone"
                      name="clientPhone"
                      label="TELÉFONO"
                      type="tel"
                      maxLength={10}
                      value={form.clientPhone}
                      onChange={updateField("clientPhone")}
                      onBlur={handleFieldBlur("clientPhone")}
                      placeholder="Ej. 3001234567"
                      error={errors.clientPhone}
                      icon={<PhoneIcon />}
                      required
                    />
                  </div>

                  {/* Aviso informativo si se asoció a un cliente existente */}
                  {matchedClient && (
                    <div className="md:col-span-2 mt-1 mb-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-xs text-emerald-800">
                      <span className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0 font-bold text-[11px]">
                        ✓
                      </span>
                      <p className="font-bold">
                        Cliente existente encontrado: {getClientName(matchedClient)}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Card 2: Datos Básicos del Vehículo (Campos del módulo Vehículo) */}
              <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-xs">
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-1.5 h-4 bg-[#F4A261] rounded-full" />
                  <h2 className="text-base font-bold text-slate-800">Datos Básicos del Vehículo</h2>
                </div>
                <p className="text-xs text-slate-500 mb-6 ml-3.5">
                  Información principal de identificación del vehículo
                </p>

                {guestClientVehicles.length > 0 && (
                  <div className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                    <p className="font-bold mb-1.5 flex items-center gap-1.5">
                      <CarIcon className="w-4 h-4 text-amber-600" />
                      Vehículos registrados de este cliente:
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {guestClientVehicles.map(v => {
                        const busy = isVehicleBusy(v);
                        return (
                          <button
                            key={getVehicleId(v)}
                            type="button"
                            disabled={busy}
                            onClick={() => {
                              if (!busy) applyExistingVehicle(v);
                            }}
                            className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition border text-left ${busy
                              ? "bg-slate-100 text-slate-400 border-slate-200 opacity-60 cursor-not-allowed"
                              : form.vehiclePlaca === (v.placa || "").toUpperCase()
                                ? "bg-amber-500 text-white border-amber-600 shadow-2xs cursor-pointer"
                                : "bg-white text-slate-700 border-slate-300 hover:bg-amber-100 cursor-pointer"
                              }`}
                            title={busy ? "Vehículo en servicio" : "Usar este vehículo"}
                          >
                            <span className="block">{v.placa} • {v.marca} {v.modelo}</span>
                            {busy && (
                              <span className="block text-[10px] font-semibold text-amber-600">
                                Vehículo en servicio
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4">
                  {/* Tipo de vehículo (idéntico al módulo Vehículo) */}
                  <div ref={el => { fieldRefs.current.vehicleTipoVehiculo = el; }}>
                    <DynamicSelectField
                      label="TIPO DE VEHÍCULO"
                      value={form.vehicleTipoVehiculo}
                      options={VEHICLE_TYPES}
                      error={errors.vehicleTipoVehiculo}
                      onChange={val => handleGuestVehicleFieldValue("vehicleTipoVehiculo", val)}
                      onBlur={handleFieldBlur("vehicleTipoVehiculo")}
                      placeholder="Selecciona o busca el tipo..."
                      customPlaceholder="Escribe el tipo de vehículo (ej. Camioneta, Sedán)..."
                      icon={<CarIcon />}
                    />
                  </div>

                  {/* Placa (idéntico al módulo Vehículo) */}
                  <div ref={el => { fieldRefs.current.vehiclePlaca = el; }}>
                    <FormField
                      id="sr-guest-placa"
                      name="vehiclePlaca"
                      label="PLACA"
                      type="text"
                      maxLength={6}
                      value={form.vehiclePlaca}
                      onChange={handleGuestVehiclePlacaChange}
                      onBlur={handleFieldBlur("vehiclePlaca")}
                      placeholder="Ej. ABC123"
                      error={errors.vehiclePlaca}
                      icon={<PlateIcon />}
                      required
                    />
                  </div>

                  {/* Marca (idéntico al módulo Vehículo) */}
                  <div ref={el => { fieldRefs.current.vehicleMarca = el; }}>
                    <DynamicSelectField
                      label="MARCA"
                      required
                      value={form.vehicleMarca}
                      options={VEHICLE_BRAND_NAMES}
                      error={errors.vehicleMarca}
                      onChange={handleGuestVehicleMarcaChange}
                      onBlur={handleFieldBlur("vehicleMarca")}
                      placeholder="Selecciona o busca la marca..."
                      customPlaceholder="Escribe la marca del vehículo..."
                      icon={<ArrowsIcon />}
                    />
                  </div>

                  {/* Modelo (idéntico al módulo Vehículo) */}
                  <div ref={el => { fieldRefs.current.vehicleModelo = el; }}>
                    <DynamicSelectField
                      label="MODELO"
                      required
                      value={form.vehicleModelo}
                      options={currentVehicleModels}
                      forceManual={!isKnownVehicleBrand && Boolean(form.vehicleMarca)}
                      error={errors.vehicleModelo}
                      onChange={val => handleGuestVehicleFieldValue("vehicleModelo", val)}
                      onBlur={handleFieldBlur("vehicleModelo")}
                      placeholder={
                        !form.vehicleMarca
                          ? "Primero selecciona una marca"
                          : "Selecciona o busca el modelo..."
                      }
                      customPlaceholder="Escribe el modelo o línea del vehículo..."
                      icon={<CarFrontIcon />}
                    />
                  </div>

                  {/* Año (idéntico al módulo Vehículo) */}
                  <div ref={el => { fieldRefs.current.vehicleAnio = el; }}>
                    <FormField
                      id="sr-guest-anio"
                      name="vehicleAnio"
                      label="AÑO"
                      type="number"
                      min="1980"
                      max={new Date().getFullYear() + 1}
                      value={form.vehicleAnio}
                      onChange={handleGuestVehicleAnioChange}
                      onBlur={handleFieldBlur("vehicleAnio")}
                      error={errors.vehicleAnio}
                      placeholder="Ej. 2024"
                      icon={<CalendarIcon />}
                    />
                  </div>

                  {/* Color (idéntico al módulo Vehículo) */}
                  <div ref={el => { fieldRefs.current.vehicleColor = el; }}>
                    <DynamicSelectField
                      label="COLOR"
                      value={form.vehicleColor}
                      options={VEHICLE_COLORS}
                      error={errors.vehicleColor}
                      onChange={val => handleGuestVehicleFieldValue("vehicleColor", val)}
                      onBlur={handleFieldBlur("vehicleColor")}
                      placeholder="Selecciona o busca el color..."
                      customPlaceholder="Escribe el color (ej. Blanco perlado)..."
                      icon={<ColorIcon />}
                    />
                  </div>
                </div>
              </div>

              {/* Card 3: Asignación del Servicio */}
              <div className="col-span-1 lg:col-span-2 bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-xs">
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-1.5 h-4 bg-[#F4A261] rounded-full" />
                  <h2 className="text-base font-bold text-slate-800">Asignación del Servicio</h2>
                </div>
                <p className="text-xs text-slate-500 mb-6 ml-3.5">
                  Conductor asignado y especificaciones operativas
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4">
                  {/* Conductor asignado (obligatorio *) */}
                  <div ref={el => { fieldRefs.current.driverId = el; }}>
                    <DriverSelectField
                      id="sr-guest-driverId"
                      name="driverId"
                      label="ASIGNAR CONDUCTOR"
                      value={form.driverId || ""}
                      onChange={handleSelectDriver}
                      drivers={driverOptions}
                      isDriverBusy={isDriverBusy}
                      selectedDriverName={form.driver}
                      selectedDriverDoc={form.driverDocument}
                      error={errors.driverId}
                      required
                      readOnly={readOnly}
                    />
                  </div>


                </div>
              </div>

              {/* Card 4: Detalles y Ruta del Servicio */}
              <div className="col-span-1 lg:col-span-2 bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-xs">
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-1.5 h-4 bg-[#F4A261] rounded-full" />
                  <h2 className="text-base font-bold text-slate-800">Detalles y Ruta del Servicio</h2>
                </div>
                <p className="text-xs text-slate-500 mb-6 ml-3.5">
                  Descripción de la solicitud y direcciones de origen y destino
                </p>

                <div className="space-y-4">
                  {/* Descripción (opcional, min 5 chars si se ingresa) */}
                  <div ref={el => { fieldRefs.current.description = el; }}>
                    <FormField
                      id="sr-guest-description"
                      name="description"
                      label="DESCRIPCIÓN"
                      textarea
                      rows={3}
                      value={form.description}
                      onChange={updateField("description")}
                      placeholder="Detalles del servicio solicitado (opcional)..."
                      error={errors.description}
                      icon={<DocumentIcon />}
                    />
                  </div>

                  {/* Origen y Destino (ambos obligatorios *) */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4">
                    <div ref={el => { fieldRefs.current.origin = el; }}>
                      <FormField
                        id="sr-guest-origin"
                        name="origin"
                        label="ORIGEN"
                        type="text"
                        value={form.origin}
                        onChange={updateField("origin")}
                        onBlur={handleFieldBlur("origin")}
                        placeholder="Ej: Calle 10 # 43A-30, Medellín"
                        error={originErrorMessage}
                        icon={<MapPinIcon />}
                        required
                      />
                      {!originErrorMessage && <AddressVerificationStatus validation={originValidation} readOnly={readOnly} />}
                    </div>

                    <div ref={el => { fieldRefs.current.destination = el; }}>
                      <FormField
                        id="sr-guest-destination"
                        name="destination"
                        label="DESTINO"
                        type="text"
                        value={form.destination}
                        onChange={updateField("destination")}
                        onBlur={handleFieldBlur("destination")}
                        placeholder="Ej: Cra 70 # 44B-12, Medellín"
                        error={destinationErrorMessage}
                        icon={<NavigationIcon />}
                        required
                      />
                      {!destinationErrorMessage && <AddressVerificationStatus validation={destinationValidation} readOnly={readOnly} />}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* ── MODO ESTÁNDAR ── */
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Card 1: Datos del Cliente */}
              <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-xs">
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-1.5 h-4 bg-[#F4A261] rounded-full" />
                  <h2 className="text-base font-bold text-slate-800">Datos del Cliente</h2>
                </div>
                <p className="text-xs text-slate-500 mb-6 ml-3.5">
                  Información de identificación y contacto del cliente solicitante
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4">
                  {/* 1. Tipo de documento (solo lectura, empieza vacío) */}
                  <div ref={el => { fieldRefs.current.tipoDocumento = el; }}>
                    <FormField
                      id="sr-field-tipoDocumento"
                      name="tipoDocumento"
                      label="TIPO DE DOCUMENTO"
                      type="text"
                      value={form.tipoDocumento}
                      placeholder="—"
                      icon={<DocumentIcon />}
                      readOnly
                    />
                  </div>

                  {/* 2. Documento (solo lectura, empieza vacío) */}
                  <div ref={el => { fieldRefs.current.documento = el; }}>
                    <FormField
                      id="sr-field-documento"
                      name="documento"
                      label="DOCUMENTO"
                      type="text"
                      value={form.documento}
                      placeholder="—"
                      icon={<IdIcon />}
                      readOnly
                    />
                  </div>

                  {/* 3. Cliente (obligatorio *) */}
                  <div ref={el => { fieldRefs.current.clientId = el; }}>
                    {readOnly ? (
                      <FormField
                        id="sr-field-clientId"
                        name="clientId"
                        label="CLIENTE"
                        type="text"
                        value={form.client || form.clientName || "—"}
                        icon={<UserIcon />}
                        readOnly
                      />
                    ) : (
                      <ClientSearchField
                        id="sr-field-clientId"
                        label="CLIENTE"
                        value={typeof form.clientId === "object" ? form.clientId?._id ?? "" : form.clientId}
                        selectedClientName={form.client || form.clientName || ""}
                        clients={clients}
                        isClientBusy={isClientBusy}
                        onSelectClient={handleSelectClient}
                        onBlur={handleFieldBlur("clientId")}
                        error={errors.clientId}
                        required
                      />
                    )}
                  </div>

                  {/* 4. Correo del cliente (obligatorio *) */}
                  <div ref={el => { fieldRefs.current.clientEmail = el; }}>
                    <FormField
                      id="sr-field-clientEmail"
                      name="clientEmail"
                      label="CORREO DEL CLIENTE"
                      type="email"
                      value={form.clientEmail}
                      onChange={updateField("clientEmail")}
                      onBlur={handleFieldBlur("clientEmail")}
                      placeholder="cliente@ejemplo.com"
                      error={errors.clientEmail}
                      icon={<MailIcon />}
                      required
                      readOnly={readOnly}
                    />
                  </div>
                </div>
              </div>

              {/* Card 2: Asignación del Servicio */}
              <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-xs">
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-1.5 h-4 bg-[#F4A261] rounded-full" />
                  <h2 className="text-base font-bold text-slate-800">Asignación del Servicio</h2>
                </div>
                <p className="text-xs text-slate-500 mb-6 ml-3.5">
                  Conductor asignado y vehículo asociado al cliente
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4">
                  {/* 5. Conductor asignado (obligatorio *) */}
                  <div ref={el => { fieldRefs.current.driverId = el; }}>
                    <DriverSelectField
                      id="sr-field-driverId"
                      name="driverId"
                      label={readOnly ? "CONDUCTOR ASIGNADO" : "ASIGNAR CONDUCTOR"}
                      value={form.driverId || ""}
                      onChange={handleSelectDriver}
                      drivers={driverOptions}
                      isDriverBusy={isDriverBusy}
                      selectedDriverName={form.driver}
                      selectedDriverDoc={form.driverDocument}
                      error={errors.driverId}
                      required
                      readOnly={readOnly}
                    />
                  </div>

                  {/* 6. Vehículo (obligatorio *, EN ROJO SI NO TIENE VEHÍCULO) */}
                  <div ref={el => { fieldRefs.current.vehicleId = el; }}>
                    {readOnly ? (
                      <FormField
                        id="sr-field-vehicleId"
                        name="vehicleId"
                        label="VEHÍCULO"
                        type="text"
                        value={
                          form.vehicle ||
                          (form.vehiclePlaca ? `${form.vehiclePlaca} ${form.vehicleMarca || ""} ${form.vehicleModelo || ""}`.trim() : "Sin vehículo")
                        }
                        icon={<CarIcon />}
                        readOnly
                      />
                    ) : (
                      <VehicleSelectField
                        id="sr-field-vehicleId"
                        label="VEHÍCULO"
                        value={form.vehicleId || ""}
                        vehicles={clientVehicles}
                        isVehicleBusy={isVehicleBusy}
                        placeholder={vehiclePlaceholder}
                        onChange={handleSelectVehicle}
                        onBlur={handleFieldBlur("vehicleId")}
                        error={errors.vehicleId || vehicleLoadError}
                        isWarning={clientHasNoVehicles || clientAllVehiclesBusy}
                        helperText={
                          clientHasNoVehicles
                            ? "El cliente seleccionado no tiene vehículos registrados"
                            : clientAllVehiclesBusy
                              ? "Todos los vehículos de este cliente se encuentran en servicio"
                              : loadingVehicles
                                ? "Cargando vehículos del cliente..."
                                : undefined
                        }
                        disabled={!form.clientId || loadingVehicles}
                        required
                      />
                    )}
                  </div>


                </div>
              </div>

              {/* Card 3: Detalles y Ruta del Servicio */}
              <div className="col-span-1 lg:col-span-2 bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-xs">
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-1.5 h-4 bg-[#F4A261] rounded-full" />
                  <h2 className="text-base font-bold text-slate-800">Detalles y Ruta del Servicio</h2>
                </div>
                <p className="text-xs text-slate-500 mb-6 ml-3.5">
                  Descripción de la solicitud y direcciones de origen y destino
                </p>

                <div className="space-y-4">
                  {/* 9. Descripción (opcional, min 5 chars si se ingresa) */}
                  <div ref={el => { fieldRefs.current.description = el; }}>
                    <FormField
                      id="sr-field-description"
                      name="description"
                      label="DESCRIPCIÓN"
                      textarea
                      rows={3}
                      value={form.description}
                      onChange={updateField("description")}
                      placeholder="Detalles del servicio solicitado (opcional)..."
                      error={errors.description}
                      icon={<DocumentIcon />}
                      readOnly={readOnly}
                    />
                  </div>

                  {/* 10. Origen y 11. Destino (ambos obligatorios *) */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4">
                    <div ref={el => { fieldRefs.current.origin = el; }}>
                      <FormField
                        id="sr-field-origin"
                        name="origin"
                        label="ORIGEN"
                        type="text"
                        value={form.origin}
                        onChange={updateField("origin")}
                        onBlur={handleFieldBlur("origin")}
                        placeholder="Ej: Calle 10 # 43A-30, Medellín"
                        error={originErrorMessage}
                        icon={<MapPinIcon />}
                        required
                        readOnly={readOnly}
                      />
                      {!originErrorMessage && <AddressVerificationStatus validation={originValidation} readOnly={readOnly} />}
                    </div>

                    <div ref={el => { fieldRefs.current.destination = el; }}>
                      <FormField
                        id="sr-field-destination"
                        name="destination"
                        label="DESTINO"
                        type="text"
                        value={form.destination}
                        onChange={updateField("destination")}
                        onBlur={handleFieldBlur("destination")}
                        placeholder="Ej: Cra 70 # 44B-12, Medellín"
                        error={destinationErrorMessage}
                        icon={<NavigationIcon />}
                        required
                        readOnly={readOnly}
                      />
                      {!destinationErrorMessage && <AddressVerificationStatus validation={destinationValidation} readOnly={readOnly} />}
                    </div>
                  </div>

                  {/* Ruta del Servicio y Novedad si el servicio está Completado o Cancelado */}
                  {readOnly && (form.status === "Completado" || form.status === "Cancelado") && (
                    <ServiceRouteDetailSection
                      origin={form.origin}
                      destination={form.destination}
                      novedad={request?.novedad || form?.novedad}
                    />
                  )}
                </div>
              </div>


              {/* Card 5: Fotografías de Evidencia e Inspección del Vehículo */}
              {readOnly && (() => {
                const fotosIniciales = Array.isArray(request?.fotosIniciales)
                  ? request.fotosIniciales
                  : (Array.isArray(form.fotosIniciales) ? form.fotosIniciales : []);
                const fotosEntrega = Array.isArray(request?.fotosEntrega)
                  ? request.fotosEntrega
                  : (Array.isArray(form.fotosEntrega) ? form.fotosEntrega : []);
                const imagenesServicio = Array.isArray(request?.imagenesServicio)
                  ? request.imagenesServicio
                  : (Array.isArray(form.imagenesServicio) ? form.imagenesServicio : []);

                return (
                  <div className="col-span-1 lg:col-span-2 bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-xs space-y-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <div className="w-1.5 h-4 bg-[#F4A261] rounded-full" />
                          <h2 className="text-base font-bold text-slate-800">
                            Fotografías del Vehículo (Inicio y Finalización)
                          </h2>
                        </div>
                        <p className="text-xs text-slate-500 ml-3.5">
                          Registro fotográfico tomado desde la app móvil al comenzar y al finalizar el servicio para verificar el estado del vehículo
                        </p>
                      </div>
                      <span className="text-xs font-semibold px-3 py-1 rounded-full bg-slate-100 text-slate-600">
                        {fotosIniciales.length + fotosEntrega.length + (fotosIniciales.length === 0 && fotosEntrega.length === 0 ? imagenesServicio.length : 0)} foto(s)
                      </span>
                    </div>

                    {/* Fotos al Comenzar el Servicio */}
                    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 sm:p-5">
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block"></span>
                          Al Comenzar el Servicio (Inspección Inicial)
                        </h3>
                        <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${fotosIniciales.length > 0 ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-slate-100 text-slate-500"}`}>
                          {fotosIniciales.length > 0 ? `${fotosIniciales.length} registrada(s)` : "Pendiente"}
                        </span>
                      </div>

                      {fotosIniciales.length > 0 ? (
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                          {fotosIniciales.map((url, idx) => (
                            <div
                              key={`foto-ini-${idx}`}
                              onClick={() => window.open(url, "_blank", "noopener,noreferrer")}
                              className="group relative aspect-4/3 rounded-2xl overflow-hidden border border-slate-200 bg-white cursor-pointer shadow-xs hover:shadow-md transition"
                              title="Clic para ver en tamaño completo"
                            >
                              <img
                                src={url}
                                alt={`Inspección inicial ${idx + 1}`}
                                className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                                loading="lazy"
                              />
                              <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                                <span className="bg-black/60 text-white text-[11px] px-2.5 py-1 rounded-full font-medium backdrop-blur-xs flex items-center gap-1">
                                  Ampliar
                                </span>
                              </div>
                              <div className="absolute bottom-1.5 left-1.5 bg-black/50 backdrop-blur-xs text-[10px] text-white px-2 py-0.5 rounded-md font-semibold">
                                Inicio #{idx + 1}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="rounded-xl border border-dashed border-slate-300 bg-white/80 py-6 px-4 text-center">
                          <p className="text-xs font-medium text-slate-500">
                            Aún no se han agregado fotos del vehículo al iniciar el servicio desde la aplicación móvil.
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Fotos al Finalizar el Servicio */}
                    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 sm:p-5">
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-[#F4A261] inline-block"></span>
                          Al Finalizar el Servicio (Entrega del Vehículo)
                        </h3>
                        <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${fotosEntrega.length > 0 ? "bg-amber-50 text-amber-700 border border-amber-200" : "bg-slate-100 text-slate-500"}`}>
                          {fotosEntrega.length > 0 ? `${fotosEntrega.length} registrada(s)` : "Pendiente"}
                        </span>
                      </div>

                      {fotosEntrega.length > 0 ? (
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                          {fotosEntrega.map((url, idx) => (
                            <div
                              key={`foto-ent-${idx}`}
                              onClick={() => window.open(url, "_blank", "noopener,noreferrer")}
                              className="group relative aspect-4/3 rounded-2xl overflow-hidden border border-slate-200 bg-white cursor-pointer shadow-xs hover:shadow-md transition"
                              title="Clic para ver en tamaño completo"
                            >
                              <img
                                src={url}
                                alt={`Entrega ${idx + 1}`}
                                className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                                loading="lazy"
                              />
                              <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                                <span className="bg-black/60 text-white text-[11px] px-2.5 py-1 rounded-full font-medium backdrop-blur-xs flex items-center gap-1">
                                  Ampliar
                                </span>
                              </div>
                              <div className="absolute bottom-1.5 left-1.5 bg-black/50 backdrop-blur-xs text-[10px] text-white px-2 py-0.5 rounded-md font-semibold">
                                Final #{idx + 1}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="rounded-xl border border-dashed border-slate-300 bg-white/80 py-6 px-4 text-center">
                          <p className="text-xs font-medium text-slate-500">
                            Aún no se han agregado fotos del vehículo al finalizar el servicio desde la aplicación móvil.
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Otras imágenes del servicio si no estuvieran en iniciales ni entrega */}
                    {fotosIniciales.length === 0 &&
                      fotosEntrega.length === 0 &&
                      imagenesServicio.length > 0 && (
                        <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 sm:p-5">
                          <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-blue-500 inline-block"></span>
                            Otras Fotos Registradas del Servicio
                          </h3>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                            {imagenesServicio.map((url, idx) => (
                              <div
                                key={`foto-srv-${idx}`}
                                onClick={() => window.open(url, "_blank", "noopener,noreferrer")}
                                className="group relative aspect-4/3 rounded-2xl overflow-hidden border border-slate-200 bg-white cursor-pointer shadow-xs hover:shadow-md transition"
                                title="Clic para ver en tamaño completo"
                              >
                                <img
                                  src={url}
                                  alt={`Servicio ${idx + 1}`}
                                  className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                                  loading="lazy"
                                />
                                <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                                  <span className="bg-black/60 text-white text-[11px] px-2.5 py-1 rounded-full font-medium backdrop-blur-xs flex items-center gap-1">
                                    Ampliar
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                  </div>
                );
              })()}

              {/* Card 4: Tiempos y Estado del Servicio (Solo lectura) */}
              {readOnly && (
                <div className="col-span-1 lg:col-span-2 bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-xs">
                  <div className="flex items-center gap-2 mb-1">
                    <div className="w-1.5 h-4 bg-[#F4A261] rounded-full" />
                    <h2 className="text-base font-bold text-slate-800">Tiempos y Estado del Servicio</h2>
                  </div>
                  <p className="text-xs text-slate-500 mb-6 ml-3.5">
                    Estado operativo y fechas registradas para esta solicitud
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <FormField
                      id="sr-field-status"
                      name="status"
                      label="ESTADO"
                      value={form.status}
                      readOnly
                    />
                    <FormField
                      id="sr-field-fechaInicio"
                      name="fechaInicio"
                      label="FECHA Y HORA DE INICIO"
                      icon={<CalendarIcon />}
                      value={
                        form.fechaInicioFormatted?.completo ||
                        (form.fechaInicio ? new Date(form.fechaInicio).toLocaleString("es-CO") :
                          (form.createdAt ? new Date(form.createdAt).toLocaleString("es-CO") : "—"))
                      }
                      readOnly
                    />
                    <FormField
                      id="sr-field-fechaFin"
                      name="fechaFin"
                      label="FINALIZACIÓN"
                      icon={<CalendarIcon />}
                      value={
                        form.fechaFinFormatted?.completo ||
                        (form.fechaFin ? new Date(form.fechaFin).toLocaleString("es-CO") :
                          (form.status === "Completado" || form.status === "Cancelado"
                            ? (form.updatedAt ? new Date(form.updatedAt).toLocaleString("es-CO") : "Finalizado")
                            : form.status === "En Proceso" ? "En curso" : "Pendiente"))
                      }
                      readOnly
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Sticky Bottom Actions Bar */}
          <div className="sticky bottom-4 mt-8 bg-white/95 backdrop-blur-md p-4 rounded-2xl border border-slate-200/80 shadow-lg flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={onClose}
              className="px-6 h-12 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold transition cursor-pointer"
            >
              {readOnly ? "Volver al listado" : closeLabel}
            </button>

            {!readOnly && (
              <button
                type="submit"
                disabled={submitting || sameAddressRealtime}
                className={`px-8 h-12 rounded-xl border-0 text-white text-sm font-bold transition flex items-center gap-2 cursor-pointer shadow-md ${submitting || sameAddressRealtime
                  ? "bg-slate-400 cursor-not-allowed"
                  : "bg-[#F4A261] hover:bg-[#f08c23] shadow-[0_4px_14px_rgba(244, 162, 97,0.35)]"
                  }`}
              >
                {submitting ? (
                  <svg className="animate-spin w-5 h-5 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                ) : (
                  <CheckIcon className="w-5 h-5" />
                )}
                {submitting ? "Validando direcciones..." : submitLabel}
              </button>
            )}
          </div>
        </form>

        {geocodeError && (
          <ModalErrorDireccion
            campo={geocodeError.campo}
            direccion={geocodeError.direccion}
            onClose={() => {
              const campo = geocodeError.campo === "Origen" ? "origin" : "destination";
              setGeocodeError(null);
              enfocarCampo(campo);
            }}
          />
        )}

        {geocodeServiceError && (
          <ModalErrorValidacionDireccion
            campo={geocodeServiceError.campo}
            onClose={() => {
              const campo = geocodeServiceError.campo === "Origen" ? "origin" : "destination";
              setGeocodeServiceError(null);
              enfocarCampo(campo);
            }}
          />
        )}
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────
  // VISTA MODAL (para edición y detalle cuando se abre como modal)
  // ─────────────────────────────────────────────────────────────
  return (
    <div className="mc-modal-overlay">
      <form
        className="mc-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="sr-form-title"
        onSubmit={handleSubmit}
        noValidate
        style={{ maxWidth: 840, width: "calc(100% - 32px)", maxHeight: "90vh", overflowY: "auto" }}
      >
        <div className="mc-modal-header" style={{ padding: "24px 28px 16px" }}>
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16 }}>
            <div>
              <p className="mc-modal-subtitle">Solicitud</p>
              <div className="flex flex-wrap items-center gap-2">
                <h2 id="sr-form-title" className="mc-modal-title" style={{ fontFamily: "inherit" }}>
                  {isGuest ? (
                    <>
                      Registrar Nueva Solicitud<span className="font-extrabold">-Invitado</span>
                    </>
                  ) : (
                    title
                  )}
                </h2>
                {!readOnly && (
                  isGuest ? (
                    <button
                      type="button"
                      onClick={() => cambiarModoInvitado(false)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 transition cursor-pointer"
                    >
                      <ArrowLeftIcon className="w-3 h-3" />
                      Registrar Nueva Solicitud
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => cambiarModoInvitado(true)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-[#F4A261]/15 hover:bg-[#F4A261]/25 text-[#d97706] border border-[#F4A261]/30 transition cursor-pointer"
                    >
                      <UserIcon className="w-3 h-3" />
                      Invitado
                    </button>
                  )
                )}
              </div>
              <p className="mc-modal-desc">
                {readOnly ? "Información de la solicitud en modo de solo lectura." : isGuest ? "Ingresa los datos del cliente invitado y su vehículo." : "Ingresa los datos del servicio solicitado."}
              </p>
            </div>
            <button type="button" onClick={onClose} aria-label="Cerrar" className="mc-modal-close">
              <CloseIcon />
            </button>
          </div>
        </div>

        <div className="mc-modal-body" style={{ padding: "16px 28px 24px" }}>
          {isGuest ? (
            /* Modal - Modo Invitado */
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-[14px] gap-y-4">
              <div ref={el => { fieldRefs.current.tipoDocumento = el; }}>
                <FormField
                  id="sr-modal-guest-tipoDocumento"
                  name="tipoDocumento"
                  label="Tipo de documento"
                  type="select"
                  options={tipoDocumentoOptions}
                  value={form.tipoDocumento}
                  onChange={updateField("tipoDocumento")}
                  onBlur={handleFieldBlur("tipoDocumento")}
                  error={errors.tipoDocumento}
                  icon={<DocumentIcon />}
                  required
                />
              </div>

              <div
                ref={el => {
                  fieldRefs.current.documento = el;
                }}
                className="relative"
              >
                <FormField
                  id="sr-modal-guest-documento"
                  name="documento"
                  label="Documento"
                  type="text"
                  maxLength={10}
                  value={form.documento}
                  onChange={handleGuestDocumentChange}
                  onBlur={handleFieldBlur("documento")}
                  onFocus={() => {
                    if (docSuggestions.length > 0) {
                      setShowDocSuggestions(true);
                    }
                  }}
                  placeholder="Ej. 1020304050"
                  error={errors.documento}
                  icon={<IdIcon />}
                  required
                >
                  {showDocSuggestions && docSuggestions.length > 0 && (
                    <div className="absolute top-full left-0 right-0 z-50 mt-1 bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden divide-y divide-slate-100 max-h-52 overflow-y-auto">
                      <div className="px-3.5 py-2 bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center justify-between">
                        <span>Clientes existentes ({docSuggestions.length})</span>
                        <span className="text-[10px] text-slate-400 font-normal">Clic para autorrellenar</span>
                      </div>
                      {docSuggestions.map(client => {
                        const cDoc = client.documento || client.usuario?.documento || "Sin doc";
                        const cTipoDoc = client.tipoDocumento || client.usuario?.tipoDocumento || "CC";
                        const cName = getClientName(client);
                        const cEmail = getClientEmail(client);
                        return (
                          <button
                            key={getClientId(client)}
                            type="button"
                            onClick={() => void applySelectedClient(client)}
                            className="w-full text-left px-3.5 py-2.5 hover:bg-orange-50/80 transition flex items-center justify-between gap-3 cursor-pointer group"
                          >
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-bold text-slate-900 group-hover:text-[#F4A261] transition">
                                  {cName || "Cliente"}
                                </span>
                                <span className="text-[10px] px-1.5 py-0.5 rounded-md font-semibold bg-slate-100 text-slate-600">
                                  {cTipoDoc} {cDoc}
                                </span>
                              </div>
                              {cEmail && (
                                <span className="text-[11px] text-slate-400 block truncate">
                                  {cEmail}
                                </span>
                              )}
                            </div>
                            <span className="text-xs font-semibold text-[#F4A261] shrink-0 opacity-0 group-hover:opacity-100 transition">
                              Seleccionar →
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </FormField>
              </div>

              <div ref={el => { fieldRefs.current.clientName = el; }}>
                <FormField
                  id="sr-modal-guest-clientName"
                  name="clientName"
                  label="Nombre completo"
                  type="text"
                  maxLength={45}
                  value={form.clientName}
                  onChange={updateField("clientName")}
                  onBlur={handleFieldBlur("clientName")}
                  placeholder="Ej. Carlos Pérez"
                  error={errors.clientName}
                  icon={<UserIcon />}
                  required
                />
              </div>

              <div ref={el => { fieldRefs.current.clientEmail = el; }}>
                <FormField
                  id="sr-modal-guest-clientEmail"
                  name="clientEmail"
                  label="Correo del cliente"
                  type="email"
                  value={form.clientEmail}
                  onChange={updateField("clientEmail")}
                  onBlur={handleFieldBlur("clientEmail")}
                  placeholder="cliente@ejemplo.com"
                  error={errors.clientEmail}
                  icon={<MailIcon />}
                  required
                />
              </div>

              <div ref={el => { fieldRefs.current.clientPhone = el; }} style={{ gridColumn: "1 / -1" }}>
                <FormField
                  id="sr-modal-guest-clientPhone"
                  name="clientPhone"
                  label="Teléfono"
                  type="tel"
                  maxLength={10}
                  value={form.clientPhone}
                  onChange={updateField("clientPhone")}
                  onBlur={handleFieldBlur("clientPhone")}
                  placeholder="Ej. 3001234567"
                  error={errors.clientPhone}
                  icon={<PhoneIcon />}
                  required
                />
              </div>

              {/* Aviso si se asoció a un cliente existente */}
              {matchedClient && (
                <div style={{ gridColumn: "1 / -1" }} className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-xs text-emerald-800">
                  <span className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0 font-bold text-[11px]">
                    ✓
                  </span>
                  <p className="font-bold">
                    Cliente existente encontrado: {getClientName(matchedClient)}
                  </p>
                </div>
              )}

              {/* Chips de vehículos existentes si los tiene */}
              {guestClientVehicles.length > 0 && (
                <div style={{ gridColumn: "1 / -1" }} className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                  <p className="font-bold mb-1.5 flex items-center gap-1.5">
                    <CarIcon className="w-4 h-4 text-amber-600" />
                    Vehículos registrados de este cliente:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {guestClientVehicles.map(v => (
                      <button
                        key={getVehicleId(v)}
                        type="button"
                        onClick={() => applyExistingVehicle(v)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer border ${form.vehiclePlaca === (v.placa || "").toUpperCase()
                          ? "bg-amber-500 text-white border-amber-600 shadow-2xs"
                          : "bg-white text-slate-700 border-slate-300 hover:bg-amber-100"
                          }`}
                        title="Usar este vehículo"
                      >
                        {v.placa} • {v.marca} {v.modelo}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Datos del vehículo (idénticos al módulo Vehículo) */}
              <div ref={el => { fieldRefs.current.vehicleTipoVehiculo = el; }}>
                <DynamicSelectField
                  label="TIPO DE VEHÍCULO"
                  value={form.vehicleTipoVehiculo}
                  options={VEHICLE_TYPES}
                  error={errors.vehicleTipoVehiculo}
                  onChange={val => handleGuestVehicleFieldValue("vehicleTipoVehiculo", val)}
                  onBlur={handleFieldBlur("vehicleTipoVehiculo")}
                  placeholder="Selecciona o busca el tipo..."
                  customPlaceholder="Escribe el tipo de vehículo (ej. Camioneta, Sedán)..."
                  icon={<CarIcon />}
                />
              </div>

              <div ref={el => { fieldRefs.current.vehiclePlaca = el; }}>
                <FormField
                  id="sr-modal-guest-placa"
                  name="vehiclePlaca"
                  label="PLACA"
                  type="text"
                  maxLength={6}
                  value={form.vehiclePlaca}
                  onChange={handleGuestVehiclePlacaChange}
                  onBlur={handleFieldBlur("vehiclePlaca")}
                  placeholder="Ej. ABC123"
                  error={errors.vehiclePlaca}
                  icon={<PlateIcon />}
                  required
                />
              </div>

              <div ref={el => { fieldRefs.current.vehicleMarca = el; }}>
                <DynamicSelectField
                  label="MARCA"
                  required
                  value={form.vehicleMarca}
                  options={VEHICLE_BRAND_NAMES}
                  error={errors.vehicleMarca}
                  onChange={handleGuestVehicleMarcaChange}
                  onBlur={handleFieldBlur("vehicleMarca")}
                  placeholder="Selecciona o busca la marca..."
                  customPlaceholder="Escribe la marca del vehículo..."
                  icon={<ArrowsIcon />}
                />
              </div>

              <div ref={el => { fieldRefs.current.vehicleModelo = el; }}>
                <DynamicSelectField
                  label="MODELO"
                  required
                  value={form.vehicleModelo}
                  options={currentVehicleModels}
                  forceManual={!isKnownVehicleBrand && Boolean(form.vehicleMarca)}
                  error={errors.vehicleModelo}
                  onChange={val => handleGuestVehicleFieldValue("vehicleModelo", val)}
                  onBlur={handleFieldBlur("vehicleModelo")}
                  placeholder={
                    !form.vehicleMarca
                      ? "Primero selecciona una marca"
                      : "Selecciona o busca el modelo..."
                  }
                  customPlaceholder="Escribe el modelo o línea del vehículo..."
                  icon={<CarFrontIcon />}
                />
              </div>

              <div ref={el => { fieldRefs.current.vehicleAnio = el; }}>
                <FormField
                  id="sr-modal-guest-anio"
                  name="vehicleAnio"
                  label="AÑO"
                  type="number"
                  min="1980"
                  max={new Date().getFullYear() + 1}
                  value={form.vehicleAnio}
                  onChange={handleGuestVehicleAnioChange}
                  onBlur={handleFieldBlur("vehicleAnio")}
                  error={errors.vehicleAnio}
                  placeholder="Ej. 2024"
                  icon={<CalendarIcon />}
                />
              </div>

              <div ref={el => { fieldRefs.current.vehicleColor = el; }}>
                <DynamicSelectField
                  label="COLOR"
                  value={form.vehicleColor}
                  options={VEHICLE_COLORS}
                  error={errors.vehicleColor}
                  onChange={val => handleGuestVehicleFieldValue("vehicleColor", val)}
                  onBlur={handleFieldBlur("vehicleColor")}
                  placeholder="Selecciona o busca el color..."
                  customPlaceholder="Escribe el color (ej. Blanco perlado)..."
                  icon={<ColorIcon />}
                />
              </div>

              {/* Conductor asignado */}
              <div ref={el => { fieldRefs.current.driverId = el; }}>
                <DriverSelectField
                  id="sr-modal-guest-driverId"
                  name="driverId"
                  label="Asignar conductor"
                  value={form.driverId || ""}
                  onChange={handleSelectDriver}
                  drivers={driverOptions}
                  isDriverBusy={isDriverBusy}
                  selectedDriverName={form.driver}
                  selectedDriverDoc={form.driverDocument}
                  error={errors.driverId}
                  required
                  readOnly={readOnly}
                />
              </div>



              {/* Descripción */}
              <div ref={el => { fieldRefs.current.description = el; }} style={{ gridColumn: "1 / -1" }}>
                <FormField
                  id="sr-modal-guest-description"
                  name="description"
                  label="Descripción"
                  textarea
                  rows={3}
                  placeholder="Detalles del servicio solicitado (opcional)..."
                  value={form.description}
                  onChange={updateField("description")}
                  error={errors.description}
                  icon={<DocumentIcon />}
                />
              </div>

              {/* Origen y Destino */}
              <div ref={el => { fieldRefs.current.origin = el; }}>
                <FormField
                  id="sr-modal-guest-origin"
                  name="origin"
                  label="Origen"
                  type="text"
                  value={form.origin}
                  onChange={updateField("origin")}
                  onBlur={handleFieldBlur("origin")}
                  placeholder="Ej: Calle 10 # 43A-30, Medellín"
                  error={originErrorMessage}
                  icon={<MapPinIcon />}
                  required
                />
                {!originErrorMessage && <AddressVerificationStatus validation={originValidation} readOnly={readOnly} />}
              </div>

              <div ref={el => { fieldRefs.current.destination = el; }}>
                <FormField
                  id="sr-modal-guest-destination"
                  name="destination"
                  label="Destino"
                  type="text"
                  value={form.destination}
                  onChange={updateField("destination")}
                  onBlur={handleFieldBlur("destination")}
                  placeholder="Ej: Cra 70 # 44B-12, Medellín"
                  error={destinationErrorMessage}
                  icon={<NavigationIcon />}
                  required
                />
                {!destinationErrorMessage && <AddressVerificationStatus validation={destinationValidation} readOnly={readOnly} />}
              </div>
            </div>
          ) : (
            /* Modal - Modo Estándar */
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-[14px] gap-y-4">
              {/* 1. Tipo de documento */}
              <div ref={el => { fieldRefs.current.tipoDocumento = el; }}>
                <FormField
                  id="sr-modal-tipoDocumento"
                  name="tipoDocumento"
                  label="Tipo de documento"
                  type="text"
                  value={form.tipoDocumento}
                  placeholder="—"
                  icon={<DocumentIcon />}
                  readOnly
                />
              </div>

              {/* 2. Documento */}
              <div ref={el => { fieldRefs.current.documento = el; }}>
                <FormField
                  id="sr-modal-documento"
                  name="documento"
                  label="Documento"
                  type="text"
                  value={form.documento}
                  placeholder="—"
                  icon={<IdIcon />}
                  readOnly
                />
              </div>

              {/* 3. Cliente */}
              <div ref={el => { fieldRefs.current.clientId = el; }}>
                {readOnly ? (
                  <FormField
                    id="sr-modal-clientId"
                    name="clientId"
                    label="Cliente"
                    type="text"
                    value={form.client || form.clientName || "—"}
                    icon={<UserIcon />}
                    readOnly
                  />
                ) : (
                  <ClientSearchField
                    id="sr-modal-clientId"
                    label="Cliente"
                    value={typeof form.clientId === "object" ? form.clientId?._id ?? "" : form.clientId}
                    selectedClientName={form.client || form.clientName || ""}
                    clients={clients}
                    isClientBusy={isClientBusy}
                    onSelectClient={handleSelectClient}
                    onBlur={handleFieldBlur("clientId")}
                    error={errors.clientId}
                    required
                  />
                )}
              </div>

              {/* 4. Correo del cliente */}
              <div ref={el => { fieldRefs.current.clientEmail = el; }}>
                <FormField
                  id="sr-modal-clientEmail"
                  name="clientEmail"
                  label="Correo del cliente"
                  type="email"
                  value={form.clientEmail}
                  onChange={updateField("clientEmail")}
                  onBlur={handleFieldBlur("clientEmail")}
                  error={errors.clientEmail}
                  icon={<MailIcon />}
                  required
                  readOnly={readOnly}
                />
              </div>

              {/* 5. Conductor asignado */}
              <div ref={el => { fieldRefs.current.driverId = el; }}>
                <DriverSelectField
                  id="sr-modal-driverId"
                  name="driverId"
                  label={readOnly ? "Conductor asignado" : "Asignar conductor"}
                  value={form.driverId || ""}
                  onChange={handleSelectDriver}
                  drivers={driverOptions}
                  isDriverBusy={isDriverBusy}
                  selectedDriverName={form.driver}
                  selectedDriverDoc={form.driverDocument}
                  error={errors.driverId}
                  required
                  readOnly={readOnly}
                />
              </div>

              {/* 6. Vehículo (EN ROJO SI NO TIENE VEHÍCULO) */}
              <div ref={el => { fieldRefs.current.vehicleId = el; }}>
                {readOnly ? (
                  <FormField
                    id="sr-modal-vehicleId"
                    name="vehicleId"
                    label="Vehículo"
                    type="text"
                    value={
                      form.vehicle ||
                      (form.vehiclePlaca ? `${form.vehiclePlaca} ${form.vehicleMarca || ""} ${form.vehicleModelo || ""}`.trim() : "Sin vehículo")
                    }
                    icon={<CarIcon />}
                    readOnly
                  />
                ) : (
                  <VehicleSelectField
                    id="sr-modal-vehicleId"
                    label="Vehículo"
                    value={form.vehicleId || ""}
                    vehicles={clientVehicles}
                    isVehicleBusy={isVehicleBusy}
                    placeholder={vehiclePlaceholder}
                    onChange={handleSelectVehicle}
                    onBlur={handleFieldBlur("vehicleId")}
                    error={errors.vehicleId || vehicleLoadError}
                    isWarning={clientHasNoVehicles || clientAllVehiclesBusy}
                    helperText={
                      clientHasNoVehicles
                        ? "El cliente seleccionado no tiene vehículos registrados"
                        : clientAllVehiclesBusy
                          ? "Todos los vehículos de este cliente se encuentran en servicio"
                          : loadingVehicles
                            ? "Cargando vehículos del cliente..."
                            : undefined
                    }
                    disabled={!form.clientId || loadingVehicles}
                    required
                  />
                )}
              </div>



              {/* 9. Descripción */}
              <div ref={el => { fieldRefs.current.description = el; }} style={{ gridColumn: "1 / -1" }}>
                <FormField
                  id="sr-modal-description"
                  name="description"
                  label="Descripción"
                  textarea
                  rows={3}
                  placeholder="Detalles del servicio solicitado (opcional)..."
                  value={form.description}
                  onChange={updateField("description")}
                  error={errors.description}
                  icon={<DocumentIcon />}
                  readOnly={readOnly}
                />
              </div>

              {/* 10. Origen */}
              <div ref={el => { fieldRefs.current.origin = el; }}>
                <FormField
                  id="sr-modal-origin"
                  name="origin"
                  label="Origen"
                  type="text"
                  value={form.origin}
                  onChange={updateField("origin")}
                  onBlur={handleFieldBlur("origin")}
                  placeholder="Ej: Calle 10 # 43A-30, Medellín"
                  error={originErrorMessage}
                  icon={<MapPinIcon />}
                  required
                  readOnly={readOnly}
                />
                {!originErrorMessage && <AddressVerificationStatus validation={originValidation} readOnly={readOnly} />}
              </div>

              {/* 11. Destino */}
              <div ref={el => { fieldRefs.current.destination = el; }}>
                <FormField
                  id="sr-modal-destination"
                  name="destination"
                  label="Destino"
                  type="text"
                  value={form.destination}
                  onChange={updateField("destination")}
                  onBlur={handleFieldBlur("destination")}
                  placeholder="Ej: Cra 70 # 44B-12, Medellín"
                  error={destinationErrorMessage}
                  icon={<NavigationIcon />}
                  required
                  readOnly={readOnly}
                />
                {!destinationErrorMessage && <AddressVerificationStatus validation={destinationValidation} readOnly={readOnly} />}
              </div>

              {readOnly && (
                <>
                  <FormField
                    id="sr-modal-status"
                    name="status"
                    label="Estado"
                    value={form.status}
                    readOnly
                  />
                  <FormField
                    id="sr-modal-fechaInicio"
                    name="fechaInicio"
                    label="Fecha y hora de inicio"
                    icon={<CalendarIcon />}
                    value={
                      form.fechaInicioFormatted?.completo ||
                      (form.fechaInicio ? new Date(form.fechaInicio).toLocaleString("es-CO") :
                        (form.createdAt ? new Date(form.createdAt).toLocaleString("es-CO") : "—"))
                    }
                    readOnly
                  />

                  {/* Fotos del Vehículo (Inspección y Entrega) en Modal */}
                  {readOnly && ((form.fotosIniciales && form.fotosIniciales.length > 0) || (form.fotosEntrega && form.fotosEntrega.length > 0) || (form.imagenesServicio && form.imagenesServicio.length > 0)) && (
                    <div style={{ gridColumn: "1 / -1", marginTop: 8 }} className="space-y-4">
                      <div style={{ color: "#334155", fontSize: 14, fontWeight: 700 }}>
                        Fotografías del Vehículo (Inspección y Entrega)
                      </div>
                      {form.fotosIniciales && form.fotosIniciales.length > 0 && (
                        <div>
                          <div style={{ color: "#059669", fontSize: 12, fontWeight: 700, marginBottom: 8, textTransform: "uppercase" }}>
                            Inspección Inicial (Punto de Recogida)
                          </div>
                          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(110px, 1fr))", gap: 8 }}>
                            {form.fotosIniciales.map((url, idx) => (
                              <div
                                key={`modal-ini-${idx}`}
                                onClick={() => window.open(url, '_blank')}
                                style={{ position: "relative", height: 80, borderRadius: 12, overflow: "hidden", border: "1px solid #e2e8f0", cursor: "pointer" }}
                                title="Clic para ver en tamaño completo"
                              >
                                <img src={url} alt={`Inicial ${idx + 1}`} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      {form.fotosEntrega && form.fotosEntrega.length > 0 && (
                        <div style={{ marginTop: 12 }}>
                          <div style={{ color: "#E76F51", fontSize: 12, fontWeight: 700, marginBottom: 8, textTransform: "uppercase" }}>
                            Entrega del Vehículo (Punto de Llegada)
                          </div>
                          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(110px, 1fr))", gap: 8 }}>
                            {form.fotosEntrega.map((url, idx) => (
                              <div
                                key={`modal-ent-${idx}`}
                                onClick={() => window.open(url, '_blank')}
                                style={{ position: "relative", height: 80, borderRadius: 12, overflow: "hidden", border: "1px solid #e2e8f0", cursor: "pointer" }}
                                title="Clic para ver en tamaño completo"
                              >
                                <img src={url} alt={`Entrega ${idx + 1}`} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  <FormField
                    id="sr-modal-fechaFin"
                    name="fechaFin"
                    label="Fecha y hora de finalización"
                    icon={<CalendarIcon />}
                    value={
                      form.fechaFinFormatted?.completo ||
                      (form.fechaFin ? new Date(form.fechaFin).toLocaleString("es-CO") :
                        (form.status === "Completado" || form.status === "Cancelado"
                          ? (form.updatedAt ? new Date(form.updatedAt).toLocaleString("es-CO") : "Finalizado")
                          : form.status === "En Proceso" ? "En curso" : "Pendiente"))
                    }
                    readOnly
                  />
                </>
              )}
            </div>
          )}
        </div>

        <div className="mc-modal-footer" style={{ padding: "16px 28px 24px" }}>
          <button type="button" onClick={onClose} className="mc-btn-secondary" disabled={submitting}>
            {closeLabel}
          </button>
          {!readOnly && (
            <button type="submit" className="mc-btn-primary" disabled={submitting || sameAddressRealtime}>
              {submitting ? "Validando direcciones..." : submitLabel}
            </button>
          )}
        </div>
      </form>

      {geocodeError && (
        <ModalErrorDireccion
          campo={geocodeError.campo}
          direccion={geocodeError.direccion}
          onClose={() => {
            const campo = geocodeError.campo === "Origen" ? "origin" : "destination";
            setGeocodeError(null);
            enfocarCampo(campo);
          }}
        />
      )}

      {geocodeServiceError && (
        <ModalErrorValidacionDireccion
          campo={geocodeServiceError.campo}
          onClose={() => {
            const campo = geocodeServiceError.campo === "Origen" ? "origin" : "destination";
            setGeocodeServiceError(null);
            enfocarCampo(campo);
          }}
        />
      )}
    </div>
  );
}
