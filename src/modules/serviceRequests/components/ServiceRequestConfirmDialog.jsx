import ConfirmDeleteModal from '../../../components/common/Modal/ConfirmDeleteModal.jsx';

export default function ServiceRequestConfirmDialog({
  title,
  description,
  onCancel,
  onConfirm,
  confirmLabel = 'Eliminar',
}) {
  return (
    <ConfirmDeleteModal
      eyebrow="Confirmación"
      title={title}
      description={description}
      confirmLabel={confirmLabel}
      onCancel={onCancel}
      onConfirm={onConfirm}
    />
  );
}
