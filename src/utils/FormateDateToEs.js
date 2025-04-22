export const formatDateToES = date => {
	if (!date) return 'Sin datos';

	return new Date(date).toLocaleDateString('es-ES');
};
