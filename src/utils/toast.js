import { createStandaloneToast } from '@chakra-ui/react';

// ---------------------------------------------------------------------------
//  util ▸ convierte *cualquier* valor en texto seguro para Chakra Toast
// ---------------------------------------------------------------------------
function normalize(value) {
  if (value == null) return '';
  if (typeof value === 'string') return value;
  if (value instanceof Error) return value.message || 'Error';
  try {
    return JSON.stringify(value);
  } catch (_) {
    return String(value);
  }
}

// ---------------------------------------------------------------------------
//  Obtén una instancia de toast si el primer parámetro es `toast`
//  (pasado por los hooks de Chakra) o usa el toast global standalone.
// ---------------------------------------------------------------------------
const { toast: standaloneToast } = createStandaloneToast();

function buildArgs(maybeToast, title, message, duration) {
  const isToastFn = typeof maybeToast === 'function';
  return {
    toast: isToastFn ? maybeToast : standaloneToast,
    title: isToastFn ? normalize(title) : normalize(maybeToast),
    message: isToastFn ? normalize(message) : normalize(title),
    duration: isToastFn ? duration : message,
  };
}

// ---------------------------------------------------------------------------
//  Toast de éxito
// ---------------------------------------------------------------------------
export const okToast = (maybeToast, title, message, duration = 3000) => {
  const { toast, title: t, message: m, duration: d } = buildArgs(
    maybeToast,
    title,
    message,
    duration,
  );
  toast({
    title: t,
    description: m,
    status: 'success',
    duration: d ?? 3000,
    isClosable: true,
    position: 'top-right',
  });
};

// ---------------------------------------------------------------------------
//  Toast de error
// ---------------------------------------------------------------------------
export const errorToast = (maybeToast, title, message, duration = 5000) => {
  const { toast, title: t, message: m, duration: d } = buildArgs(
    maybeToast,
    title,
    message,
    duration,
  );
  toast({
    title: t,
    description: m,
    status: 'error',
    duration: d ?? 5000,
    isClosable: true,
    position: 'top-right',
  });
};
