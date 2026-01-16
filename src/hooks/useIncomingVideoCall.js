import { useEffect, useState, useRef } from 'react';
import { useSelector } from 'react-redux';
import { getApiBase } from '../setupAxios';

export const useIncomingVideoCall = () => {
	const { user } = useSelector(state => state.auth);
	const [incomingCall, setIncomingCall] = useState(null);
	const wsRef = useRef(null);

	useEffect(() => {
		if (!user) return;

		// Construir URL del WebSocket
		// Si API es http://localhost:3333, WS es ws://localhost:3333/sockets/notifications
		const apiBase = getApiBase() || 'http://localhost:3333';
		const wsProtocol = apiBase.startsWith('https') ? 'wss' : 'ws';
		const wsUrl = `${apiBase.replace(/^http(s)?:\/\//, wsProtocol + '://')}/sockets/notifications`;

		// Evitar reconexiones si ya existe (opcional, pero useEffect se encarga al cambiar user)
		if (wsRef.current) {
			wsRef.current.close();
		}

		const ws = new WebSocket(wsUrl);
		wsRef.current = ws;

		ws.onopen = () => {
			console.log('WS Notifications Connected');
			// Identificarse
			ws.send(
				JSON.stringify({
					type: 'IDENTIFY',
					userId: user.id || user.userId || user._id, // Adaptar según tu modelo de usuario
					centerId:
						user.selectedCenter ||
						(user.centers && user.centers[0]?.centerId),
					isAdmin: user.role === 'admin' || user.isAdmin,
				}),
			);
		};

		ws.onmessage = event => {
			try {
				const data = JSON.parse(event.data);
				if (data.type === 'INCOMING_VIDEO_CALL') {
					console.log('Incoming Call Received:', data.payload);
					setIncomingCall(data.payload);
					// Aquí podrías disparar un sonido
					// const audio = new Audio('/ringtone.mp3');
					// audio.play().catch(e => console.log('Audio play failed', e));
				}
			} catch (e) {
				console.error('WS Error parsing message', e);
			}
		};

		ws.onerror = error => {
			console.error('WS Notifications Error:', error);
		};

		return () => {
			if (ws.readyState === 1) ws.close();
		};
	}, [user]);

	const acceptCall = () => {
		if (!incomingCall) return;
		const { roomName, imei } = incomingCall;

		// Abrir la ventana de reunión en una nueva pestaña
		// Pasamos parámetros necesarios para Meeting.js
		const url = `/meeting?room=${roomName}&watchId=${imei}&nick=${user.name || 'Admin'}&type=smartWatch`;
		window.open(url, '_blank');

		setIncomingCall(null);
	};

	const declineCall = () => {
		setIncomingCall(null);
	};

	return {
		incomingCall,
		acceptCall,
		declineCall,
	};
};