import useModalA11y from '../../../../hooks/useModalA11y';
import ConfirmDeleteModal from '../../../../components/common/Modal/ConfirmDeleteModal.jsx';

export default function DeleteUserModal({
  user,
  open,
  onClose,
  onConfirm,
  loading = false,
}) {
  const modalRef = useModalA11y(open, onClose);
  if (!open || !user) return null;

  const targetName =
    user.nombreCompleto ||
    `${user.nombre || ''} ${user.apellido || ''}`.trim() ||
    user.correo ||
    'este usuario';

  return (
    <ConfirmDeleteModal
      isOpen={open}
      modalRef={modalRef}
      eyebrow="Eliminación permanente"
      title="¿Deseas eliminar este usuario?"
      description={
        <>
          Estás a punto de eliminar definitivamente al usuario{' '}
          <strong style={{ color: '#012538' }}>{targetName}</strong> ({user.correo}).
        </>
      }
      confirmLabel="Eliminar permanentemente"
      loadingLabel="Eliminando..."
      loading={loading}
      onCancel={onClose}
      onConfirm={onConfirm}
    >
      <div
        style={{
          padding: '11px 14px',
          borderRadius: 10,
          background: '#fef2f2',
          border: '1px solid #fecaca',
          fontSize: 12.5,
          color: '#991b1b',
          lineHeight: 1.45,
        }}
      >
        <strong>Advertencia de integridad:</strong> Si el usuario tiene registros vinculados como Conductor o Cliente, el sistema impedirá su eliminación para proteger el historial y te sugerirá <em>desactivar su cuenta</em>.
      </div>
    </ConfirmDeleteModal>
  );
}
