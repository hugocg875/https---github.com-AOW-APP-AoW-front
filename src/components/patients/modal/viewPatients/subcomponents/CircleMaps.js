/* eslint-disable complexity */
import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from 'react';
import { useMap, latLngEquals } from '@vis.gl/react-google-maps';

/** Convierte #RRGGBBAA -> rgba(r,g,b,a). Deja otros formatos tal cual. */
function normalizeColor(color) {
  if (typeof color !== 'string') return color;
  const m = color.match(/^#([0-9a-f]{8})$/i);
  if (!m) return color;
  const hex = m[1];
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  const a = parseInt(hex.slice(6, 8), 16) / 255;
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

function useCircle(props) {
  const { radius, center, ...rawOptions } = props;
  const map = useMap();
  const circleRef = useRef(null);

  // 1) Crear / destruir el círculo una sola vez (cuando haya mapa y Google)
  useEffect(() => {
    const g = window.google;
    if (!map || !g?.maps) return;

    if (!circleRef.current) {
      circleRef.current = new g.maps.Circle({ map });
    } else {
      circleRef.current.setMap(map);
    }

    return () => {
      if (circleRef.current) {
        circleRef.current.setMap(null);
      }
    };
  }, [map]);

  // 2) Actualizar opciones (sin center/radius) — normaliza colores
  useEffect(() => {
    if (!circleRef.current) return;
    const { strokeColor, fillColor, ...rest } = rawOptions || {};
    circleRef.current.setOptions({
      ...rest,
      ...(strokeColor ? { strokeColor: normalizeColor(strokeColor) } : {}),
      ...(fillColor ? { fillColor: normalizeColor(fillColor) } : {}),
    });
  }, [rawOptions?.strokeColor, rawOptions?.fillColor, rawOptions?.strokeOpacity, rawOptions?.strokeWeight, rawOptions?.clickable, rawOptions?.draggable, rawOptions?.editable, rawOptions?.zIndex, rawOptions?.visible]);

  // 3) Sincronizar center
  useEffect(() => {
    if (!circleRef.current || !center) return;
    const current = circleRef.current.getCenter?.();
    const curObj = current ? { lat: current.lat(), lng: current.lng() } : null;
    if (!curObj || !latLngEquals(center, curObj)) {
      circleRef.current.setCenter(center);
    }
  }, [center?.lat, center?.lng]);

  // 4) Sincronizar radius
  useEffect(() => {
    if (!circleRef.current) return;
    if (radius === undefined || radius === null) return;
    if (radius !== circleRef.current.getRadius?.()) {
      circleRef.current.setRadius(radius);
    }
  }, [radius]);

  return circleRef.current;
}

/** Componente que renderiza un Google Maps Circle sobre el mapa */
// eslint-disable-next-line react/display-name
export const Circle = forwardRef((props, ref) => {
  const circle = useCircle(props);
  useImperativeHandle(ref, () => circle, [circle]);
  return null;
});
