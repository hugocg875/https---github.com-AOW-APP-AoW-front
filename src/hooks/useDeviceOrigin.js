import {useEffect, useRef, useState} from 'react';

export default function useDeviceOrigin(enabled = false) {
  const [origin, setOrigin] = useState(null);
  const [perm, setPerm] = useState('unknown');
  const watchIdRef = useRef(null);

  useEffect(() => {
    if (!enabled) return;

    try {
      navigator.permissions?.query({ name: 'geolocation' }).then((s) => {
        setPerm(s.state);
        s.onchange = () => setPerm(s.state);
      });
    } catch {}

    if (!navigator.geolocation) return;

    let disposed = false;

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (disposed) return;
        setOrigin({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      },
      () => {}, // silencioso; el watch intentará actualizar igualmente
      { enableHighAccuracy: true, timeout: 60000, maximumAge: 0 }
    );

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        if (disposed) return;
        setOrigin({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      },
      () => {},
      { enableHighAccuracy: true, timeout: 120000, maximumAge: 5000 }
    );

    return () => {
      disposed = true;
      if (watchIdRef.current) navigator.geolocation.clearWatch(watchIdRef.current);
    };
  }, [enabled]);

  return { origin, perm };
}
