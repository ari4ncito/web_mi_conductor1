
import { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../../contexts/AuthContext.jsx";

import {
    getServiceRequests,
    saveSingleServiceRequest,
    assignSingleDriver,
    cancelSingleServiceRequest,
    completeSingleServiceRequest,
    createEmptyServiceRequest
} from "../services/serviceRequestStorage.js";
import { mergeListById, useSmartPolling } from "../../../hooks/useSmartPolling.js";
import { socket, subscribeSocketConsumer } from "../../../services/websocket/socketClient.js";

import clienteApi from "../services/clienteApi.js";
import conductorApi from "../services/conductorApi.js";
import vehiculoApi from "../services/vehiculoApi.js";
import incidentsData from "../../incidents/data/incidentsData.js";

import ServiceRequestConfirmDialog from "../components/ServiceRequestConfirmDialog.jsx";
import ServiceRequestFormModal from "../components/ServiceRequestFormModal.jsx";
import ServiceRequestStatusModal from "../components/ServiceRequestStatusModal.jsx";
import AssignDriverModal from "../components/AssignDriverModal.jsx";
import ServiceRouteMainView from "../components/ServiceRouteMainView.jsx";
import ServiceRequestsPage from "./ServiceRequestsPage.jsx";

function obtenerMensajeError(error, mensajePredeterminado) {
    if (error?.response?.data?.errors && Array.isArray(error.response.data.errors)) {
        const detalles = error.response.data.errors
            .map(err => err.mensaje || (err.campo ? `${err.campo}: inválido` : ""))
            .filter(Boolean)
            .join(". ");
        if (detalles) {
            return `${error.response.data.message || "Error de validación"}: ${detalles}`;
        }
    }
    return (
        error?.response?.data?.message ||
        error?.response?.data?.error ||
        error?.message ||
        mensajePredeterminado
    );
}

function obtenerLista(response, nombreAlternativo) {
    const data = response?.data ?? response;

    if (Array.isArray(data)) {
        return data;
    }

    if (Array.isArray(data?.rows)) {
        return data.rows;
    }

    if (Array.isArray(data?.data)) {
        return data.data;
    }

    if (Array.isArray(data?.data?.rows)) {
        return data.data.rows;
    }

    if (
        nombreAlternativo &&
        Array.isArray(data?.[nombreAlternativo])
    ) {
        return data[nombreAlternativo];
    }

    return [];
}

function ErrorModal({ mensaje, onClose }) {
    return (
        <div
            role="presentation"
            onClick={onClose}
            style={{
                position: "fixed",
                inset: 0,
                zIndex: 1300,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: 16,
                backgroundColor: "rgba(1, 37, 56, 0.48)",
                backdropFilter: "blur(3px)"
            }}
        >
            <div
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="sr-general-error-title"
                onClick={(e) => e.stopPropagation()}
                style={{
                    width: "100%",
                    maxWidth: 430,
                    backgroundColor: "#ffffff",
                    borderRadius: 16,
                    boxShadow: "0 22px 45px -12px rgba(1, 37, 56, 0.30)",
                    border: "1px solid rgba(1, 37, 56, 0.08)",
                    overflow: "hidden",
                    fontFamily: "Arial, Helvetica, sans-serif"
                }}
            >
                <div
                    style={{
                        padding: "22px 24px 18px",
                        display: "flex",
                        alignItems: "flex-start",
                        justifyContent: "space-between",
                        gap: 12
                    }}
                >
                    <div style={{ display: "flex", alignItems: "flex-start", gap: 14, minWidth: 0 }}>
                        <div
                            style={{
                                width: 42,
                                height: 42,
                                borderRadius: 12,
                                backgroundColor: "rgba(244, 162, 97, 0.16)",
                                border: "1px solid rgba(244, 162, 97, 0.35)",
                                color: "#E76F51",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                flexShrink: 0
                            }}
                        >
                            <svg
                                width="20"
                                height="20"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                            >
                                <circle cx="12" cy="12" r="10" />
                                <line x1="12" y1="8" x2="12" y2="12" />
                                <line x1="12" y1="16" x2="12.01" y2="16" />
                            </svg>
                        </div>

                        <div style={{ minWidth: 0 }}>
                            <p
                                style={{
                                    margin: 0,
                                    fontSize: 11,
                                    fontWeight: 700,
                                    color: "#E76F51",
                                    textTransform: "uppercase",
                                    letterSpacing: "0.05em"
                                }}
                            >
                                No se pudo completar la operación
                            </p>
                            <h2
                                id="sr-general-error-title"
                                style={{
                                    margin: "4px 0 6px",
                                    fontSize: 17,
                                    fontWeight: 700,
                                    color: "#012538",
                                    lineHeight: 1.25
                                }}
                            >
                                Revisa la información
                            </h2>
                            <p
                                style={{
                                    margin: 0,
                                    fontSize: 13.5,
                                    color: "#475569",
                                    lineHeight: 1.5
                                }}
                            >
                                {mensaje}
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Cerrar"
                        style={{
                            width: 30,
                            height: 30,
                            borderRadius: 8,
                            border: "none",
                            backgroundColor: "transparent",
                            color: "#64748b",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            cursor: "pointer",
                            flexShrink: 0
                        }}
                    >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M18 6L6 18M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                <div
                    style={{
                        padding: "14px 24px 18px",
                        borderTop: "1px solid #f1f5f9",
                        backgroundColor: "#f8fafc",
                        display: "flex",
                        justifyContent: "flex-end"
                    }}
                >
                    <button
                        type="button"
                        onClick={onClose}
                        autoFocus
                        style={{
                            height: 38,
                            padding: "0 20px",
                            borderRadius: 10,
                            border: "none",
                            backgroundColor: "#012538",
                            color: "#ffffff",
                            fontSize: 13,
                            fontWeight: 700,
                            cursor: "pointer"
                        }}
                    >
                        Volver
                    </button>
                </div>
            </div>
        </div>
    );
}

export default function ServiceRequestsShell() {
    const location = useLocation();
    const navigate = useNavigate();
    const { hasPermission } = useAuth();

    const [requests, setRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [saving, setSaving] = useState(false);

    const [deletingRequest, setDeletingRequest] = useState(null);
    const [statusChangeRequest, setStatusChangeRequest] = useState(null);
    const [assigningRequest, setAssigningRequest] = useState(null);
    const [operationError, setOperationError] = useState("");
    const [successMessage, setSuccessMessage] = useState("");
    const successTimerRef = useRef(null);

    const mostrarMensajeExito = useCallback((mensaje) => {
        if (successTimerRef.current) {
            clearTimeout(successTimerRef.current);
        }
        setSuccessMessage(mensaje);
        successTimerRef.current = setTimeout(() => {
            setSuccessMessage("");
            successTimerRef.current = null;
        }, 4500);
    }, []);

    useEffect(() => {
        return () => {
            if (successTimerRef.current) {
                clearTimeout(successTimerRef.current);
            }
        };
    }, []);

    const [searchQuery, setSearchQuery] = useState("");
    const [filterStatus, setFilterStatus] = useState("");

    const [clients, setClients] = useState([]);
    const [drivers, setDrivers] = useState([]);
    const [vehicles, setVehicles] = useState([]);
    const [incidents, setIncidents] = useState([]);

    const emptyRequest = useMemo(
        () => createEmptyServiceRequest(),
        []
    );

    // Carga inicial de solicitudes.
    useEffect(() => {
        let cancelado = false;

        async function cargarSolicitudesIniciales() {
            try {
                const data = await getServiceRequests();

                if (!cancelado) {
                    setRequests(data);
                    setError(null);
                }
            } catch (err) {
                if (!cancelado) {
                    setError(
                        obtenerMensajeError(
                            err,
                            "Error al cargar las solicitudes."
                        )
                    );

                    console.error(
                        "Error cargando solicitudes:",
                        err
                    );
                }
            } finally {
                if (!cancelado) {
                    setLoading(false);
                }
            }
        }

        void cargarSolicitudesIniciales();

        return () => {
            cancelado = true;
        };
    }, []);

    // Carga de datos auxiliares del módulo.
    // Cada respuesta se procesa por separado para evitar que el fallo
    // de una petición impida cargar las demás.
    useEffect(() => {
        let cancelado = false;

        async function cargarDatosAuxiliares() {
            const resultados = await Promise.allSettled([
                clienteApi.getAll(),
                clienteApi.getAllFull({ limit: 1000 }),
                conductorApi.getAll(),
                vehiculoApi.getAll(),
                incidentsData.getAll()
            ]);

            if (cancelado) return;

            const [
                clientesListaResultado,
                clientesFullResultado,
                conductoresResultado,
                vehiculosResultado,
                novedadesResultado
            ] = resultados;

            const clientesCombinadosMap = new Map();
            const agregarClientes = lista => {
                lista.forEach(cliente => {
                    const key = String(cliente?._id || cliente?.id || "");
                    if (key && !clientesCombinadosMap.has(key)) {
                        clientesCombinadosMap.set(key, cliente);
                    }
                });
            };

            if (clientesListaResultado.status === "fulfilled") {
                agregarClientes(
                    obtenerLista(clientesListaResultado.value, "clientes")
                );
            } else {
                console.error(
                    "Error cargando lista de clientes:",
                    clientesListaResultado.reason
                );
            }

            if (clientesFullResultado.status === "fulfilled") {
                agregarClientes(
                    obtenerLista(clientesFullResultado.value, "clientes")
                );
            } else {
                console.error(
                    "Error cargando clientes completos:",
                    clientesFullResultado.reason
                );
            }

            if (clientesCombinadosMap.size > 0) {
                setClients(Array.from(clientesCombinadosMap.values()));
            }

            if (conductoresResultado.status === "fulfilled") {
                setDrivers(
                    obtenerLista(
                        conductoresResultado.value,
                        "conductores"
                    )
                );
            } else {
                console.error(
                    "Error cargando conductores:",
                    conductoresResultado.reason
                );
            }

            if (vehiculosResultado.status === "fulfilled") {
                setVehicles(
                    obtenerLista(
                        vehiculosResultado.value,
                        "vehiculos"
                    )
                );
            } else {
                console.error(
                    "Error cargando vehículos:",
                    vehiculosResultado.reason
                );
            }

            if (novedadesResultado.status === "fulfilled") {
                setIncidents(
                    obtenerLista(
                        novedadesResultado.value,
                        "novedades"
                    )
                );
            } else {
                console.error(
                    "Error cargando novedades:",
                    novedadesResultado.reason
                );
            }
        }

        void cargarDatosAuxiliares();

        return () => {
            cancelado = true;
        };
    }, []);

    // Consulta los vehículos activos pertenecientes a un cliente.
    // El resultado se entrega al formulario para actualizar su selector.
    const cargarVehiculosCliente = useCallback(async clienteId => {
        if (!clienteId) {
            return [];
        }

        const response = await vehiculoApi.getByCliente(clienteId);

        return obtenerLista(response, "vehiculos");
    }, []);

    const segments = location.pathname.split("/").filter(Boolean);
    const requestId = segments[1] || "";

    const isRouteView =
        segments.length === 3 &&
        segments[0] === "service-requests" &&
        segments[2] === "route";

    const isRegisterRoute =
        location.pathname.endsWith("/register");

    const isEditRoute =
        location.pathname.endsWith("/edit");

    const isDetailRoute =
        segments.length === 2 &&
        segments[0] === "service-requests" &&
        !isRegisterRoute &&
        !isEditRoute;

    const enrichedRequests = useMemo(() => {
        if (!requests.length) return [];

        const clientMap = new Map();
        clients.forEach(c => {
            const id = String(c._id || c.id || "");
            const userId = c.usuario ? String(c.usuario._id || c.usuario.id || "") : "";
            const doc = c.documento || c.usuario?.documento || "";
            const tipoDoc = c.tipoDocumento || c.usuario?.tipoDocumento || "CC";
            const name = c.usuario ? `${c.usuario.nombre || ""} ${c.usuario.apellido || ""}`.trim() : (c.nombre || "");
            if (id) clientMap.set(id, { doc, tipoDoc, name });
            if (userId) clientMap.set(userId, { doc, tipoDoc, name });
        });

        const driverMap = new Map();
        drivers.forEach(d => {
            const id = String(d._id || d.id || "");
            const userId = d.usuario ? String(d.usuario._id || d.usuario.id || "") : "";
            const doc = d.documento || d.usuario?.documento || d.identificacion || "";
            const name = d.usuario ? `${d.usuario.nombre || ""} ${d.usuario.apellido || ""}`.trim() : (d.nombre || "");
            if (id) driverMap.set(id, { doc, name });
            if (userId) driverMap.set(userId, { doc, name });
        });

        const vehicleMap = new Map();
        vehicles.forEach(v => {
            const id = String(v._id || v.id || "");
            const label = [v.placa, v.marca, v.modelo].filter(Boolean).join(" ");
            if (id) vehicleMap.set(id, label);
        });

        const novedadesMap = new Map();
        incidents.forEach(nov => {
            const solId = nov.solicitud?._id || nov.solicitud?.id || nov.solicitud;
            if (solId) {
                novedadesMap.set(String(solId), nov);
            }
        });

        return requests.map(item => {
            let doc = item.documento;
            let clientName = item.client;
            let tipoDoc = item.tipoDocumento;
            if ((!doc || !clientName || /^[0-9a-fA-F]{24}$/.test(clientName)) && item.clientId && clientMap.has(String(item.clientId))) {
                const found = clientMap.get(String(item.clientId));
                if (!doc) doc = found.doc;
                if (!clientName || /^[0-9a-fA-F]{24}$/.test(clientName)) clientName = found.name;
                if (!tipoDoc) tipoDoc = found.tipoDoc;
            }

            let driverDoc = item.driverDocument;
            let driverName = item.driver;
            if ((!driverDoc || !driverName || /^[0-9a-fA-F]{24}$/.test(driverName)) && item.driverId && driverMap.has(String(item.driverId))) {
                const found = driverMap.get(String(item.driverId));
                if (!driverDoc) driverDoc = found.doc;
                if (!driverName || /^[0-9a-fA-F]{24}$/.test(driverName)) driverName = found.name;
            }

            let vehicleLabel = item.vehicle;
            if ((!vehicleLabel || /^[0-9a-fA-F]{24}$/.test(vehicleLabel)) && item.vehicleId && vehicleMap.has(String(item.vehicleId))) {
                vehicleLabel = vehicleMap.get(String(item.vehicleId));
            }

            const novedadAsociada =
                novedadesMap.get(String(item.id)) ||
                novedadesMap.get(String(item._id)) ||
                null;

            return {
                ...item,
                documento: doc || "",
                client: clientName || item.client || "",
                tipoDocumento: tipoDoc || item.tipoDocumento || "CC",
                driverDocument: driverDoc || "",
                driver: driverName || item.driver || "",
                vehicle: vehicleLabel || item.vehicle || "",
                novedad: novedadAsociada
            };
        });
    }, [requests, clients, drivers, vehicles, incidents]);

    const request = useMemo(
        () =>
            enrichedRequests.find(
                item => String(item.id) === requestId
            ) || null,
        [enrichedRequests, requestId]
    );

    const filteredRequests = useMemo(() => {
        let result = enrichedRequests;

        if (searchQuery.trim()) {
            const query = searchQuery.toLowerCase().trim();

            result = result.filter(item => {
                const searchCorpus = [
                    item.code,
                    item.fullCode,
                    item.client,
                    item.documento,
                    item.tipoDocumento,
                    item.clientEmail,
                    item.driver,
                    item.driverDocument,
                    item.vehicle,
                    item.serviceType,
                    item.status,
                    item.priority,
                    item.origin,
                    item.destination,
                    item.description,
                    item.fechaInicioFormatted?.fecha,
                    item.fechaInicioFormatted?.hora,
                    item.fechaInicioFormatted?.completo,
                    item.fechaFinFormatted?.fecha,
                    item.fechaFinFormatted?.hora,
                    item.fechaFinFormatted?.completo,
                    item.scheduledDate,
                    item.createdAt
                ]
                    .filter(Boolean)
                    .map(val => String(val).toLowerCase())
                    .join(" ");

                return searchCorpus.includes(query);
            });
        }

        if (filterStatus) {
            result = result.filter(
                item => item.status === filterStatus
            );
        }

        return result;
    }, [
        enrichedRequests,
        searchQuery,
        filterStatus
    ]);

    // Sincronización silenciosa con diff/merge por ID sin parpadeo ni pérdida de filtros/página
    const sincronizarSolicitudesSilencioso = useCallback(async () => {
        try {
            const [solicitudesData, novedadesRes] = await Promise.allSettled([
                getServiceRequests(),
                incidentsData.getAll()
            ]);

            if (solicitudesData.status === "fulfilled" && Array.isArray(solicitudesData.value)) {
                setRequests((prev) =>
                    mergeListById(prev, solicitudesData.value, (item) => String(item?.id || item?._id || ""))
                );
            }

            if (novedadesRes.status === "fulfilled") {
                const listaNovedades = obtenerLista(novedadesRes.value, "novedades");
                setIncidents((prev) =>
                    mergeListById(prev, listaNovedades, (item) => String(item?._id || item?.id || ""))
                );
            }
        } catch {
            // Ignorar fallos temporales en sincronización silenciosa
        }
    }, []);

    // Escuchar notificaciones Socket.IO en tiempo real (cambios desde la app móvil)
    useEffect(() => {
        const unsubscribe = subscribeSocketConsumer();

        const handleNotif = (notif) => {
            const tipo = String(notif?.tipo || "").toUpperCase();
            if (
                [
                    "SOLICITUD_CREADA",
                    "SERVICIO_ASIGNADO",
                    "CONDUCTOR_EN_CAMINO",
                    "SERVICIO_COMPLETADO",
                    "SOLICITUD_CANCELADA",
                    "NOVEDAD_REPORTADA"
                ].includes(tipo)
            ) {
                void sincronizarSolicitudesSilencioso();
            }
        };

        socket.on("notificacion:nueva", handleNotif);
        return () => {
            socket.off("notificacion:nueva", handleNotif);
            unsubscribe();
        };
    }, [sincronizarSolicitudesSilencioso]);

    // Respaldo de polling inteligente cada 12s (pausado si document.hidden === true)
    useSmartPolling(sincronizarSolicitudesSilencioso, {
        intervalMs: 12000,
        enabled: !isRegisterRoute && !isEditRoute
    });

    const closeModal = useCallback(() => {
        setOperationError("");
        navigate("/service-requests", { replace: true });
    }, [navigate]);

    const handleSave = async nextRequest => {
        if (saving) return;

        const esNuevaSolicitud = !nextRequest?.id;
        setSaving(true);
        setOperationError("");

        try {
            const savedItem = await saveSingleServiceRequest(nextRequest);

            if (savedItem && savedItem.id) {
                setRequests((prev) => {
                    if (esNuevaSolicitud) {
                        const nextNumber = prev.length + 1;
                        const withCode = {
                            ...savedItem,
                            code: savedItem.code && savedItem.code.startsWith("SOL-") && savedItem.code.length <= 8
                                ? savedItem.code
                                : `SOL-${String(nextNumber).padStart(3, "0")}`
                        };
                        return [withCode, ...prev];
                    }
                    return prev.map((item) =>
                        String(item.id) === String(savedItem.id)
                            ? { ...item, ...savedItem, code: item.code || savedItem.code }
                            : item
                    );
                });
            }

            if (nextRequest.isGuest) {
                void Promise.allSettled([
                    clienteApi.getAll(),
                    vehiculoApi.getAll()
                ]).then(([clientesRes, vehiculosRes]) => {
                    if (clientesRes.status === "fulfilled") {
                        setClients(
                            obtenerLista(clientesRes.value, "clientes")
                        );
                    }
                    if (vehiculosRes.status === "fulfilled") {
                        setVehicles(
                            obtenerLista(vehiculosRes.value, "vehiculos")
                        );
                    }
                });
            }

            closeModal();
            mostrarMensajeExito(
                esNuevaSolicitud
                    ? "Solicitud registrada correctamente."
                    : "Solicitud actualizada correctamente."
            );
        } catch (err) {
            setOperationError(
                obtenerMensajeError(
                    err,
                    "Error al guardar la solicitud."
                )
            );
        } finally {
            setSaving(false);
        }
    };

    const handleDeleteConfirm = async () => {
        if (!deletingRequest) return;

        const statusLower = String(deletingRequest.status || "")
            .trim()
            .toLowerCase();
        if (
            statusLower === "completado" ||
            statusLower === "completada" ||
            statusLower === "cancelado" ||
            statusLower === "cancelada"
        ) {
            setDeletingRequest(null);
            return;
        }

        const target = deletingRequest;
        setDeletingRequest(null);

        // Optimistic UI: marcar como Cancelado al instante y revertir si falla
        setRequests((prev) =>
            prev.map((item) =>
                String(item.id) === String(target.id)
                    ? { ...item, status: "Cancelado" }
                    : item
            )
        );

        try {
            const updatedItem = await cancelSingleServiceRequest(
                target.id,
                target.code
            );

            if (updatedItem && updatedItem.id) {
                setRequests((prev) =>
                    prev.map((item) =>
                        String(item.id) === String(target.id)
                            ? { ...item, ...updatedItem, code: item.code || updatedItem.code }
                            : item
                    )
                );
            }
            mostrarMensajeExito(`Solicitud ${target.code} cancelada correctamente.`);
        } catch (err) {
            // Revertir cambio optimista si la API falla
            setRequests((prev) =>
                prev.map((item) =>
                    String(item.id) === String(target.id) ? target : item
                )
            );
            setOperationError(
                obtenerMensajeError(
                    err,
                    "Error al cancelar la solicitud."
                )
            );
        }
    };

    const handleStatusUpdate = async newStatus => {
        if (!statusChangeRequest) return;

        const target = statusChangeRequest;
        setStatusChangeRequest(null);

        // Optimistic UI: reflejar el nuevo estado inmediatamente
        setRequests((prev) =>
            prev.map((item) =>
                String(item.id) === String(target.id)
                    ? { ...item, status: newStatus }
                    : item
            )
        );

        try {
            let updatedItem;

            if (newStatus === "Cancelado") {
                updatedItem = await cancelSingleServiceRequest(
                    target.id,
                    target.code
                );
            } else if (newStatus === "Completado") {
                updatedItem = await completeSingleServiceRequest(
                    target.id,
                    target.code
                );
            } else {
                throw new Error(
                    "Para iniciar una solicitud debes asignar un conductor."
                );
            }

            if (updatedItem && updatedItem.id) {
                setRequests((prev) =>
                    prev.map((item) =>
                        String(item.id) === String(target.id)
                            ? { ...item, ...updatedItem, code: item.code || updatedItem.code }
                            : item
                    )
                );
            }
            mostrarMensajeExito(`Estado de ${target.code} actualizado a ${newStatus}.`);
        } catch (err) {
            setRequests((prev) =>
                prev.map((item) =>
                    String(item.id) === String(target.id) ? target : item
                )
            );
            setOperationError(
                obtenerMensajeError(
                    err,
                    "Error al cambiar el estado."
                )
            );
        }
    };

    const handleAssignDriver = async driverInfo => {
        if (!assigningRequest) return;

        const target = assigningRequest;

        try {
            const updatedItem = await assignSingleDriver(
                target.id,
                driverInfo.driverId,
                target.code
            );

            setRequests((prev) =>
                prev.map((item) => {
                    if (String(item.id) !== String(target.id)) return item;
                    return {
                        ...item,
                        ...(updatedItem || {}),
                        driverId: driverInfo.driverId,
                        status: updatedItem?.status || "En Proceso",
                        code: item.code || updatedItem?.code
                    };
                })
            );
            setAssigningRequest(null);
            mostrarMensajeExito(`Conductor asignado a la solicitud ${target.code}.`);
        } catch (err) {
            setOperationError(
                obtenerMensajeError(
                    err,
                    "Error al asignar el conductor."
                )
            );
        }
    };


    const closeOperationError = () => {
        setOperationError("");
    };

    const propsFormulario = {
        clients,
        drivers,
        vehicles,
        existingRequests: requests,
        onLoadVehicles: cargarVehiculosCliente
    };

    return (
        <div style={{ position: "relative" }}>
            {isRegisterRoute ? (
                !hasPermission("crear.solicitudes") ? (
                    <Navigate to="/service-requests" replace />
                ) : (
                    <ServiceRequestFormModal
                        key="register-service-request"
                        title="Registrar Nueva Solicitud"
                        description="Ingresa los datos del servicio que se solicita para hoy."
                        request={emptyRequest}
                        {...propsFormulario}
                        submitLabel={
                            saving
                                ? "Registrando..."
                                : "Registrar Solicitud"
                        }
                        closeLabel="Cancelar"
                        onClose={closeModal}
                        onSubmit={handleSave}
                        inline
                    />
                )
            ) : isRouteView ? (
                !hasPermission(["ruta.solicitudes", "ver_recorrido.solicitudes"]) ? (
                    <Navigate to="/service-requests" replace />
                ) : request ? (
                    <ServiceRouteMainView
                        request={request}
                        onBack={closeModal}
                    />
                ) : loading ? (
                    <div style={{ padding: "48px 24px", textAlign: "center", color: "#667085", fontSize: 16 }}>
                        Cargando ruta del servicio...
                    </div>
                ) : (
                    <ErrorModal
                        mensaje="No se encontró la solicitud para visualizar su ruta."
                        onClose={closeModal}
                    />
                )
            ) : isDetailRoute ? (
                !hasPermission(["ver.solicitudes", "detalles.solicitudes"]) ? (
                    <Navigate to="/service-requests" replace />
                ) : request ? (
                    <ServiceRequestFormModal
                        key={`detail-${request.id}`}
                        title="Detalle de la Solicitud"
                        description="Información de la solicitud en modo de solo lectura."
                        request={request}
                        {...propsFormulario}
                        readOnly
                        inline
                        submitLabel="Volver al listado"
                        closeLabel="Volver al listado"
                        onClose={closeModal}
                        onSubmit={closeModal}
                    />
                ) : loading ? (
                    <div style={{ padding: "48px 24px", textAlign: "center", color: "#667085", fontSize: 16 }}>
                        Cargando detalle de la solicitud...
                    </div>
                ) : (
                    <ErrorModal
                        mensaje="No se encontró la solicitud. Vuelve a la lista y abre nuevamente el detalle."
                        onClose={closeModal}
                    />
                )
            ) : (
                <ServiceRequestsPage
                    requests={filteredRequests}
                    loading={loading}
                    error={error}
                    success={successMessage}
                    onRequestDelete={setDeletingRequest}
                    onAssignDriver={setAssigningRequest}
                    onViewRoute={(row) => {
                        navigate(`/service-requests/${row.id}/route`);
                    }}
                    onViewIncident={(novedad) => {
                        navigate("/incidents", {
                            state: { selectedIncidentId: novedad?._id || novedad?.id }
                        });
                    }}
                    searchQuery={searchQuery}
                    onSearchChange={setSearchQuery}
                    filterStatus={filterStatus}
                    onFilterStatusChange={setFilterStatus}
                />
            )}

            {isEditRoute && request && (
                <ServiceRequestFormModal
                    key={`edit-${request.id}`}
                    title="Editar Solicitud"
                    description="Actualiza los datos de la solicitud."
                    request={request}
                    {...propsFormulario}
                    submitLabel="Guardar Cambios"
                    closeLabel="Cancelar"
                    onClose={closeModal}
                    onSubmit={handleSave}
                />
            )}

            {deletingRequest && (
                <ServiceRequestConfirmDialog
                    title="Cancelar solicitud"
                    description={`¿Deseas cancelar la solicitud ${deletingRequest.code}?`}
                    onCancel={() => setDeletingRequest(null)}
                    onConfirm={handleDeleteConfirm}
                    confirmLabel="Cancelar solicitud"
                />
            )}

            {statusChangeRequest && (
                <ServiceRequestStatusModal
                    request={statusChangeRequest}
                    onClose={() => setStatusChangeRequest(null)}
                    onChangeStatus={handleStatusUpdate}
                />
            )}

            {assigningRequest && (
                <AssignDriverModal
                    onClose={() => setAssigningRequest(null)}
                    onAssign={handleAssignDriver}
                    drivers={drivers}
                    existingRequests={requests}
                    currentRequestId={assigningRequest.id}
                />
            )}

            {operationError && (
                <ErrorModal
                    mensaje={operationError}
                    onClose={closeOperationError}
                />
            )}
        </div>
    );
}
