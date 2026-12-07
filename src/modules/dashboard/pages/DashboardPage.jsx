import { useCallback, useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from 'recharts';

import driverService from '../../drivers/services/driverService.js';
import solicitudApi from '../../serviceRequests/services/solicitudApi.js';
import incidentsData from '../../incidents/data/incidentsData.js';
import { formatRelativeTime } from '../../../utils/formatDate.js';
import { socket, subscribeSocketConsumer } from '../../../services/websocket/socketClient.js';
import { mergeListById, useSmartPolling } from '../../../hooks/useSmartPolling.js';

// Colores oficiales de Mi Conductor
const brandColors = {
  primary: '#1B768E',       // Teal institucional
  primaryDark: '#012538',   // Azul noche profundo
  accent: '#F4A261',        // Naranja institucional
  accentDark: '#E76F51',
  surface: '#ffffff',
  bg: '#F8FAFC',
  text: '#012538',
  textMuted: '#64748B',
  border: 'rgba(1, 37, 56, 0.08)',
};

const MESES_CORTOS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
const MESES_LARGOS = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];
const DIAS_CORTOS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

function normalizarEstadoSolicitud(rawEstado) {
  const upper = String(rawEstado || '').trim().toUpperCase();
  if (upper === 'COMPLETADO' || upper === 'COMPLETADA' || upper === 'FINALIZADO' || upper === 'FINALIZADA') {
    return 'Completado';
  }
  if (upper === 'EN_PROCESO' || upper.includes('PROCESO') || upper.includes('CURSO') || upper.includes('ASIGNAD')) {
    return 'En Proceso';
  }
  if (upper === 'CANCELADO' || upper === 'CANCELADA') {
    return 'Cancelado';
  }
  return 'Pendiente';
}

function normalizarEstadoNovedad(rawEstado) {
  const norm = String(rawEstado || '').trim().toUpperCase();
  if (
    norm === 'REVISADO' ||
    norm === 'RESUELTO' ||
    norm === 'RESUELTA' ||
    norm === 'CERRADO' ||
    norm === 'CERRADA' ||
    norm === 'EN_ATENCION'
  ) {
    return 'Revisado';
  }
  return 'Por revisar';
}

function getDayKey(dateInput) {
  if (!dateInput) return null;
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return null;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getMondayOfWeek(dateInput) {
  if (!dateInput) return null;
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return null;
  d.setHours(0, 0, 0, 0);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d;
}

function getWeekKey(mondayDate) {
  const y = mondayDate.getFullYear();
  const m = String(mondayDate.getMonth() + 1).padStart(2, '0');
  const d = String(mondayDate.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatWeekMeta(mondayDate) {
  const start = new Date(mondayDate);
  const end = new Date(mondayDate);
  end.setDate(end.getDate() + 6);

  const startStr = `${String(start.getDate()).padStart(2, '0')} ${MESES_CORTOS[start.getMonth()]}`;
  const endStr = `${String(end.getDate()).padStart(2, '0')} ${MESES_CORTOS[end.getMonth()]}`;

  return {
    label: startStr,
    rangoCompleto: `Semana: ${startStr} – ${endStr}`,
  };
}

function getMonthKey(dateInput) {
  if (!dateInput) return null;
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return null;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function getYearKey(dateInput) {
  if (!dateInput) return null;
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return null;
  return String(d.getFullYear());
}

function parseRatingValue(val) {
  if (val === null || val === undefined || val === '') return null;
  const num = Number(val);
  if (Number.isNaN(num) || num <= 0 || num > 5) return null;
  return num;
}

function resolveUserFullName(entity, fallback = '') {
  if (!entity || typeof entity === 'string') return fallback;
  const userObj = entity.usuario || entity;
  const full = [userObj.nombre, userObj.apellido].filter(Boolean).join(' ').trim();
  return full || entity.nombreCompleto || fallback;
}

function extractDriverId(entity) {
  if (!entity) return '';
  if (typeof entity === 'string') return entity;
  return String(entity._id || entity.id || '');
}

function extractList(res) {
  if (res.status !== 'fulfilled' || !res.value) return [];
  const val = res.value;
  if (Array.isArray(val)) return val;
  if (Array.isArray(val.data)) return val.data;
  if (Array.isArray(val.data?.rows)) return val.data.rows;
  if (Array.isArray(val.rows)) return val.rows;
  if (Array.isArray(val.solicitudes)) return val.solicitudes;
  if (Array.isArray(val.novedades)) return val.novedades;
  return [];
}

function StarRating({ rating }) {
  if (rating === null || rating === undefined) {
    return (
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#CBD5E1" strokeWidth="1.8">
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
        <span style={{ fontSize: 11.5, fontWeight: 600, color: '#94a3b8' }}>
          Sin calificaciones
        </span>
      </div>
    );
  }

  const rounded = Math.round(Number(rating) || 0);
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
      {[1, 2, 3, 4, 5].map((star) => (
        <svg
          key={star}
          width="13"
          height="13"
          viewBox="0 0 24 24"
          fill={star <= rounded ? brandColors.accent : '#E2E8F0'}
          stroke={star <= rounded ? brandColors.accent : '#CBD5E1'}
          strokeWidth="1"
        >
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
      ))}
      <span style={{ fontSize: 12, fontWeight: 700, color: brandColors.primaryDark, marginLeft: 4 }}>
        {Number(rating).toFixed(1)}
      </span>
    </div>
  );
}

function CustomChartTooltip({ active, payload, label }) {
  if (!active || !payload || !payload.length) return null;
  const headerLabel = payload[0]?.payload?.rangoCompleto || label;

  return (
    <div
      style={{
        background: '#ffffff',
        border: '1px solid rgba(1, 37, 56, 0.08)',
        borderRadius: 14,
        padding: '10px 14px',
        boxShadow: '0 12px 28px rgba(1, 37, 56, 0.12)',
        fontSize: 12.5,
        fontFamily: 'Arial, Helvetica, sans-serif',
      }}
    >
      {headerLabel && (
        <div style={{ fontWeight: 700, color: brandColors.primaryDark, marginBottom: 4, fontFamily: 'Arial, Helvetica, sans-serif' }}>
          {headerLabel}
        </div>
      )}
      {payload.map((item, idx) => (
        <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 2 }}>
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              backgroundColor: item.color || item.fill,
            }}
          />
          <span style={{ color: '#64748B' }}>{item.name}:</span>
          <span style={{ fontWeight: 700, color: brandColors.primaryDark }}>{item.value}</span>
        </div>
      ))}
    </div>
  );
}

const DASHBOARD_CACHE_KEY = 'mc_dashboard_cache_v1';

function getInitialDashboardStats() {
  try {
    const raw = localStorage.getItem(DASHBOARD_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return {
          conductores: Array.isArray(parsed.conductores) ? parsed.conductores : [],
          solicitudes: Array.isArray(parsed.solicitudes) ? parsed.solicitudes : [],
          novedades: Array.isArray(parsed.novedades) ? parsed.novedades : [],
        };
      }
    }
  } catch {
    // Ignorar error de lectura de localStorage
  }
  return {
    conductores: [],
    solicitudes: [],
    novedades: [],
  };
}

export default function DashboardPage() {
  const [stats, setStats] = useState({
    conductores: [],
    solicitudes: [],
    novedades: [],
  });
  const [loading, setLoading] = useState(true);
  const [solicitudesChartType, setSolicitudesChartType] = useState('area');
  const [solicitudesPeriodo, setSolicitudesPeriodo] = useState('semana'); // 'dia' | 'semana' | 'mes' | 'año'
  const [activeModal, setActiveModal] = useState(null); // null | 'conductores' | 'comentarios'
  const [modalSearch, setModalSearch] = useState('');
  const [modalDays, setModalDays] = useState('all'); // 'all' | '1' | '7' | '30' | '90'
  const [modalPage, setModalPage] = useState(1);

  const openListModal = (type) => {
    setActiveModal(type);
    setModalSearch('');
    setModalDays('all');
    setModalPage(1);
  };

  const closeListModal = () => {
    setActiveModal(null);
  };

  const fetchAllModuleData = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setLoading(true);
      window.dispatchEvent(new CustomEvent('dashboard:updating', { detail: { loading: true } }));
    }
    try {
      const [
        driversRes,
        solicitudesRes,
        novedadesRes,
      ] = await Promise.allSettled([
        driverService.getAll(),
        solicitudApi.getAll(),
        incidentsData.getAll(),
      ]);

      const rawConductores = extractList(driversRes).filter((d) => {
        if (!d) return false;
        if (d.eliminado === true || d.deleted === true) return false;
        if (String(d.estado || '').toUpperCase() === 'ELIMINADO') return false;
        // Excluir registros huérfanos cuyo usuario ya fue eliminado (aparecían como "Conductor")
        const u = d.usuario;
        const tieneUsuarioValido =
          u && typeof u === 'object' && Boolean(u.nombre || u.apellido || u.correo);
        const tieneNombrePropio = Boolean((d.nombre || '').trim() || (d.nombreCompleto || '').trim());
        return tieneUsuarioValido || tieneNombrePropio;
      });

      const nextConductores = rawConductores;
      const nextSolicitudes = extractList(solicitudesRes);
      const nextNovedades = extractList(novedadesRes);

      setStats((prev) => {
        if (!silent) {
          return {
            conductores: nextConductores,
            solicitudes: nextSolicitudes,
            novedades: nextNovedades,
          };
        }
        const mergedConductores = mergeListById(prev.conductores, nextConductores);
        const mergedSolicitudes = mergeListById(prev.solicitudes, nextSolicitudes);
        const mergedNovedades = mergeListById(prev.novedades, nextNovedades);
        if (
          mergedConductores === prev.conductores &&
          mergedSolicitudes === prev.solicitudes &&
          mergedNovedades === prev.novedades
        ) {
          return prev;
        }
        return {
          conductores: mergedConductores,
          solicitudes: mergedSolicitudes,
          novedades: mergedNovedades,
        };
      });
      try {
        localStorage.setItem(
          DASHBOARD_CACHE_KEY,
          JSON.stringify({
            conductores: nextConductores,
            solicitudes: nextSolicitudes,
            novedades: nextNovedades,
          })
        );
      } catch {
        // Ignorar error de escritura en localStorage
      }
    } catch (err) {
      console.error('Error fetching dashboard stats:', err);
    } finally {
      setLoading(false);
      window.dispatchEvent(new CustomEvent('dashboard:updating', { detail: { loading: false } }));
    }
  }, []);

  // Escuchar evento de actualización disparado desde el botón de la Topbar
  useEffect(() => {
    const handleTopbarRefresh = () => {
      fetchAllModuleData();
    };
    window.addEventListener('dashboard:refresh', handleTopbarRefresh);
    return () => window.removeEventListener('dashboard:refresh', handleTopbarRefresh);
  }, [fetchAllModuleData]);

  useEffect(() => {
    const initialFetchTimer = setTimeout(() => {
      fetchAllModuleData();
    }, 0);

    // Suscripción con reconexión automática en tiempo real
    const unsubscribe = subscribeSocketConsumer(() => {
      fetchAllModuleData({ silent: true });
    });

    const handleSolicitudEvents = () => {
      fetchAllModuleData({ silent: true });
    };

    if (socket) {
      socket.on('notificacion:nueva', handleSolicitudEvents);
      socket.on('solicitud:creada', handleSolicitudEvents);
      socket.on('solicitud:actualizada', handleSolicitudEvents);
      socket.on('solicitud:completada', handleSolicitudEvents);
      socket.on('solicitud:cancelada', handleSolicitudEvents);
      socket.on('novedad:creada', handleSolicitudEvents);
      socket.on('novedad:actualizada', handleSolicitudEvents);
      socket.on('conductor:actualizado', handleSolicitudEvents);
      socket.on('conductor:eliminado', handleSolicitudEvents);
      socket.on('conductor:creado', handleSolicitudEvents);
    }

    return () => {
      clearTimeout(initialFetchTimer);
      unsubscribe();
      if (socket) {
        socket.off('notificacion:nueva', handleSolicitudEvents);
        socket.off('solicitud:creada', handleSolicitudEvents);
        socket.off('solicitud:actualizada', handleSolicitudEvents);
        socket.off('solicitud:completada', handleSolicitudEvents);
        socket.off('solicitud:cancelada', handleSolicitudEvents);
        socket.off('novedad:creada', handleSolicitudEvents);
        socket.off('novedad:actualizada', handleSolicitudEvents);
        socket.off('conductor:actualizado', handleSolicitudEvents);
        socket.off('conductor:eliminado', handleSolicitudEvents);
        socket.off('conductor:creado', handleSolicitudEvents);
      }
    };
  }, [fetchAllModuleData]);

  // Polling inteligente cada 15s (pausado cuando document.hidden === true) para mantener contadores al día
  useSmartPolling(() => fetchAllModuleData({ silent: true }), {
    intervalMs: 15000,
    enabled: true,
  });

  // Métricas reales del módulo Solicitudes agrupadas por día, semana, mes o año
  const solicitudesWeeklyStats = useMemo(() => {
    const filteredRequests = stats.solicitudes;

    const countsByStatus = {
      Pendiente: 0,
      'En Proceso': 0,
      Completado: 0,
      Cancelado: 0,
    };

    filteredRequests.forEach((s) => {
      const estado = normalizarEstadoSolicitud(s.estado || s.status);
      countsByStatus[estado] = (countsByStatus[estado] || 0) + 1;
    });

    let chartData = [];

    // ==========================================
    // 1. MODO: DÍA (Últimos 7 días con fecha/día)
    // ==========================================
    if (solicitudesPeriodo === 'dia') {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      // Encontrar la fecha más reciente registrada o hoy
      let anchorDate = today;
      let maxDate = null;
      filteredRequests.forEach((s) => {
        const rawDate = s.fechaInicio || s.fechaProgramada || s.createdAt;
        const dt = new Date(rawDate);
        if (!Number.isNaN(dt.getTime())) {
          dt.setHours(0, 0, 0, 0);
          if (!maxDate || dt.getTime() > maxDate.getTime()) {
            maxDate = dt;
          }
        }
      });

      if (maxDate && maxDate.getTime() > today.getTime()) {
        anchorDate = maxDate;
      }

      for (let i = 6; i >= 0; i -= 1) {
        const d = new Date(anchorDate);
        d.setDate(d.getDate() - i);
        const key = getDayKey(d);
        const isToday = getDayKey(today) === key;
        const diaSem = DIAS_CORTOS[d.getDay()];

        chartData.push({
          key,
          semana: isToday ? 'Hoy' : `${diaSem} ${d.getDate()}`,
          rangoCompleto: `${diaSem} ${d.getDate()} de ${MESES_LARGOS[d.getMonth()]} ${d.getFullYear()}`,
          total: 0,
          completadas: 0,
          canceladas: 0,
        });
      }

      const bucketMap = new Map(chartData.map((b) => [b.key, b]));
      filteredRequests.forEach((s) => {
        const rawDate = s.fechaInicio || s.fechaProgramada || s.createdAt;
        const key = getDayKey(rawDate);
        const bucket = bucketMap.get(key);
        if (!bucket) return;
        const estado = normalizarEstadoSolicitud(s.estado || s.status);
        bucket.total += 1;
        if (estado === 'Completado') bucket.completadas += 1;
        if (estado === 'Cancelado') bucket.canceladas += 1;
      });
    }

    // ==========================================
    // 2. MODO: SEMANA (Comparativa semanal de las últimas semanas)
    // ==========================================
    else if (solicitudesPeriodo === 'semana') {
      const parsedRequests = [];
      let maxMonday = null;

      filteredRequests.forEach((s) => {
        const estado = normalizarEstadoSolicitud(s.estado || s.status);
        const rawDate = s.fechaInicio || s.fechaProgramada || s.createdAt;
        const monday = getMondayOfWeek(rawDate);
        if (monday) {
          parsedRequests.push({ estado, mondayKey: getWeekKey(monday), monday });
          if (!maxMonday || monday.getTime() > maxMonday.getTime()) {
            maxMonday = monday;
          }
        }
      });

      const todayMonday = getMondayOfWeek(new Date());
      let anchor = todayMonday;
      if (todayMonday && maxMonday) {
        const fiveWeeksAgo = new Date(todayMonday);
        fiveWeeksAgo.setDate(fiveWeeksAgo.getDate() - 4 * 7);
        const hasRecent = parsedRequests.some((r) => r.monday.getTime() >= fiveWeeksAgo.getTime());
        if (!hasRecent || maxMonday.getTime() > todayMonday.getTime()) {
          anchor = maxMonday;
        }
      } else if (maxMonday) {
        anchor = maxMonday;
      }

      if (anchor) {
        for (let offset = 4; offset >= 0; offset -= 1) {
          const d = new Date(anchor);
          d.setDate(d.getDate() - offset * 7);
          const key = getWeekKey(d);
          const meta = formatWeekMeta(d);
          chartData.push({
            key,
            semana: offset === 0 && todayMonday && key === getWeekKey(todayMonday) ? 'Esta sem.' : meta.label,
            rangoCompleto: meta.rangoCompleto,
            total: 0,
            completadas: 0,
            canceladas: 0,
          });
        }

        const bucketMap = new Map(chartData.map((b) => [b.key, b]));
        parsedRequests.forEach((item) => {
          const bucket = bucketMap.get(item.mondayKey);
          if (!bucket) return;
          bucket.total += 1;
          if (item.estado === 'Completado') bucket.completadas += 1;
          if (item.estado === 'Cancelado') bucket.canceladas += 1;
        });
      }
    }

    // ==========================================
    // 3. MODO: MES (Todos los meses del año para ver el año completo)
    // ==========================================
    else if (solicitudesPeriodo === 'mes') {
      let targetYear = new Date().getFullYear();
      let maxReqYear = null;
      stats.solicitudes.forEach((s) => {
        const rawDate = s.fechaInicio || s.fechaProgramada || s.createdAt;
        const dt = new Date(rawDate);
        if (!Number.isNaN(dt.getTime())) {
          const yr = dt.getFullYear();
          if (!maxReqYear || yr > maxReqYear) maxReqYear = yr;
        }
      });
      if (maxReqYear && maxReqYear > targetYear) {
        targetYear = maxReqYear;
      }

      for (let m = 0; m < 12; m += 1) {
        const key = `${targetYear}-${String(m + 1).padStart(2, '0')}`;
        chartData.push({
          key,
          semana: MESES_CORTOS[m],
          rangoCompleto: `${MESES_LARGOS[m]} ${targetYear}`,
          total: 0,
          completadas: 0,
          canceladas: 0,
        });
      }

      const bucketMap = new Map(chartData.map((b) => [b.key, b]));
      stats.solicitudes.forEach((s) => {
        const rawDate = s.fechaInicio || s.fechaProgramada || s.createdAt;
        const key = getMonthKey(rawDate);
        const bucket = bucketMap.get(key);
        if (!bucket) return;
        const estado = normalizarEstadoSolicitud(s.estado || s.status);
        bucket.total += 1;
        if (estado === 'Completado') bucket.completadas += 1;
        if (estado === 'Cancelado') bucket.canceladas += 1;
      });
    }

    // ==========================================
    // 4. MODO: AÑO (Últimos años comparativos)
    // ==========================================
    else if (solicitudesPeriodo === 'año') {
      const currentYear = new Date().getFullYear();
      const yearsSet = new Set([currentYear - 2, currentYear - 1, currentYear]);
      stats.solicitudes.forEach((s) => {
        const rawDate = s.fechaInicio || s.fechaProgramada || s.createdAt;
        const dt = new Date(rawDate);
        if (!Number.isNaN(dt.getTime())) {
          yearsSet.add(dt.getFullYear());
        }
      });

      const sortedYears = Array.from(yearsSet).sort((a, b) => a - b);
      const displayYears = sortedYears.slice(-5); // últimos 5 años

      chartData = displayYears.map((yr) => ({
        key: String(yr),
        semana: String(yr),
        rangoCompleto: `Año ${yr}`,
        total: 0,
        completadas: 0,
        canceladas: 0,
      }));

      const bucketMap = new Map(chartData.map((b) => [b.key, b]));
      stats.solicitudes.forEach((s) => {
        const rawDate = s.fechaInicio || s.fechaProgramada || s.createdAt;
        const key = getYearKey(rawDate);
        const bucket = bucketMap.get(key);
        if (!bucket) return;
        const estado = normalizarEstadoSolicitud(s.estado || s.status);
        bucket.total += 1;
        if (estado === 'Completado') bucket.completadas += 1;
        if (estado === 'Cancelado') bucket.canceladas += 1;
      });
    }

    return {
      total: filteredRequests.length,
      pendientes: countsByStatus.Pendiente,
      enProceso: countsByStatus['En Proceso'],
      completadas: countsByStatus.Completado,
      canceladas: countsByStatus.Cancelado,
      weeklyData: chartData,
    };
  }, [stats.solicitudes, solicitudesPeriodo]);

  // Métricas reales del módulo Novedades agrupadas por día, semana, mes o año
  const novedadesStats = useMemo(() => {
    const novedadesList = stats.novedades;
    let totalPorRevisar = 0;
    let totalRevisadas = 0;

    novedadesList.forEach((n) => {
      const estado = normalizarEstadoNovedad(n.estado || n.status);
      if (estado === 'Revisado') {
        totalRevisadas += 1;
      } else {
        totalPorRevisar += 1;
      }
    });

    let chartData = [];

    if (solicitudesPeriodo === 'dia') {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      let anchorDate = today;
      let maxDate = null;
      novedadesList.forEach((n) => {
        const rawDate = n.fecha || n.createdAt || n.updatedAt;
        const dt = new Date(rawDate);
        if (!Number.isNaN(dt.getTime())) {
          dt.setHours(0, 0, 0, 0);
          if (!maxDate || dt.getTime() > maxDate.getTime()) {
            maxDate = dt;
          }
        }
      });

      if (maxDate && maxDate.getTime() > today.getTime()) {
        anchorDate = maxDate;
      }

      for (let i = 6; i >= 0; i -= 1) {
        const d = new Date(anchorDate);
        d.setDate(d.getDate() - i);
        const key = getDayKey(d);
        const isToday = getDayKey(today) === key;
        const diaSem = DIAS_CORTOS[d.getDay()];

        chartData.push({
          key,
          semana: isToday ? 'Hoy' : `${diaSem} ${d.getDate()}`,
          rangoCompleto: `${diaSem} ${d.getDate()} de ${MESES_LARGOS[d.getMonth()]} ${d.getFullYear()}`,
          porRevisar: 0,
          revisado: 0,
        });
      }

      const bucketMap = new Map(chartData.map((b) => [b.key, b]));
      novedadesList.forEach((n) => {
        const rawDate = n.fecha || n.createdAt || n.updatedAt;
        const key = getDayKey(rawDate);
        const bucket = bucketMap.get(key);
        if (!bucket) return;
        const estado = normalizarEstadoNovedad(n.estado || n.status);
        if (estado === 'Revisado') bucket.revisado += 1;
        else bucket.porRevisar += 1;
      });
    } else if (solicitudesPeriodo === 'semana') {
      const parsedNovedades = [];
      let maxMonday = null;

      novedadesList.forEach((n) => {
        const estado = normalizarEstadoNovedad(n.estado || n.status);
        const rawDate = n.fecha || n.createdAt || n.updatedAt;
        const monday = getMondayOfWeek(rawDate);
        if (monday) {
          parsedNovedades.push({ estado, mondayKey: getWeekKey(monday), monday });
          if (!maxMonday || monday.getTime() > maxMonday.getTime()) {
            maxMonday = monday;
          }
        }
      });

      const todayMonday = getMondayOfWeek(new Date());
      let anchor = todayMonday;
      if (todayMonday && maxMonday) {
        const fiveWeeksAgo = new Date(todayMonday);
        fiveWeeksAgo.setDate(fiveWeeksAgo.getDate() - 4 * 7);
        const hasRecent = parsedNovedades.some((r) => r.monday.getTime() >= fiveWeeksAgo.getTime());
        if (!hasRecent || maxMonday.getTime() > todayMonday.getTime()) {
          anchor = maxMonday;
        }
      } else if (maxMonday) {
        anchor = maxMonday;
      }

      if (anchor) {
        for (let offset = 4; offset >= 0; offset -= 1) {
          const d = new Date(anchor);
          d.setDate(d.getDate() - offset * 7);
          const key = getWeekKey(d);
          const meta = formatWeekMeta(d);
          chartData.push({
            key,
            semana: offset === 0 && todayMonday && key === getWeekKey(todayMonday) ? 'Esta sem.' : meta.label,
            rangoCompleto: meta.rangoCompleto,
            porRevisar: 0,
            revisado: 0,
          });
        }

        const bucketMap = new Map(chartData.map((b) => [b.key, b]));
        parsedNovedades.forEach((item) => {
          const bucket = bucketMap.get(item.mondayKey);
          if (!bucket) return;
          if (item.estado === 'Revisado') bucket.revisado += 1;
          else bucket.porRevisar += 1;
        });
      }
    } else if (solicitudesPeriodo === 'mes') {
      let targetYear = new Date().getFullYear();
      let maxNovYear = null;
      novedadesList.forEach((n) => {
        const rawDate = n.fecha || n.createdAt || n.updatedAt;
        const dt = new Date(rawDate);
        if (!Number.isNaN(dt.getTime())) {
          const yr = dt.getFullYear();
          if (!maxNovYear || yr > maxNovYear) maxNovYear = yr;
        }
      });
      if (maxNovYear && maxNovYear > targetYear) {
        targetYear = maxNovYear;
      }

      for (let m = 0; m < 12; m += 1) {
        const key = `${targetYear}-${String(m + 1).padStart(2, '0')}`;
        chartData.push({
          key,
          semana: MESES_CORTOS[m],
          rangoCompleto: `${MESES_LARGOS[m]} ${targetYear}`,
          porRevisar: 0,
          revisado: 0,
        });
      }

      const bucketMap = new Map(chartData.map((b) => [b.key, b]));
      novedadesList.forEach((n) => {
        const rawDate = n.fecha || n.createdAt || n.updatedAt;
        const key = getMonthKey(rawDate);
        const bucket = bucketMap.get(key);
        if (!bucket) return;
        const estado = normalizarEstadoNovedad(n.estado || n.status);
        if (estado === 'Revisado') bucket.revisado += 1;
        else bucket.porRevisar += 1;
      });
    } else if (solicitudesPeriodo === 'año') {
      const currentYear = new Date().getFullYear();
      const yearsSet = new Set([currentYear - 2, currentYear - 1, currentYear]);
      novedadesList.forEach((n) => {
        const rawDate = n.fecha || n.createdAt || n.updatedAt;
        const dt = new Date(rawDate);
        if (!Number.isNaN(dt.getTime())) {
          yearsSet.add(dt.getFullYear());
        }
      });

      const sortedYears = Array.from(yearsSet).sort((a, b) => a - b);
      const displayYears = sortedYears.slice(-5);

      chartData = displayYears.map((yr) => ({
        key: String(yr),
        semana: String(yr),
        rangoCompleto: `Año ${yr}`,
        porRevisar: 0,
        revisado: 0,
      }));

      const bucketMap = new Map(chartData.map((b) => [b.key, b]));
      novedadesList.forEach((n) => {
        const rawDate = n.fecha || n.createdAt || n.updatedAt;
        const key = getYearKey(rawDate);
        const bucket = bucketMap.get(key);
        if (!bucket) return;
        const estado = normalizarEstadoNovedad(n.estado || n.status);
        if (estado === 'Revisado') bucket.revisado += 1;
        else bucket.porRevisar += 1;
      });
    }

    return {
      chartData,
      totalNovedades: novedadesList.length,
      totalPorRevisar,
      totalRevisadas,
    };
  }, [stats.novedades, solicitudesPeriodo]);

  // Ranking real de todos los conductores calculado por su calificación y viajes desde solicitudes
  const todosConductores = useMemo(() => {
    const solicitudesList = Array.isArray(stats.solicitudes) ? stats.solicitudes : [];

    // Agrupar calificaciones y viajes por conductorId a partir de las solicitudes reales
    const metricsByDriver = new Map();
    solicitudesList.forEach((sol) => {
      const rawCond = sol.conductorAsignado ?? sol.conductor;
      const dId =
        typeof rawCond === 'object' && rawCond !== null
          ? String(rawCond._id || rawCond.id || '')
          : String(rawCond || '');
      if (!dId) return;

      const entry = metricsByDriver.get(dId) || { sumRating: 0, countRating: 0, trips: 0 };

      const estadoNorm = String(sol.estado || '').trim().toUpperCase();
      if (estadoNorm === 'COMPLETADO' || estadoNorm === 'COMPLETADA' || estadoNorm === 'FINALIZADO' || estadoNorm === 'FINALIZADA') {
        entry.trips += 1;
      }

      const rawRating = sol.calificacionConductor ?? sol.calificacion;
      const numRating = Number(rawRating);
      if (rawRating !== null && rawRating !== undefined && rawRating !== '' && !Number.isNaN(numRating) && numRating >= 1 && numRating <= 5) {
        entry.sumRating += numRating;
        entry.countRating += 1;
      }

      metricsByDriver.set(dId, entry);
    });

    const parsed = stats.conductores.map((driver) => {
      const driverId = String(extractDriverId(driver) || driver._id || driver.id || '');
      const metrics = metricsByDriver.get(driverId);

      const ratingFromDriver =
        parseRatingValue(driver.ratingPromedio) ??
        parseRatingValue(driver.calificacionPromedio) ??
        parseRatingValue(driver.calificacion) ??
        parseRatingValue(driver.rating) ??
        parseRatingValue(driver.puntuacion);

      const rating =
        metrics && metrics.countRating > 0
          ? Number((metrics.sumRating / metrics.countRating).toFixed(1))
          : ratingFromDriver;

      const tripsFromDriver =
        Number(driver.totalViajes) ||
        Number(driver.serviciosRealizados) ||
        Number(driver.serviciosCompletados) ||
        Number(driver.viajes) ||
        0;

      const totalViajes = metrics && metrics.trips > 0 ? metrics.trips : tripsFromDriver;

      const nombre = resolveUserFullName(driver, 'Conductor');
      const rawDate = driver.updatedAt || driver.createdAt || null;

      return {
        id: driverId,
        nombre,
        rating,
        totalViajes,
        activo: driver.activo ?? true,
        rawDate,
      };
    });

    parsed.sort((a, b) => {
      const rA = a.rating ?? -1;
      const rB = b.rating ?? -1;
      if (rB !== rA) return rB - rA;
      return b.totalViajes - a.totalViajes;
    });

    return parsed;
  }, [stats.conductores, stats.solicitudes]);

  const topConductores = useMemo(() => todosConductores.slice(0, 5), [todosConductores]);

  // Todos los comentarios y calificaciones dejados por clientes desde la app móvil
  const todosComentarios = useMemo(() => {
    const conFeedback = stats.solicitudes.filter((s) => {
      const tieneComentario = typeof s.comentarioCliente === 'string' && s.comentarioCliente.trim().length > 0;
      const tieneCalificacion = (s.calificacionConductor !== null && s.calificacionConductor !== undefined) ||
        (s.calificacion !== null && s.calificacion !== undefined);
      return tieneComentario || tieneCalificacion;
    });

    conFeedback.sort((a, b) => {
      const dateA = new Date(a.updatedAt || a.fechaFin || a.fechaInicio || a.createdAt || 0).getTime();
      const dateB = new Date(b.updatedAt || b.fechaFin || b.fechaInicio || b.createdAt || 0).getTime();
      return dateB - dateA;
    });

    return conFeedback.map((s) => {
      const clienteNombre = resolveUserFullName(s.cliente, 'Cliente');
      const conductorNombre = s.conductorAsignado
        ? resolveUserFullName(s.conductorAsignado, 'Conductor')
        : s.conductor
        ? resolveUserFullName(s.conductor, 'Conductor')
        : 'Sin asignar';
      const rating = Number(s.calificacionConductor ?? s.calificacion ?? 5);
      const comentario = s.comentarioCliente && s.comentarioCliente.trim().length > 0
        ? s.comentarioCliente.trim()
        : 'Servicio finalizado con éxito sin comentarios adicionales.';
      const rawDate = s.updatedAt || s.fechaFin || s.fechaInicio || s.createdAt;
      const codigo = s.codigo || (s._id ? `#${String(s._id).slice(-5).toUpperCase()}` : '');

      return {
        id: s._id || s.id,
        codigo,
        cliente: clienteNombre,
        conductor: conductorNombre,
        rating: Math.max(1, Math.min(5, rating)),
        comentario,
        fecha: formatRelativeTime(rawDate),
        rawDate,
      };
    });
  }, [stats.solicitudes]);

  const comentariosClientes = useMemo(() => todosComentarios.slice(0, 5), [todosComentarios]);

  // Datos filtrados y paginados para el modal activo (Conductores o Comentarios)
  const MODAL_PAGE_SIZE = 5;
  const modalFilteredItems = useMemo(() => {
    if (!activeModal) return [];
    const source = activeModal === 'conductores' ? todosConductores : todosComentarios;
    const q = modalSearch.trim().toLowerCase();
    const now = Date.now();
    const daysLimit = modalDays !== 'all' ? Number(modalDays) : null;

    return source.filter((item) => {
      if (daysLimit && item.rawDate) {
        const ts = new Date(item.rawDate).getTime();
        if (!Number.isNaN(ts)) {
          const diffDays = (now - ts) / (1000 * 60 * 60 * 24);
          if (diffDays > daysLimit) return false;
        }
      }
      if (!q) return true;
      if (activeModal === 'conductores') {
        const corpus = [
          item.nombre,
          item.activo ? 'disponible activo' : 'inactivo',
          item.rating !== null && item.rating !== undefined ? String(Number(item.rating).toFixed(1)) : 'sin calificaciones',
          `${item.totalViajes} viajes`,
        ].join(' ').toLowerCase();
        return corpus.includes(q);
      }
      const corpus = [
        item.cliente,
        item.conductor,
        item.codigo,
        item.comentario,
        String(item.rating),
        item.fecha,
      ].join(' ').toLowerCase();
      return corpus.includes(q);
    });
  }, [activeModal, todosConductores, todosComentarios, modalSearch, modalDays]);

  const modalTotalPages = Math.max(1, Math.ceil(modalFilteredItems.length / MODAL_PAGE_SIZE));
  const modalSafePage = Math.min(modalPage, modalTotalPages);
  const modalPaginatedItems = useMemo(() => {
    const start = (modalSafePage - 1) * MODAL_PAGE_SIZE;
    return modalFilteredItems.slice(start, start + MODAL_PAGE_SIZE);
  }, [modalFilteredItems, modalSafePage]);

  // Tarjetas principales superiores con datos reales del negocio
  const kpiCards = useMemo(() => {
    const totalSolicitudes = stats.solicitudes.length;
    const completadas = stats.solicitudes.filter(
      (s) => normalizarEstadoSolicitud(s.estado || s.status) === 'Completado'
    ).length;
    const conductoresActivos = stats.conductores.filter((d) => d.activo !== false).length;
    const novedadesPendientes = novedadesStats.totalPorRevisar;

    return [
      {
        id: 'kpi-conductores',
        title: 'Conductores Registrados',
        value: stats.conductores.length,
        subtitle: `${conductoresActivos} activos actualmente`,
        accent: brandColors.primary,
        icon: (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
          </svg>
        ),
      },
      {
        id: 'kpi-solicitudes',
        title: 'Solicitudes Totales',
        value: totalSolicitudes,
        subtitle: `${completadas} viajes completados`,
        accent: brandColors.accent,
        icon: (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect width="18" height="18" x="3" y="3" rx="2" />
            <path d="m9 12 2 2 4-4" />
          </svg>
        ),
      },
      {
        id: 'kpi-novedades',
        title: 'Novedades Activas',
        value: novedadesStats.totalNovedades,
        subtitle: `${novedadesPendientes} por atender`,
        accent: '#EF4444',
        icon: (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
        ),
      },
      {
        id: 'kpi-tasa-exito',
        title: 'Tasa de Cumplimiento',
        value: totalSolicitudes > 0 ? `${Math.round((completadas / totalSolicitudes) * 100)}%` : '0%',
        subtitle: 'Servicios finalizados con éxito',
        accent: '#10B981',
        icon: (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
            <polyline points="22 4 12 14.01 9 11.01" />
          </svg>
        ),
      },
    ];
  }, [stats.conductores, stats.solicitudes, novedadesStats]);

  return (
    <div
      className="w-full max-w-350 mx-auto px-3 sm:px-5 pb-12 flex flex-col gap-5 sm:gap-6 pt-4 sm:pt-5 overflow-x-hidden"
      style={{
        fontFamily: 'Arial, Helvetica, sans-serif',
      }}
    >
      {/* ── Tarjetas KPI Superiores ── */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 w-full">
        {kpiCards.map((kpi) => (
          <div
            key={kpi.id}
            className="p-4 sm:p-5"
            style={{
              background: '#ffffff',
              borderRadius: 20,
              border: '1px solid rgba(1, 37, 56, 0.08)',
              boxShadow: '0 8px 22px rgba(1, 37, 56, 0.03)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 14,
            }}
          >
            <div>
              <p style={{ margin: 0, fontSize: 12.5, fontWeight: 600, color: brandColors.textMuted }}>
                {kpi.title}
              </p>
              <h3
                style={{
                  margin: '4px 0',
                  fontSize: 24,
                  fontWeight: 800,
                  color: brandColors.primaryDark,
                  fontFamily: 'Arial, Helvetica, sans-serif',
                }}
              >
                {kpi.value}
              </h3>
              <p style={{ margin: 0, fontSize: 11.5, fontWeight: 500, color: brandColors.textMuted }}>
                {kpi.subtitle}
              </p>
            </div>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 14,
                background: `${kpi.accent}15`,
                color: kpi.accent,
                display: 'grid',
                placeItems: 'center',
                flexShrink: 0,
              }}
            >
              {kpi.icon}
            </div>
          </div>
        ))}
      </section>

      {/* ── Fila de Gráficos Principales ── */}
      <section className="grid grid-cols-1 xl:grid-cols-2 gap-4 sm:gap-5 w-full min-w-0">
        {/* Gráfica 1: Módulo Solicitudes (Total, Completadas y Canceladas agrupadas por Día, Semana, Mes o Año) */}
        <article
          className="p-4 sm:p-6 w-full min-w-0"
          style={{
            background: '#ffffff',
            borderRadius: 24,
            border: '1px solid rgba(1, 37, 56, 0.08)',
            boxShadow: '0 12px 28px rgba(1, 37, 56, 0.04)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-3">
            <div>
              <h2
                style={{
                  margin: 0,
                  fontSize: 18,
                  fontWeight: 700,
                  color: brandColors.primaryDark,
                  fontFamily: 'Arial, Helvetica, sans-serif',
                }}
              >
                Solicitudes por {solicitudesPeriodo === 'dia' ? 'Día' : solicitudesPeriodo === 'semana' ? 'Semana' : solicitudesPeriodo === 'mes' ? 'Mes' : 'Año'}
              </h2>
              <p style={{ margin: '4px 0 0', color: brandColors.textMuted, fontSize: 13 }}>
                Comparativa {solicitudesPeriodo === 'dia' ? 'diaria' : solicitudesPeriodo === 'semana' ? 'semanal' : solicitudesPeriodo === 'mes' ? 'mensual' : 'anual'} de totales, completadas y canceladas
              </p>
            </div>

            <Link
              to="/service-requests"
              className="self-start sm:self-auto"
              style={{
                fontSize: 12,
                fontWeight: 700,
                color: brandColors.accent,
                textDecoration: 'none',
                whiteSpace: 'nowrap',
              }}
            >
              Ver →
            </Link>
          </div>

          <div style={{ width: '100%', height: 230, minHeight: 230 }}>
            {loading && stats.solicitudes.length === 0 ? (
              <div style={{ height: '100%', display: 'grid', placeItems: 'center', color: '#94a3b8', fontSize: 13.5 }}>
                Cargando datos de solicitudes...
              </div>
            ) : stats.solicitudes.length === 0 ? (
              <div style={{ height: '100%', display: 'grid', placeItems: 'center', color: '#94a3b8', fontSize: 13.5 }}>
                No hay solicitudes registradas actualmente.
              </div>
            ) : solicitudesChartType === 'area' ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={solicitudesWeeklyStats.weeklyData} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="solicitudesTotalGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={brandColors.primary} stopOpacity={0.3} />
                      <stop offset="95%" stopColor={brandColors.primary} stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="solicitudesCompGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={brandColors.accent} stopOpacity={0.3} />
                      <stop offset="95%" stopColor={brandColors.accent} stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="solicitudesCancGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={brandColors.primaryDark} stopOpacity={0.25} />
                      <stop offset="95%" stopColor={brandColors.primaryDark} stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(1, 37, 56, 0.06)" />
                  <XAxis
                    dataKey="semana"
                    tickLine={false}
                    axisLine={{ stroke: 'rgba(1, 37, 56, 0.1)' }}
                    tick={{ fill: '#64748B', fontSize: 12, fontWeight: 600 }}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: '#94a3b8', fontSize: 11 }}
                    allowDecimals={false}
                  />
                  <Tooltip content={<CustomChartTooltip />} />
                  <Legend
                    verticalAlign="top"
                    align="right"
                    wrapperStyle={{ paddingBottom: 8, fontSize: 12, fontWeight: 600 }}
                  />
                  <Area
                    type="monotone"
                    dataKey="total"
                    name="Total"
                    stroke={brandColors.primary}
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#solicitudesTotalGrad)"
                    dot={{ r: 4, fill: '#ffffff', stroke: brandColors.primary, strokeWidth: 2 }}
                    activeDot={{ r: 6, fill: brandColors.primary }}
                    isAnimationActive={false}
                  />
                  <Area
                    type="monotone"
                    dataKey="completadas"
                    name="Completadas"
                    stroke={brandColors.accent}
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#solicitudesCompGrad)"
                    dot={{ r: 4, fill: '#ffffff', stroke: brandColors.accent, strokeWidth: 2 }}
                    activeDot={{ r: 6, fill: brandColors.accent }}
                    isAnimationActive={false}
                  />
                  <Area
                    type="monotone"
                    dataKey="canceladas"
                    name="Canceladas"
                    stroke={brandColors.primaryDark}
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#solicitudesCancGrad)"
                    dot={{ r: 4, fill: '#ffffff', stroke: brandColors.primaryDark, strokeWidth: 2 }}
                    activeDot={{ r: 6, fill: brandColors.primaryDark }}
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={solicitudesWeeklyStats.weeklyData} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(1, 37, 56, 0.06)" />
                  <XAxis
                    dataKey="semana"
                    tickLine={false}
                    axisLine={{ stroke: 'rgba(1, 37, 56, 0.1)' }}
                    tick={{ fill: '#64748B', fontSize: 12, fontWeight: 600 }}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: '#94a3b8', fontSize: 11 }}
                    allowDecimals={false}
                  />
                  <Tooltip content={<CustomChartTooltip />} />
                  <Legend
                    verticalAlign="top"
                    align="right"
                    wrapperStyle={{ paddingBottom: 8, fontSize: 12, fontWeight: 600 }}
                  />
                  <Bar dataKey="total" name="Total" fill={brandColors.primary} radius={[8, 8, 0, 0]} maxBarSize={28} isAnimationActive={false} />
                  <Bar dataKey="completadas" name="Completadas" fill={brandColors.accent} radius={[8, 8, 0, 0]} maxBarSize={28} isAnimationActive={false} />
                  <Bar dataKey="canceladas" name="Canceladas" fill={brandColors.primaryDark} radius={[8, 8, 0, 0]} maxBarSize={28} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-3" style={{ borderTop: '1px solid #f1f5f9' }}>
            <div
              style={{
                background: 'rgba(27, 118, 142, 0.1)',
                border: '1px solid rgba(27, 118, 142, 0.25)',
                borderRadius: 12,
                padding: '8px 10px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 6,
              }}
            >
              <span style={{ fontSize: 11.5, fontWeight: 600, color: brandColors.primary }}>Total</span>
              <span style={{ fontSize: 13, fontWeight: 800, color: brandColors.primaryDark }}>{solicitudesWeeklyStats.total}</span>
            </div>
            <div
              style={{
                background: '#f8fafc',
                border: '1px solid rgba(1, 37, 56, 0.08)',
                borderRadius: 12,
                padding: '8px 10px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 6,
              }}
            >
              <span style={{ fontSize: 11.5, fontWeight: 600, color: '#475569' }}>Pend. / Proc.</span>
              <span style={{ fontSize: 13, fontWeight: 800, color: brandColors.primaryDark }}>
                {solicitudesWeeklyStats.pendientes + solicitudesWeeklyStats.enProceso}
              </span>
            </div>
            <div
              style={{
                background: 'rgba(251, 152, 51, 0.12)',
                border: '1px solid rgba(251, 152, 51, 0.35)',
                borderRadius: 12,
                padding: '8px 10px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 6,
              }}
            >
              <span style={{ fontSize: 11.5, fontWeight: 600, color: '#C2610C' }}>Completadas</span>
              <span style={{ fontSize: 13, fontWeight: 800, color: brandColors.primaryDark }}>{solicitudesWeeklyStats.completadas}</span>
            </div>
            <div
              style={{
                background: 'rgba(1, 37, 56, 0.06)',
                border: '1px solid rgba(1, 37, 56, 0.16)',
                borderRadius: 12,
                padding: '8px 10px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 6,
              }}
            >
              <span style={{ fontSize: 11.5, fontWeight: 600, color: brandColors.primaryDark }}>Canceladas</span>
              <span style={{ fontSize: 13, fontWeight: 800, color: brandColors.primaryDark }}>{solicitudesWeeklyStats.canceladas}</span>
            </div>
          </div>
        </article>

        {/* Gráfica 2: Módulo Novedades (Barras por Prioridad y Estado con colores oficiales del proyecto) */}
        <article
          className="p-4 sm:p-6 w-full min-w-0"
          style={{
            background: '#ffffff',
            borderRadius: 24,
            border: '1px solid rgba(1, 37, 56, 0.08)',
            boxShadow: '0 12px 28px rgba(1, 37, 56, 0.04)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <div className="flex flex-col gap-3 mb-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  style={{
                    margin: 0,
                    fontSize: 18,
                    fontWeight: 700,
                    color: brandColors.primaryDark,
                    fontFamily: 'Arial, Helvetica, sans-serif',
                  }}
                >
                  Novedades Operacionales
                </h2>
                <p style={{ margin: '4px 0 0', color: brandColors.textMuted, fontSize: 13 }}>
                  Comparativa {solicitudesPeriodo === 'dia' ? 'diaria' : solicitudesPeriodo === 'semana' ? 'semanal' : solicitudesPeriodo === 'mes' ? 'mensual' : 'anual'} por estado de atención
                </p>
              </div>

              <Link
                to="/incidents"
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  color: brandColors.accent,
                  textDecoration: 'none',
                  whiteSpace: 'nowrap',
                  paddingTop: 2,
                }}
              >
                Ver →
              </Link>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              {/* Selector de Período: Día | Semana | Mes | Año (actualiza ambas gráficas) */}
              <div
                role="group"
                aria-label="Seleccionar período de agrupación"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  background: '#f1f5f9',
                  padding: 3,
                  borderRadius: 10,
                  border: '1px solid rgba(1, 37, 56, 0.06)',
                }}
              >
                {[
                  { id: 'dia', label: 'Día' },
                  { id: 'semana', label: 'Semana' },
                  { id: 'mes', label: 'Mes' },
                  { id: 'año', label: 'Año' },
                ].map((item) => {
                  const isActive = solicitudesPeriodo === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSolicitudesPeriodo(item.id)}
                      style={{
                        border: 'none',
                        borderRadius: 8,
                        padding: '4px 8px',
                        fontSize: 11.5,
                        fontWeight: 700,
                        cursor: 'pointer',
                        background: isActive ? brandColors.primaryDark : 'transparent',
                        color: isActive ? '#ffffff' : brandColors.textMuted,
                        transition: 'all 0.15s ease',
                      }}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>

              {/* Selector de tipo de gráfico: Líneas / Barras (actualiza ambas gráficas) */}
              <div
                role="group"
                aria-label="Cambiar tipo de gráfico"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  background: '#f1f5f9',
                  padding: 3,
                  borderRadius: 10,
                  border: '1px solid rgba(1, 37, 56, 0.06)',
                }}
              >
                <button
                  type="button"
                  onClick={() => setSolicitudesChartType('area')}
                  style={{
                    border: 'none',
                    borderRadius: 8,
                    padding: '4px 9px',
                    fontSize: 11.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    background: solicitudesChartType === 'area' ? brandColors.primary : 'transparent',
                    color: solicitudesChartType === 'area' ? '#ffffff' : brandColors.textMuted,
                    transition: 'all 0.15s ease',
                  }}
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M3 17l6-6 4 4 8-8" />
                    <path d="M3 21h18" />
                  </svg>
                  <span>Líneas</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSolicitudesChartType('bar')}
                  style={{
                    border: 'none',
                    borderRadius: 8,
                    padding: '4px 9px',
                    fontSize: 11.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    background: solicitudesChartType === 'bar' ? brandColors.primary : 'transparent',
                    color: solicitudesChartType === 'bar' ? '#ffffff' : brandColors.textMuted,
                    transition: 'all 0.15s ease',
                  }}
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <line x1="18" y1="20" x2="18" y2="10" />
                    <line x1="12" y1="20" x2="12" y2="4" />
                    <line x1="6" y1="20" x2="6" y2="14" />
                  </svg>
                  <span>Barras</span>
                </button>
              </div>
            </div>
          </div>

          <div style={{ width: '100%', height: 230, minHeight: 230 }}>
            {loading && stats.novedades.length === 0 ? (
              <div style={{ height: '100%', display: 'grid', placeItems: 'center', color: '#94a3b8', fontSize: 13.5 }}>
                Cargando datos de novedades...
              </div>
            ) : stats.novedades.length === 0 ? (
              <div style={{ height: '100%', display: 'grid', placeItems: 'center', color: '#94a3b8', fontSize: 13.5 }}>
                No hay novedades registradas en el sistema.
              </div>
            ) : solicitudesChartType === 'area' ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={novedadesStats.chartData} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="novedadesPorRevisarGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={brandColors.accent} stopOpacity={0.3} />
                      <stop offset="95%" stopColor={brandColors.accent} stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="novedadesRevisadasGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={brandColors.primary} stopOpacity={0.3} />
                      <stop offset="95%" stopColor={brandColors.primary} stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(1, 37, 56, 0.06)" />
                  <XAxis
                    dataKey="semana"
                    tickLine={false}
                    axisLine={{ stroke: 'rgba(1, 37, 56, 0.1)' }}
                    tick={{ fill: '#64748B', fontSize: 12, fontWeight: 600 }}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: '#94a3b8', fontSize: 11 }}
                    allowDecimals={false}
                  />
                  <Tooltip content={<CustomChartTooltip />} />
                  <Legend
                    verticalAlign="top"
                    align="right"
                    wrapperStyle={{ paddingBottom: 8, fontSize: 12, fontWeight: 600 }}
                  />
                  <Area
                    type="monotone"
                    dataKey="porRevisar"
                    name="Por revisar"
                    stroke={brandColors.accent}
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#novedadesPorRevisarGrad)"
                    dot={{ r: 4, fill: '#ffffff', stroke: brandColors.accent, strokeWidth: 2 }}
                    activeDot={{ r: 6, fill: brandColors.accent }}
                    isAnimationActive={false}
                  />
                  <Area
                    type="monotone"
                    dataKey="revisado"
                    name="Revisadas"
                    stroke={brandColors.primary}
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#novedadesRevisadasGrad)"
                    dot={{ r: 4, fill: '#ffffff', stroke: brandColors.primary, strokeWidth: 2 }}
                    activeDot={{ r: 6, fill: brandColors.primary }}
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={novedadesStats.chartData} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(1, 37, 56, 0.06)" />
                  <XAxis
                    dataKey="semana"
                    tickLine={false}
                    axisLine={{ stroke: 'rgba(1, 37, 56, 0.1)' }}
                    tick={{ fill: '#64748B', fontSize: 12, fontWeight: 600 }}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: '#94a3b8', fontSize: 11 }}
                    allowDecimals={false}
                  />
                  <Tooltip content={<CustomChartTooltip />} />
                  <Legend
                    verticalAlign="top"
                    align="right"
                    wrapperStyle={{ paddingBottom: 8, fontSize: 12, fontWeight: 600 }}
                  />
                  <Bar dataKey="porRevisar" name="Por revisar" fill={brandColors.accent} radius={[8, 8, 0, 0]} maxBarSize={32} isAnimationActive={false} />
                  <Bar dataKey="revisado" name="Revisadas" fill={brandColors.primary} radius={[8, 8, 0, 0]} maxBarSize={32} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-3" style={{ borderTop: '1px solid #f1f5f9' }}>
            <div
              style={{
                background: '#f8fafc',
                border: '1px solid rgba(1, 37, 56, 0.08)',
                borderRadius: 12,
                padding: '8px 10px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 6,
              }}
            >
              <span style={{ fontSize: 11.5, fontWeight: 600, color: '#475569' }}>Total</span>
              <span style={{ fontSize: 13, fontWeight: 800, color: brandColors.primaryDark }}>{novedadesStats.totalNovedades}</span>
            </div>
            <div
              style={{
                background: 'rgba(251, 152, 51, 0.12)',
                border: '1px solid rgba(251, 152, 51, 0.35)',
                borderRadius: 12,
                padding: '8px 10px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 6,
              }}
            >
              <span style={{ fontSize: 11.5, fontWeight: 600, color: '#C2610C' }}>Por revisar</span>
              <span style={{ fontSize: 13, fontWeight: 800, color: brandColors.primaryDark }}>{novedadesStats.totalPorRevisar}</span>
            </div>
            <div
              style={{
                background: 'rgba(27, 118, 142, 0.1)',
                border: '1px solid rgba(27, 118, 142, 0.25)',
                borderRadius: 12,
                padding: '8px 10px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 6,
              }}
            >
              <span style={{ fontSize: 11.5, fontWeight: 600, color: brandColors.primary }}>Revisadas</span>
              <span style={{ fontSize: 13, fontWeight: 800, color: brandColors.primaryDark }}>{novedadesStats.totalRevisadas}</span>
            </div>
          </div>
        </article>
      </section>

      {/* ── Fila de Tablas y Rankings Inferiores ── */}
      <section className="grid grid-cols-1 xl:grid-cols-2 gap-4 sm:gap-5 w-full min-w-0">
        {/* Tabla: Top 5 Conductores con Mejor Calificación */}
        <article
          className="p-4 sm:p-6 w-full min-w-0"
          style={{
            background: '#ffffff',
            borderRadius: 24,
            border: '1px solid rgba(1, 37, 56, 0.08)',
            boxShadow: '0 12px 28px rgba(1, 37, 56, 0.04)',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 mb-4">
            <div>
              <h2
                style={{
                  margin: 0,
                  fontSize: 17,
                  fontWeight: 700,
                  color: brandColors.primaryDark,
                  fontFamily: 'Arial, Helvetica, sans-serif',
                }}
              >
                Conductores Mejor Valorados
              </h2>
              <p style={{ margin: '3px 0 0', color: brandColors.textMuted, fontSize: 12.5 }}>
                Top 5 según promedio de calificaciones y servicios realizados
              </p>
            </div>
            <button
              type="button"
              onClick={() => openListModal('conductores')}
              className="self-start sm:self-auto"
              style={{
                fontSize: 12,
                fontWeight: 700,
                color: brandColors.accent,
                background: 'transparent',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              Ver todos →
            </button>
          </div>

          <div className="w-full overflow-x-auto">
            <table style={{ width: '100%', minWidth: 280, borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <th style={{ padding: '8px 6px', fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    #
                  </th>
                  <th style={{ padding: '8px 6px', fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Conductor
                  </th>
                  <th style={{ padding: '8px 6px', fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', textAlign: 'center' }}>
                    Valoración
                  </th>
                  <th style={{ padding: '8px 6px', fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', textAlign: 'right' }}>
                    Viajes
                  </th>
                </tr>
              </thead>
              <tbody>
                {loading && topConductores.length === 0 ? (
                  <tr>
                    <td colSpan={4} style={{ padding: '24px 0', textAlign: 'center', color: '#94a3b8', fontSize: 13 }}>
                      Cargando conductores...
                    </td>
                  </tr>
                ) : topConductores.length === 0 ? (
                  <tr>
                    <td colSpan={4} style={{ padding: '24px 0', textAlign: 'center', color: '#94a3b8', fontSize: 13 }}>
                      No hay conductores disponibles actualmente.
                    </td>
                  </tr>
                ) : (
                  topConductores.map((driver, idx) => (
                    <tr
                      key={driver.id || idx}
                      style={{
                        borderBottom: idx === topConductores.length - 1 ? 'none' : '1px solid #f8fafc',
                        transition: 'background-color 0.15s ease',
                      }}
                    >
                      <td style={{ padding: '12px 6px', fontSize: 12, fontWeight: 700, color: idx === 0 ? brandColors.accent : brandColors.primary }}>
                        {idx + 1}
                      </td>
                      <td style={{ padding: '12px 6px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div
                            style={{
                              width: 32,
                              height: 32,
                              borderRadius: '50%',
                              background: idx === 0 ? 'rgba(251, 152, 51, 0.15)' : 'rgba(27, 118, 142, 0.12)',
                              color: idx === 0 ? brandColors.accentDark : brandColors.primary,
                              display: 'grid',
                              placeItems: 'center',
                              fontWeight: 800,
                              fontSize: 12.5,
                              flexShrink: 0,
                            }}
                          >
                            {driver.nombre.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: brandColors.primaryDark }}>
                              {driver.nombre}
                            </p>
                            <p style={{ margin: 0, fontSize: 11, color: driver.activo ? '#10B981' : '#94A3B8' }}>
                              {driver.activo ? 'Disponible' : 'Inactivo'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td style={{ padding: '12px 6px', textAlign: 'center' }}>
                        <StarRating rating={driver.rating} />
                      </td>
                      <td style={{ padding: '12px 6px', textAlign: 'right', fontSize: 13, fontWeight: 700, color: brandColors.primaryDark }}>
                        {driver.totalViajes}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </article>

        {/* Card: Comentarios y Reseñas de Clientes desde la App Móvil */}
        <article
          className="p-4 sm:p-6 w-full min-w-0"
          style={{
            background: '#ffffff',
            borderRadius: 24,
            border: '1px solid rgba(1, 37, 56, 0.08)',
            boxShadow: '0 12px 28px rgba(1, 37, 56, 0.04)',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 mb-4">
            <div>
              <h2
                style={{
                  margin: 0,
                  fontSize: 17,
                  fontWeight: 700,
                  color: brandColors.primaryDark,
                  fontFamily: 'Arial, Helvetica, sans-serif',
                }}
              >
                Comentarios de Clientes
              </h2>
              <p style={{ margin: '3px 0 0', color: brandColors.textMuted, fontSize: 12.5 }}>
                Calificaciones y opiniones recibidas desde la app móvil
              </p>
            </div>
            <button
              type="button"
              onClick={() => openListModal('comentarios')}
              className="self-start sm:self-auto"
              style={{
                fontSize: 12,
                fontWeight: 700,
                color: brandColors.accent,
                background: 'transparent',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              Ver todos →
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {loading && comentariosClientes.length === 0 ? (
              <div style={{ padding: '24px 0', textAlign: 'center', color: '#94a3b8', fontSize: 13 }}>
                Cargando comentarios...
              </div>
            ) : comentariosClientes.length === 0 ? (
              <div style={{ padding: '24px 0', textAlign: 'center', color: '#94a3b8', fontSize: 13 }}>
                Aún no hay comentarios ni calificaciones registradas desde la app móvil.
              </div>
            ) : (
              comentariosClientes.map((item, idx) => {
                return (
                  <div
                    key={item.id || idx}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                      padding: '12px 14px',
                      borderRadius: 14,
                      background: '#f8fafc',
                      border: '1px solid rgba(1, 37, 56, 0.05)',
                      transition: 'transform 0.15s ease',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                        <div
                          style={{
                            width: 32,
                            height: 32,
                            borderRadius: '50%',
                            background: 'rgba(27, 118, 142, 0.12)',
                            color: brandColors.primary,
                            display: 'grid',
                            placeItems: 'center',
                            fontWeight: 800,
                            fontSize: 12,
                            flexShrink: 0,
                          }}
                        >
                          {item.cliente.charAt(0).toUpperCase()}
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <p
                            style={{
                              margin: 0,
                              fontSize: 13,
                              fontWeight: 700,
                              color: brandColors.primaryDark,
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {item.cliente}
                          </p>
                          <p style={{ margin: '1px 0 0', fontSize: 11, color: '#64748B' }}>
                            Conductor: <strong style={{ color: brandColors.primaryDark }}>{item.conductor}</strong>
                            {item.codigo && <span style={{ marginLeft: 6, color: '#94a3b8' }}>({item.codigo})</span>}
                          </p>
                        </div>
                      </div>

                      <div style={{ textAlign: 'right', flexShrink: 0 }}>
                        <StarRating rating={item.rating} />
                        <p style={{ margin: '3px 0 0', fontSize: 10.5, color: '#94a3b8' }}>{item.fecha}</p>
                      </div>
                    </div>

                    <div
                      style={{
                        fontSize: 12,
                        color: '#334155',
                        background: '#ffffff',
                        padding: '8px 12px',
                        borderRadius: 10,
                        border: '1px solid rgba(1, 37, 56, 0.04)',
                        fontStyle: 'italic',
                        lineHeight: 1.45,
                      }}
                    >
                      “{item.comentario}”
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </article>
      </section>

      {/* ── Modal idéntico para "Conductores Mejor Valorados" o "Comentarios de Clientes" ── */}
      {activeModal && (
        <div
          className="mc-modal-overlay"
          onClick={closeListModal}
        >
          <div
            className="mc-modal"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            style={{ width: 'min(680px, calc(100% - 28px))', borderRadius: 20 }}
          >
            {/* Encabezado: Título y botón de cerrar */}
            <div className="mc-modal-header" style={{ padding: '16px 22px' }}>
              <div>
                <p className="mc-modal-subtitle">Dashboard</p>
                <h2 className="mc-modal-title" style={{ fontSize: 20 }}>
                  {activeModal === 'conductores' ? 'Conductores Mejor Valorados' : 'Comentarios de Clientes'}
                </h2>
                <p className="mc-modal-desc" style={{ marginTop: 2, fontSize: 12.5 }}>
                  {activeModal === 'conductores'
                    ? 'Listado completo según promedio de calificaciones y servicios realizados.'
                    : 'Listado completo de calificaciones y opiniones recibidas desde la app móvil.'}
                </p>
              </div>
              <button
                type="button"
                className="mc-modal-close"
                onClick={closeListModal}
                aria-label="Cerrar modal"
              >
                ✕
              </button>
            </div>

            {/* Cuerpo: Buscador + Filtro por días + Contenido + Paginador */}
            <div className="mc-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: '16px 22px' }}>
              {/* Barra de buscador y filtro por días */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
                <div
                  style={{
                    flex: '1 1 240px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    height: 38,
                    padding: '0 12px',
                    borderRadius: 10,
                    background: '#f8fafc',
                    border: '1px solid #e2e8f0',
                  }}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="11" cy="11" r="8" />
                    <path d="m21 21-4.3-4.3" />
                  </svg>
                  <input
                    type="text"
                    value={modalSearch}
                    onChange={(e) => {
                      setModalSearch(e.target.value);
                      setModalPage(1);
                    }}
                    placeholder={
                      activeModal === 'conductores'
                        ? 'Buscar por nombre, valoración, viajes o estado...'
                        : 'Buscar por cliente, conductor, código, calificación o comentario...'
                    }
                    style={{
                      width: '100%',
                      border: 'none',
                      background: 'transparent',
                      fontSize: 13,
                      color: '#334155',
                      outline: 'none',
                    }}
                  />
                </div>

                <select
                  value={modalDays}
                  onChange={(e) => {
                    setModalDays(e.target.value);
                    setModalPage(1);
                  }}
                  aria-label="Filtrar por días"
                  style={{
                    height: 38,
                    padding: '0 12px',
                    borderRadius: 10,
                    background: '#ffffff',
                    border: '1px solid #e2e8f0',
                    fontSize: 13,
                    fontWeight: 500,
                    color: '#334155',
                    cursor: 'pointer',
                  }}
                >
                  <option value="all">Todos los días</option>
                  <option value="1">Hoy (últimas 24h)</option>
                  <option value="7">Últimos 7 días</option>
                  <option value="30">Últimos 30 días</option>
                  <option value="90">Últimos 90 días</option>
                </select>
              </div>

              {/* Contenido del modal */}
              {activeModal === 'conductores' ? (
                <div style={{ overflowX: 'auto', border: '1px solid #e2e8f0', borderRadius: 14 }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                    <thead>
                      <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                        <th style={{ padding: '10px 14px', fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>#</th>
                        <th style={{ padding: '10px 14px', fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Conductor</th>
                        <th style={{ padding: '10px 14px', fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', textAlign: 'center' }}>Valoración</th>
                        <th style={{ padding: '10px 14px', fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', textAlign: 'right' }}>Viajes</th>
                      </tr>
                    </thead>
                    <tbody>
                      {modalPaginatedItems.length === 0 ? (
                        <tr>
                          <td colSpan={4} style={{ padding: '28px 16px', textAlign: 'center', color: '#94a3b8', fontSize: 13.5 }}>
                            No hay conductores disponibles con los filtros aplicados.
                          </td>
                        </tr>
                      ) : (
                        modalPaginatedItems.map((driver, idx) => {
                          const rank = (modalSafePage - 1) * MODAL_PAGE_SIZE + idx + 1;
                          return (
                            <tr key={driver.id || rank} style={{ borderBottom: '1px solid #f1f5f9' }}>
                              <td style={{ padding: '11px 14px', fontSize: 12.5, fontWeight: 700, color: rank === 1 ? brandColors.accent : brandColors.primary }}>
                                {rank}
                              </td>
                              <td style={{ padding: '11px 14px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                  <div
                                    style={{
                                      width: 30,
                                      height: 30,
                                      borderRadius: '50%',
                                      background: rank === 1 ? 'rgba(244, 162, 97, 0.18)' : 'rgba(27, 118, 142, 0.12)',
                                      color: rank === 1 ? brandColors.accentDark : brandColors.primary,
                                      display: 'grid',
                                      placeItems: 'center',
                                      fontWeight: 800,
                                      fontSize: 12,
                                      flexShrink: 0,
                                    }}
                                  >
                                    {driver.nombre.charAt(0).toUpperCase()}
                                  </div>
                                  <div>
                                    <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: brandColors.primaryDark }}>{driver.nombre}</p>
                                    <p style={{ margin: 0, fontSize: 11, color: driver.activo ? '#10B981' : '#94A3B8' }}>
                                      {driver.activo ? 'Disponible' : 'Inactivo'}
                                    </p>
                                  </div>
                                </div>
                              </td>
                              <td style={{ padding: '11px 14px', textAlign: 'center' }}>
                                <StarRating rating={driver.rating} />
                              </td>
                              <td style={{ padding: '11px 14px', textAlign: 'right', fontSize: 13, fontWeight: 700, color: brandColors.primaryDark }}>
                                {driver.totalViajes}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              ) : modalPaginatedItems.length === 0 ? (
                <div style={{ padding: '36px 16px', textAlign: 'center', color: '#94a3b8', fontSize: 13.5 }}>
                  No se encontraron comentarios con los filtros aplicados.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {modalPaginatedItems.map((item, idx) => (
                    <div
                      key={item.id || idx}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 8,
                        padding: '12px 14px',
                        borderRadius: 14,
                        background: '#f8fafc',
                        border: '1px solid rgba(1, 37, 56, 0.06)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                          <div
                            style={{
                              width: 30,
                              height: 30,
                              borderRadius: '50%',
                              background: 'rgba(27, 118, 142, 0.12)',
                              color: brandColors.primary,
                              display: 'grid',
                              placeItems: 'center',
                              fontWeight: 800,
                              fontSize: 12,
                              flexShrink: 0,
                            }}
                          >
                            {item.cliente.charAt(0).toUpperCase()}
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: brandColors.primaryDark }}>{item.cliente}</p>
                            <p style={{ margin: '1px 0 0', fontSize: 11, color: '#64748B' }}>
                              Conductor: <strong style={{ color: brandColors.primaryDark }}>{item.conductor}</strong>
                              {item.codigo && <span style={{ marginLeft: 6, color: '#94a3b8' }}>({item.codigo})</span>}
                            </p>
                          </div>
                        </div>
                        <div style={{ textAlign: 'right', flexShrink: 0 }}>
                          <StarRating rating={item.rating} />
                          <p style={{ margin: '2px 0 0', fontSize: 10.5, color: '#94a3b8' }}>{item.fecha}</p>
                        </div>
                      </div>
                      <div
                        style={{
                          fontSize: 12.5,
                          color: '#334155',
                          background: '#ffffff',
                          padding: '8px 12px',
                          borderRadius: 10,
                          border: '1px solid rgba(1, 37, 56, 0.05)',
                          fontStyle: 'italic',
                        }}
                      >
                        “{item.comentario}”
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Paginador */}
              <div className="mc-pagination" style={{ borderTop: '1px solid #e2e8f0', borderRadius: 0, padding: '12px 0 0' }}>
                <span className="mc-pagination-info">
                  {modalFilteredItems.length === 0
                    ? 'Mostrando 0 de 0'
                    : `Mostrando ${(modalSafePage - 1) * MODAL_PAGE_SIZE + 1}–${Math.min(modalSafePage * MODAL_PAGE_SIZE, modalFilteredItems.length)} de ${modalFilteredItems.length}`}
                </span>
                <div className="mc-pagination-controls">
                  <button
                    type="button"
                    className="mc-pagination-arrow"
                    disabled={modalSafePage <= 1}
                    onClick={() => setModalPage((p) => Math.max(1, p - 1))}
                    aria-label="Página anterior"
                  >
                    ‹
                  </button>
                  {Array.from({ length: modalTotalPages }, (_, i) => i + 1).map((pageNum) => (
                    <button
                      key={pageNum}
                      type="button"
                      className={`mc-pagination-num ${pageNum === modalSafePage ? 'mc-pagination-num--active' : ''}`}
                      onClick={() => setModalPage(pageNum)}
                    >
                      {pageNum}
                    </button>
                  ))}
                  <button
                    type="button"
                    className="mc-pagination-arrow"
                    disabled={modalSafePage >= modalTotalPages}
                    onClick={() => setModalPage((p) => Math.min(modalTotalPages, p + 1))}
                    aria-label="Página siguiente"
                  >
                    ›
                  </button>
                </div>
              </div>
            </div>

            {/* Footer con botón de cerrar */}
            <div className="mc-modal-footer" style={{ padding: '12px 22px' }}>
              <button
                type="button"
                className="mc-btn-secondary"
                style={{ height: 36, padding: '0 18px', fontSize: 13, borderRadius: 10 }}
                onClick={closeListModal}
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
