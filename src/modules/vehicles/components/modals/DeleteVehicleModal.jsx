import { useState } from 'react';
import VehiculoService from '../../services/VehiculoService';
import ConfirmDeleteModal from '../../../../components/common/Modal/ConfirmDeleteModal.jsx';

export default function DeleteVehicleModal({ vehicle, open, onClose, onDelete, onError }) {
  const [isDeleting, setIsDeleting] = useState(false);

  const handleConfirmDelete = async () => {
    try {
      setIsDeleting(true);
      await VehiculoService.delete(vehicle._id);
      onDelete('Vehículo eliminado exitosamente');
    } catch (err) {
      console.error(err);
      if (onError) {
        const msg =
          err.response?.data?.message ||
          err.response?.data?.error ||
          err.message ||
          'Error al eliminar el vehículo';
        onError(msg);
      }
      onClose();
    } finally {
      setIsDeleting(false);
    }
  };

  if (!open || !vehicle) return null;

  return (
    <ConfirmDeleteModal
      isOpen={open}
      eyebrow="Eliminar vehículo"
      title="Confirmar eliminación"
      description={
        <>
          ¿Estás seguro de que deseas eliminar a{' '}
          <strong style={{ color: '#012538' }}>
            {vehicle.marca} {vehicle.modelo}
          </strong>{' '}
          con placa <strong style={{ color: '#012538' }}>{vehicle.placa}</strong>? Esta acción no se puede deshacer.
        </>
      }
      confirmLabel="Sí, eliminar"
      loadingLabel="Eliminando..."
      loading={isDeleting}
      onCancel={onClose}
      onConfirm={handleConfirmDelete}
    />
  );
}
