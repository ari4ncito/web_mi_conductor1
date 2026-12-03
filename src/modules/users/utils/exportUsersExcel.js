import {
  buildStyledXlsxBlob,
  triggerDownload,
} from "../../serviceRequests/services/exportServiceRequestsExcel.js";

/**
 * Genera y descarga un reporte en formato Excel (.xlsx) con el listado
 * filtrado o total de usuarios administrativos, excluyendo cualquier dato sensible,
 * usando el diseño corporativo idéntico al módulo de Solicitud.
 *
 * @param {Array} users - Listado de usuarios a exportar
 * @param {string} [filename] - Nombre opcional para el archivo descargado
 */
export async function exportUsersToExcel(users = [], filename) {
  if (!users || users.length === 0) {
    throw new Error("No hay usuarios para exportar.");
  }

  const dataRows = users.map((u, index) => {
    const nombreCompleto =
      u.nombreCompleto ||
      `${u.nombre || ""} ${u.apellido || ""}`.trim() ||
      "Sin registrar";

    const rolNombre =
      typeof u.rol === "string"
        ? u.rol
        : u.rol?.nombre || u.rol?.name || u.rol?.slug || "Sin rol";

    const fechaCreacion = u.createdAt
      ? new Date(u.createdAt).toLocaleDateString("es-CO", {
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
        })
      : "No disponible";

    const fechaNacimiento = u.fechaNacimiento
      ? new Date(u.fechaNacimiento).toLocaleDateString("es-CO", {
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
          timeZone: "UTC",
        })
      : "No registrada";

    return {
      "#": index + 1,
      "Tipo de documento": u.tipoDocumento || "CC",
      "Número de documento": u.documento || "No registrado",
      "Nombre completo": nombreCompleto,
      "Correo electrónico": u.correo || "—",
      "Teléfono": u.telefono || "No registrado",
      "Fecha de nacimiento": fechaNacimiento,
      "Edad": u.edad !== undefined && u.edad !== null ? `${u.edad} años` : "No registrada",
      "Rol": rolNombre,
      "Estado de cuenta": u.estado ? "Activo" : "Inactivo",
      "Activación por correo": u.isActivated ? "Activada" : "Pendiente de activación",
      "Fecha de registro": fechaCreacion,
    };
  });

  const centeredKeys = new Set([
    "#",
    "Tipo de documento",
    "Número de documento",
    "Teléfono",
    "Fecha de nacimiento",
    "Edad",
    "Rol",
    "Estado de cuenta",
    "Activación por correo",
    "Fecha de registro",
  ]);

  const today = new Date();
  const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

  const blob = buildStyledXlsxBlob({
    sheetName: "Usuarios",
    title: "Mi conductor",
    subtitle: "Reporte de Usuarios",
    rows: dataRows,
    centeredKeys,
  });

  triggerDownload(blob, filename || `Usuarios_MiConductor_${dateStr}.xlsx`);
}

