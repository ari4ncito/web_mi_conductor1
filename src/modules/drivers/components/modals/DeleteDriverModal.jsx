import useModalA11y from '../../../../hooks/useModalA11y';
import ConfirmDeleteModal from '../../../../components/common/Modal/ConfirmDeleteModal.jsx';

export default function DeleteDriverModal({
  driver,
  open,
  onClose,
  onConfirm,
  loading = false,
}) {
  const modalRef = useModalA11y(open, onClose);
  if (!open || !driver) return null;

  const usuario = driver.usuario || {};
  const targetName =
    usuario.nombreCompleto ||
    `${usuario.nombre || ''} ${usuario.apellido || ''}`.trim() ||
    usuario.correo ||
    'este conductor';

  return (
    <ConfirmDeleteModal
      isOpen={open}
      modalRef={modalRef}
      eyebrow="Eliminación de la tabla"
      title="¿Deseas quitar este conductor de la tabla?"
      description={
        <>
          Se removerá a <strong style={{ color: '#012538' }}>{targetName}</strong> de la vista del listado de la tabla.
        </>
      }
      confirmLabel="Quitar de la tabla"
      loadingLabel="Quitando..."
      loading={loading}
      onCancel={onClose}
      onConfirm={onConfirm}
    >
      <div
        style={{
          padding: '11px 14px',
          borderRadius: 10,
          background: '#f1f5f9',
          border: '1px solid #e2e8f0',
          fontSize: 12.5,
          color: '#334155',
          lineHeight: 1.45,
        }}
      >
        <strong style={{ color: '#012538' }}>Protección de datos:</strong> Esta acción únicamente quita el registro de la vista de la tabla. La información, licencias y servicios del conductor se mantienen íntegros en la base de datos.
      </div>
    </ConfirmDeleteModal>
  );
}
