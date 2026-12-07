import { useEffect, useRef } from "react";

/**
 * Genera una huella compacta de un registro para detectar cambios reales
 * sin provocar re-renders ni parpadeo cuando los datos no cambiaron.
 */
function buildItemSignature(item) {
    if (!item || typeof item !== "object") return String(item ?? "");
    const keys = [
        "_id",
        "id",
        "updatedAt",
        "estado",
        "status",
        "estadoNovedad",
        "estadoOriginal",
        "estadoVehiculo",
        "estadoConductor",
        "disponible",
        "conductorAsignado",
        "driverId",
        "driver",
        "destino",
        "destination",
        "nombre",
        "apellido",
        "nombreCompleto",
        "correo",
        "telefono",
        "foto",
        "calificacionConductor",
        "notasResolucion",
        "observaciones",
        "leida",
    ];

    const parts = [];
    for (const k of keys) {
        if (k in item) {
            const v = item[k];
            if (v && typeof v === "object") {
                parts.push(`${k}:${v._id || v.id || v.nombre || JSON.stringify(v)}`);
            } else {
                parts.push(`${k}:${v ?? ""}`);
            }
        }
    }
    return parts.join("|");
}

/**
 * Fusiona una nueva lista del API con la lista en memoria conservando
 * referencias idénticas para filas sin cambios y evitando re-render si
 * nada cambió en toda la lista.
 */
export function mergeListById(
    prevList = [],
    nextList = [],
    getId = (item) => String(item?._id || item?.id || "")
) {
    if (!Array.isArray(nextList)) return prevList;
    if (!Array.isArray(prevList) || prevList.length === 0) return nextList;

    const prevMap = new Map();
    const prevSigMap = new Map();
    for (const item of prevList) {
        const id = getId(item);
        if (id) {
            prevMap.set(id, item);
            prevSigMap.set(id, buildItemSignature(item));
        }
    }

    let changed = prevList.length !== nextList.length;
    const merged = nextList.map((nextItem, index) => {
        const id = getId(nextItem);
        const prevAtIndex = prevList[index];
        if (prevAtIndex && getId(prevAtIndex) !== id) {
            changed = true;
        }
        if (id && prevMap.has(id)) {
            const nextSig = buildItemSignature(nextItem);
            if (prevSigMap.get(id) === nextSig) {
                return prevMap.get(id);
            }
            changed = true;
            return nextItem;
        }
        changed = true;
        return nextItem;
    });

    return changed ? merged : prevList;
}

/**
 * Hook de polling ligero y seguro:
 * - Se pausa automáticamente cuando la pestaña está oculta (document.hidden === true).
 * - Evita peticiones solapadas si la anterior aún sigue en curso.
 * - Al volver a mostrar la pestaña dispara una sincronización silenciosa.
 */
export function useSmartPolling(
    callback,
    { intervalMs = 12000, enabled = true, syncOnVisible = true } = {}
) {
    const callbackRef = useRef(callback);
    const inFlightRef = useRef(false);

    useEffect(() => {
        callbackRef.current = callback;
    }, [callback]);

    useEffect(() => {
        if (!enabled || !intervalMs || intervalMs <= 0) return undefined;

        let cancelled = false;

        const runSync = async () => {
            if (cancelled || inFlightRef.current) return;
            if (typeof document !== "undefined" && document.hidden) return;
            inFlightRef.current = true;
            try {
                await callbackRef.current?.();
            } catch {
                // Errores de sincronización silenciosa no deben romper la UI
            } finally {
                inFlightRef.current = false;
            }
        };

        const timerId = setInterval(() => {
            void runSync();
        }, intervalMs);

        const handleVisibilityChange = () => {
            if (syncOnVisible && typeof document !== "undefined" && !document.hidden) {
                void runSync();
            }
        };

        if (typeof document !== "undefined") {
            document.addEventListener("visibilitychange", handleVisibilityChange);
        }

        return () => {
            cancelled = true;
            clearInterval(timerId);
            if (typeof document !== "undefined") {
                document.removeEventListener("visibilitychange", handleVisibilityChange);
            }
        };
    }, [intervalMs, enabled, syncOnVisible]);
}

export default useSmartPolling;
