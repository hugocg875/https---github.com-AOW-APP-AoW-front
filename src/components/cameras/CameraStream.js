// src/components/cameras/CameraStream.js
import { AbsoluteCenter, Spinner, Text } from '@chakra-ui/react';
import { useEffect, useRef, useState } from 'react';
import { WS_ROUTE } from '../../data/CONSTANTS';
import { useTranslation } from 'react-i18next';

export const CameraStream = ({ id }) => {
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState(null);
  const canvasRef = useRef(null);
  const playerRef = useRef(null);
  const { t } = useTranslation();

  const handleCanvasClick = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // Intenta fullscreen para ver mejor el stream
    if (document.fullscreenElement) {
      document.exitFullscreen?.();
    } else {
      canvas.requestFullscreen?.().catch(() => {});
    }
  };

  useEffect(() => {
    let cancelled = false;

    // Si no hay id, no intentamos conectar
    if (!id) {
      setIsLoading(false);
      setErrorMsg(null);
      return () => {};
    }

    setIsLoading(true);
    setErrorMsg(null);

    const canvas = canvasRef.current;
    if (!canvas) {
      setIsLoading(false);
      setErrorMsg('Canvas no disponible');
      return () => {};
    }

    // Crea el player RTSP->WS->Canvas
    const connect = async () => {
      try {
        // Carga bajo demanda: crea un chunk separado y evita inflar el bundle inicial
        const { loadPlayer } = await import('rtsp-relay/browser');

        const player = await loadPlayer({
          url: `${WS_ROUTE}/camera/stream/${id}`,
          canvas,
          onDisconnect: () => {
            // Se dispara cuando el socket se corta
            // Mostramos un mensaje ligero en consola para diagnóstico
            // y reexponemos el estado de carga si procede.
            // (En producción se puede silenciar con REACT_APP_STRIP_CONSOLE=1)
            console.log('disconnected');
            if (!cancelled) {
              setErrorMsg(t('camera.disconnected') || 'Conexión interrumpida');
            }
          },
        });

        if (cancelled) {
          // Si el efecto se limpió antes de que resolviera, cerramos el player
          try {
            player?.destroy?.() || player?.close?.() || player?.disconnect?.();
          } catch (_) {}
          return;
        }

        playerRef.current = player;
        setIsLoading(false);
      } catch (err) {
        // Errores de import dinámico o de inicialización del player
        console.error('Error al cargar el player', err);
        if (!cancelled) {
          setIsLoading(false);
          setErrorMsg(t('camera.error') || 'No se pudo iniciar el stream');
        }
      }
    };

    connect();

    // Cleanup al desmontar o cambiar id
    return () => {
      cancelled = true;
      const p = playerRef.current;
      playerRef.current = null;
      try {
        p?.destroy?.() || p?.close?.() || p?.disconnect?.();
      } catch (_) {}
    };
  }, [id, t]);

  return (
    <>
      {/* Overlay de carga o mensajes */}
      {(isLoading || !id || errorMsg) && (
        <AbsoluteCenter axis="both">
          {isLoading ? (
            <>
              <Spinner size="lg" />
              <Text mt={2}>{t('loading') || 'Cargando…'}</Text>
            </>
          ) : !id ? (
            <Text>{t('camera.selectOne') || 'Selecciona una cámara'}</Text>
          ) : (
            <Text>{errorMsg}</Text>
          )}
        </AbsoluteCenter>
      )}

      <canvas
        style={{
          width: '100%',
          height: '100%',
          borderRadius: '10px',
          display: !isLoading && !id ? 'none' : 'block',
        }}
        ref={canvasRef}
        onClick={handleCanvasClick}
      />
    </>
  );
};
