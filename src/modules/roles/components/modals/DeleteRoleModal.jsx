import ConfirmDeleteModal from '../../../../components/common/Modal/ConfirmDeleteModal.jsx';

export default function DeleteRoleModal({
  role,
  open,
  onClose,
  onConfirm,
  loading = false,
}) {
  if (!open || !role) return null;

  const roleName = role.name || role.nombre || 'Sin nombre';
  const roleSlug = role.slug || (role.name ? role.name.toLowerCase().replace(/\s+/g, '_') : '—');
  const usersCount = role.usersAttached ?? role.usuariosAsignados ?? 0;
  const hasUsers = usersCount > 0;

  return (
    <ConfirmDeleteModal
      isOpen={open}
      eyebrow="Confirmación"
      title="¿Eliminar rol?"
      description={
        <>
          ¿Estás seguro de que deseas eliminar permanentemente el rol{' '}
          <strong style={{ color: '#012538' }}>"{roleName}"</strong>? Esta acción no se podrá deshacer.
        </>
      }
      confirmLabel="Eliminar rol"
      loadingLabel="Eliminando rol..."
      loading={loading}
      onCancel={onClose}
      onConfirm={onConfirm}
    >
      <div
        style={{
          padding: '12px 14px',
          borderRadius: 10,
          background: '#f8fafc',
          border: '1px solid #e2e8f0',
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
          fontSize: 12.5,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <span style={{ color: '#64748b' }}>Rol seleccionado:</span>
          <strong style={{ color: '#012538' }}>{roleName}</strong>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <span style={{ color: '#64748b' }}>Identificador (slug):</span>
          <code
            style={{
              fontSize: 12,
              fontWeight: 600,
              color: '#334155',
              background: '#e2e8f0',
              padding: '2px 8px',
              borderRadius: 6,
            }}
          >
            {roleSlug}
          </code>
        </div>
      </div>

      {hasUsers ? (
        <div
          style={{
            padding: '11px 14px',
            borderRadius: 10,
            background: '#fffbeb',
            border: '1px solid #fde68a',
            color: '#92400e',
            fontSize: 12.5,
            lineHeight: 1.45,
          }}
        >
          <strong>Advertencia importante:</strong> Este rol tiene{' '}
          <strong>
            {usersCount} {usersCount === 1 ? 'usuario asignado' : 'usuarios asignados'}
          </strong>
          . Al eliminarlo, dichos usuarios podrían ver interrumpido su acceso al sistema.
        </div>
      ) : (
        <div
          style={{
            padding: '11px 14px',
            borderRadius: 10,
            background: '#fef2f2',
            border: '1px solid #fecaca',
            color: '#991b1b',
            fontSize: 12.5,
            lineHeight: 1.45,
          }}
        >
          Todos los permisos y configuraciones asociadas a este rol serán eliminados de forma definitiva.
        </div>
      )}
    </ConfirmDeleteModal>
  );
}
