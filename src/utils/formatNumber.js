/**
 * Devuelve el valor (en metros) con separador de miles.
 * Ej.: 2000 -> "2.000", 1234567 -> "1.234.567"
 * - Soporta números o strings numéricos (también con espacios).
 * - Si no es numérico, lo devuelve tal cual.
 */
export const formatMeters = (value) => {
  // eliminar cualquier carácter que no sea dígito, punto o signo
  const cleaned =
    typeof value === 'string' ? value.replace(/[^0-9.-]+/g, '') : value;

  const num = Number(cleaned);

  if (typeof num !== 'number' || Number.isNaN(num)) return value ?? '';

  // 1º intento: locale ES
  try {
    const formatted = num.toLocaleString('es-ES');
    // Algunos polyfills devuelven "2000" → comprobamos
    if (formatted.includes('.')) return formatted;
  } catch {
    /* ignoramos */
  }

  // Fallback manual: inserta '.' cada 3 cifras por la izquierda
  return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
};