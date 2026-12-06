import {
  buildStyledXlsxBlob,
  triggerDownload,
} from "../../serviceRequests/services/exportServiceRequestsExcel.js";

/**
 * Exporta la lista de vehículos a un archivo Excel (.xlsx)
 * con diseño corporativo idéntico al módulo de Solicitud y TODOS los datos:
 * propietario, placa, marca, modelo, año, color, tipo de vehículo, chasis,
 * combustible, SOAT, tecnomecánica, estado, etc.
 */
export default async function exportVehiclesExcel(vehicles) {
  if (!vehicles || vehicles.length === 0) return;

  const formatDate = (d) => {
    if (!d) return "—";
    const str = String(d).split("T")[0];
    const parts = str.split("-");
    if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
    return str;
  };

  const getEstadoFecha = (d) => {
    if (!d) return "—";
    const str = String(d).split("T")[0];
    const parts = str.split("-");
    if (parts.length !== 3) return "—";
    const dt = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    dt.setHours(0, 0, 0, 0);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return dt < today ? "Vencido" : "Vigente";
  };

  const rows = vehicles.map((v, idx) => ({
    "#": idx + 1,
    "Placa": v.placa || "—",
    "Tipo de Vehículo": v.tipoVehiculo || "—",
    "Marca": v.marca || "—",
    "Modelo": v.modelo || "—",
    "Año": v.anio || "—",
    "Color": v.color || "—",
    "No. Chasis / VIN": v.numeroChasis || "—",
    "Combustible": v.tipoCombustible || "—",
    "No. Puertas": v.numeroPuertas || "—",
    "Propietario - Nombre":
      `${v.cliente?.usuario?.nombre || v.cliente?.nombre || ""} ${v.cliente?.usuario?.apellido || v.cliente?.apellido || ""}`.trim() || "—",
    "Propietario - Documento": v.cliente?.usuario?.documento || v.cliente?.documento || "—",
    "Propietario - Correo": v.cliente?.usuario?.correo || v.cliente?.correo || "—",
    "Propietario - Teléfono": v.cliente?.usuario?.telefono || v.cliente?.telefono || "—",
    "SOAT - Vencimiento": formatDate(v.fechaVencimientoSoat || v.soatVencimiento),
    "SOAT - Estado": getEstadoFecha(v.fechaVencimientoSoat || v.soatVencimiento),
    "Tecnomecánica - Vencimiento": formatDate(v.fechaVencimientoTecnomecanica || v.tecnomecanicaVencimiento),
    "Tecnomecánica - Estado": getEstadoFecha(v.fechaVencimientoTecnomecanica || v.tecnomecanicaVencimiento),
    "Compañía Aseguradora": v.companiaAseguradora || "—",
    "Estado Seguro": v.estadoSeguro || "—",
    "Estado":
      v.estadoVehiculo === "en_mantenimiento"
        ? "En Mantenimiento"
        : v.estadoVehiculo === "vendido"
          ? "Vendido"
          : v.estadoVehiculo === "inactivo" || v.estado === false
            ? "Inactivo"
            : "Activo",
    "Motivo de Estado": v.motivoCambioEstado || "—",
  }));

  const centeredKeys = new Set([
    "#",
    "Placa",
    "Tipo de Vehículo",
    "Año",
    "No. Puertas",
    "Propietario - Documento",
    "Propietario - Teléfono",
    "SOAT - Vencimiento",
    "SOAT - Estado",
    "Tecnomecánica - Vencimiento",
    "Tecnomecánica - Estado",
    "Estado Seguro",
    "Estado",
  ]);

  const today = new Date();
  const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

  const blob = buildStyledXlsxBlob({
    sheetName: "Vehículos",
    title: "Mi conductor",
    subtitle: "Reporte de Vehículos",
    rows,
    centeredKeys,
  });

  triggerDownload(blob, `Vehiculos_MiConductor_${dateStr}.xlsx`);
}
