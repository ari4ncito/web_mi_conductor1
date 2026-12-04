import { useMemo, useState } from "react";

const colors = {
    surface: "#ffffff",
    text: "#1b1b1b",
    textMuted: "#667085",
    border: "rgba(17, 17, 17, 0.1)",
    accent: "#F4A261"
};

function CloseIcon() {
    return (
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
            <path
                d="M6 6l12 12M18 6 6 18"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
            />
        </svg>
    );
}

function CheckIcon() {
    return (
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
            <path
                d="m5 12 4.5 4.5L19 7"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}

function getDriverName(driver) {
    if (!driver) return "";

    if (driver.usuario) {
        return `${driver.usuario.nombre || ""} ${driver.usuario.apellido || ""}`.trim();
    }

    return driver.nombre || "";
}

function getDriverPhoto(driver) {
    return driver?.usuario?.foto || "";
}

export default function AssignDriverModal({
    onClose,
    onAssign,
    drivers = [],
    existingRequests = [],
    currentRequestId = ""
}) {
    const [selectedDriverId, setSelectedDriverId] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const pageSize = 5;

    const busyDriverIds = useMemo(() => {
        const ids = new Set();
        (existingRequests || []).forEach(req => {
            if (!req || (currentRequestId && String(req.id) === String(currentRequestId))) return;
            const statusNorm = String(req.status || "").trim().toLowerCase();
            if (statusNorm === "en proceso" || statusNorm === "en_proceso" || statusNorm === "pendiente") {
                const dId = String(req.driverId?._id ?? req.driverId ?? "").trim();
                if (dId) ids.add(dId);
            }
        });
        return ids;
    }, [existingRequests, currentRequestId]);

    const availableDrivers = useMemo(
        () =>
            drivers.filter(driver => {
                const dId = String(driver._id || driver.id || "");
                return driver.disponible === true || busyDriverIds.has(dId);
            }),
        [drivers, busyDriverIds]
    );

    const totalPages = Math.max(1, Math.ceil(availableDrivers.length / pageSize));
    const safePage = Math.min(currentPage, totalPages);
    const startIndex = (safePage - 1) * pageSize;
    const paginatedDrivers = useMemo(
        () => availableDrivers.slice(startIndex, startIndex + pageSize),
        [availableDrivers, startIndex, pageSize]
    );

    const handleConfirm = async () => {
        if (!selectedDriverId || submitting) return;
        if (busyDriverIds.has(String(selectedDriverId))) return;

        const driver = availableDrivers.find(
            item => item._id === selectedDriverId
        );

        if (!driver) return;

        setSubmitting(true);

        try {
            await onAssign({
                driverId: driver._id,
                driverName: getDriverName(driver)
            });
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="mc-modal-overlay" style={{ zIndex: 1100 }}>
            <div
                className="mc-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="assign-driver-title"
                style={{
                    width: "min(520px, calc(100% - 32px))",
                    maxWidth: 520,
                    maxHeight: "88vh",
                    display: "flex",
                    flexDirection: "column",
                    overflow: "hidden"
                }}
            >
                <div className="mc-modal-header" style={{ padding: "20px 24px 16px" }}>
                    <div
                        style={{
                            display: "flex",
                            alignItems: "flex-start",
                            justifyContent: "space-between",
                            width: "100%",
                            gap: 16
                        }}
                    >
                        <div>
                            <p className="mc-modal-subtitle">Asignación</p>
                            <h2 id="assign-driver-title" className="mc-modal-title">
                                Asignar conductor
                            </h2>
                            <p className="mc-modal-desc" style={{ marginTop: 4 }}>
                                Selecciona un conductor disponible para esta solicitud.
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Cerrar"
                            className="mc-modal-close"
                            style={{ flexShrink: 0 }}
                        >
                            <CloseIcon />
                        </button>
                    </div>
                </div>

                <div
                    className="mc-modal-body"
                    style={{
                        overflowY: "auto",
                        padding: "16px 24px",
                        flex: 1
                    }}
                >
                    {availableDrivers.length === 0 ? (
                        <div
                            style={{
                                padding: "36px 20px",
                                textAlign: "center",
                                color: colors.textMuted,
                                fontSize: 14,
                                background: "#f8fafc",
                                borderRadius: 14,
                                border: "1px dashed #cbd5e1"
                            }}
                        >
                            No hay conductores disponibles en este momento.
                        </div>
                    ) : (
                        <div
                            style={{
                                display: "flex",
                                flexDirection: "column",
                                gap: 10
                            }}
                        >
                            {paginatedDrivers.map(driver => {
                                const busy = busyDriverIds.has(String(driver._id || driver.id || ""));
                                const selected = !busy && selectedDriverId === driver._id;
                                const name = getDriverName(driver);
                                const photo = getDriverPhoto(driver);
                                const email = driver?.usuario?.correo || driver?.correo || "";

                                return (
                                    <button
                                        key={driver._id}
                                        type="button"
                                        disabled={busy}
                                        aria-disabled={busy}
                                        aria-pressed={selected}
                                        onClick={() => {
                                            if (!busy) setSelectedDriverId(driver._id);
                                        }}
                                        style={{
                                            display: "flex",
                                            alignItems: "center",
                                            gap: 14,
                                            width: "100%",
                                            padding: "12px 16px",
                                            borderRadius: 14,
                                            border: `1.5px solid ${
                                                selected ? colors.accent : "#e2e8f0"
                                            }`,
                                            background: busy
                                                ? "#f8fafc"
                                                : selected
                                                    ? "#fff7ed"
                                                    : colors.surface,
                                            opacity: busy ? 0.62 : 1,
                                            boxShadow: selected
                                                ? "0 4px 14px rgba(244, 162, 97, 0.16)"
                                                : "0 1px 2px rgba(15, 23, 42, 0.03)",
                                            color: busy ? "#94a3b8" : colors.text,
                                            cursor: busy ? "not-allowed" : "pointer",
                                            textAlign: "left",
                                            boxSizing: "border-box",
                                            transition: "all 0.15s ease"
                                        }}
                                    >
                                        {photo ? (
                                            <img
                                                src={photo}
                                                alt=""
                                                style={{
                                                    width: 44,
                                                    height: 44,
                                                    borderRadius: "50%",
                                                    objectFit: "cover",
                                                    flexShrink: 0,
                                                    border: "2px solid #f1f5f9"
                                                }}
                                            />
                                        ) : (
                                            <div
                                                aria-hidden="true"
                                                style={{
                                                    width: 44,
                                                    height: 44,
                                                    borderRadius: "50%",
                                                    flexShrink: 0,
                                                    display: "grid",
                                                    placeItems: "center",
                                                    background: busy
                                                        ? "#cbd5e1"
                                                        : "linear-gradient(135deg, #F4A261, #E76F51)",
                                                    color: "#ffffff",
                                                    fontSize: 15,
                                                    fontWeight: 700
                                                }}
                                            >
                                                {(name.charAt(0) || "C").toUpperCase()}
                                            </div>
                                        )}

                                        <div style={{ flex: 1, minWidth: 0 }}>
                                            <div
                                                style={{
                                                    fontSize: 14.5,
                                                    fontWeight: 600,
                                                    color: busy ? "#64748b" : "#0f172a",
                                                    whiteSpace: "nowrap",
                                                    overflow: "hidden",
                                                    textOverflow: "ellipsis"
                                                }}
                                            >
                                                {name || "Conductor sin nombre"}
                                            </div>
                                            {email && (
                                                <div
                                                    style={{
                                                        fontSize: 12,
                                                        color: "#64748b",
                                                        marginTop: 2,
                                                        whiteSpace: "nowrap",
                                                        overflow: "hidden",
                                                        textOverflow: "ellipsis"
                                                    }}
                                                >
                                                    {email}
                                                </div>
                                            )}
                                        </div>

                                        <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
                                            {busy ? (
                                                <span
                                                    style={{
                                                        display: "inline-flex",
                                                        alignItems: "center",
                                                        gap: 5,
                                                        padding: "4px 10px",
                                                        borderRadius: 999,
                                                        background: "#fef3c7",
                                                        color: "#b45309",
                                                        fontSize: 11.5,
                                                        fontWeight: 600
                                                    }}
                                                >
                                                    <span
                                                        style={{
                                                            width: 6,
                                                            height: 6,
                                                            borderRadius: "50%",
                                                            background: "#d97706"
                                                        }}
                                                    />
                                                    En servicio
                                                </span>
                                            ) : (
                                                <span
                                                    style={{
                                                        display: "inline-flex",
                                                        alignItems: "center",
                                                        gap: 5,
                                                        padding: "4px 10px",
                                                        borderRadius: 999,
                                                        background: "#dcfce7",
                                                        color: "#15803d",
                                                        fontSize: 11.5,
                                                        fontWeight: 600
                                                    }}
                                                >
                                                    <span
                                                        style={{
                                                            width: 6,
                                                            height: 6,
                                                            borderRadius: "50%",
                                                            background: "#16a34a"
                                                        }}
                                                    />
                                                    Disponible
                                                </span>
                                            )}

                                            <span
                                                style={{
                                                    width: 22,
                                                    height: 22,
                                                    borderRadius: "50%",
                                                    display: "grid",
                                                    placeItems: "center",
                                                    border: selected
                                                        ? `2px solid ${colors.accent}`
                                                        : "1.5px solid #cbd5e1",
                                                    background: selected ? colors.accent : "transparent",
                                                    color: "#ffffff",
                                                    transition: "all 0.15s ease"
                                                }}
                                            >
                                                {selected && <CheckIcon />}
                                            </span>
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    )}

                    {availableDrivers.length > 0 && (
                        <div
                            style={{
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                                marginTop: 16,
                                paddingTop: 12,
                                borderTop: "1px solid #f1f5f9",
                                gap: 12
                            }}
                        >
                            <span style={{ fontSize: 12.5, color: "#64748b", fontWeight: 500 }}>
                                Mostrando {startIndex + 1}–{Math.min(startIndex + pageSize, availableDrivers.length)} de {availableDrivers.length}
                            </span>

                            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                <button
                                    type="button"
                                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                    disabled={safePage <= 1}
                                    aria-label="Página anterior"
                                    style={{
                                        width: 30,
                                        height: 30,
                                        borderRadius: 8,
                                        border: "1px solid #e2e8f0",
                                        background: "#ffffff",
                                        color: safePage <= 1 ? "#cbd5e1" : "#334155",
                                        display: "grid",
                                        placeItems: "center",
                                        cursor: safePage <= 1 ? "not-allowed" : "pointer",
                                        fontSize: 14,
                                        fontWeight: 600
                                    }}
                                >
                                    ‹
                                </button>

                                {Array.from({ length: totalPages }, (_, idx) => idx + 1).map(page => {
                                    const active = page === safePage;
                                    return (
                                        <button
                                            key={page}
                                            type="button"
                                            onClick={() => setCurrentPage(page)}
                                            style={{
                                                minWidth: 30,
                                                height: 30,
                                                padding: "0 8px",
                                                borderRadius: 8,
                                                border: active ? "1px solid #0f172a" : "1px solid #e2e8f0",
                                                background: active ? "#0f172a" : "#ffffff",
                                                color: active ? "#ffffff" : "#334155",
                                                fontSize: 12.5,
                                                fontWeight: 600,
                                                cursor: "pointer"
                                            }}
                                        >
                                            {page}
                                        </button>
                                    );
                                })}

                                <button
                                    type="button"
                                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                    disabled={safePage >= totalPages}
                                    aria-label="Página siguiente"
                                    style={{
                                        width: 30,
                                        height: 30,
                                        borderRadius: 8,
                                        border: "1px solid #e2e8f0",
                                        background: "#ffffff",
                                        color: safePage >= totalPages ? "#cbd5e1" : "#334155",
                                        display: "grid",
                                        placeItems: "center",
                                        cursor: safePage >= totalPages ? "not-allowed" : "pointer",
                                        fontSize: 14,
                                        fontWeight: 600
                                    }}
                                >
                                    ›
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                <div className="mc-modal-footer">
                    <button
                        type="button"
                        onClick={onClose}
                        className="mc-btn-secondary"
                        disabled={submitting}
                    >
                        Cancelar
                    </button>

                    <button
                        type="button"
                        onClick={handleConfirm}
                        className="mc-btn-primary"
                        disabled={!selectedDriverId || submitting}
                    >
                        {submitting ? "Asignando..." : "Asignar conductor"}
                    </button>
                </div>
            </div>
        </div>
    );
}