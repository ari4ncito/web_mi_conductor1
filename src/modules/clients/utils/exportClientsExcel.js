import {
  buildStyledXlsxBlob,
  triggerDownload,
} from "../../serviceRequests/services/exportServiceRequestsExcel.js";

/**
 * Genera y descarga un reporte en formato Excel (.xlsx) con el listado
 * filtrado o total de clientes de Mi Conductor, usando el diseño corporativo
 * idéntico al módulo de Solicitud.
 *
 * @param {Array} clients - Listado de clientes a exportar
 * @param {string} [filename] - Nombre del archivo a descargar
 */
export async function exportClientsExcel(clients = [], filename) {
  if (!clients || clients.length === 0) {
    throw new Error("No hay clientes para exportar.");
  }

  const dataRows = clients.map((c, index) => {
    const usuario = c?.usuario || {};
    const nombre = c?.nombre || usuario.nombre || "";
    const apellido = c?.apellido || usuario.apellido || "";
    const nombreCompleto = `${nombre} ${apellido}`.trim() || "Sin registrar";

    const tipoDoc = c?.tipoDocumento || usuario.tipoDocumento || "CC";
    const numDoc = c?.documento || usuario.documento || "No registrado";
    const correo = c?.correo || usuario.correo || "No registrado";
    const telefono = c?.telefono || usuario.telefono || "No registrado";
    const direccion = c?.direccion || "No registrada";
    const totalVehiculos = Array.isArray(c?.vehiculos) ? c.vehiculos.length : 0;
    const totalServicios = c?.serviciosCount ?? c?.servicios?.length ?? c?.totalServicios ?? 0;

    const clienteActivo =
      c.estado !== false &&
      (usuario.estado !== undefined ? usuario.estado !== false : true);

    const fechaRegistro = c.createdAt || usuario.createdAt
      ? new Date(c.createdAt || usuario.createdAt).toLocaleDateString("es-CO", {
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
        })
      : "No disponible";

    return {
      "#": index + 1,
      "Tipo de documento": tipoDoc,
      "Número de documento": numDoc,
      "Nombre completo": nombreCompleto,
      "Correo electrónico": correo,
      "Teléfono": telefono,
      "Dirección": direccion,
      "Vehículos registrados": totalVehiculos,
      "Servicios solicitados": totalServicios,
      "Estado": clienteActivo ? "Activo" : "Inactivo",
      "Fecha de registro": fechaRegistro,
    };
  });

  const centeredKeys = new Set([
    "#",
    "Tipo de documento",
    "Número de documento",
    "Teléfono",
    "Vehículos registrados",
    "Servicios solicitados",
    "Estado",
    "Fecha de registro",
  ]);

  const today = new Date();
  const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

  const blob = buildStyledXlsxBlob({
    sheetName: "Clientes",
    title: "Mi conductor",
    subtitle: "Reporte de Clientes",
    rows: dataRows,
    centeredKeys,
  });

  triggerDownload(blob, filename || `Clientes_MiConductor_${dateStr}.xlsx`);
}

export default exportClientsExcel;

