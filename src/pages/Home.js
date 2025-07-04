import {
	Box,
	Flex,
	Avatar,
	Heading,
	IconButton,
	Stack,
	Text,
	useBreakpointValue,
	Image
} from '@chakra-ui/react';
import { FaCog, FaEye, FaExclamationTriangle, FaMapMarkerAlt } from 'react-icons/fa';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { getAllPacients } from '../services/PatientServices';
import {
	getAllEventsNotRead,
	markAsReadEvent,
} from '../services/EventServices';
import { ViewPatientModal } from '../components/patients/modal/ViewPatientModal';
import { FormModalPatient } from '../components/patients/modal/FormModalPatient';
import {
	bloodPressure,
	heartRate,
	oxygen,
} from '../data/dataAlertMinMax';
import { useTranslation } from 'react-i18next';


export const Home = () => {
	// Orden y colores estrictamente según la leyenda visual:
	const eventTypePriorityOrder = [
		'FALLDOWN',           // Caída detectada
		'SHOCK',              // Choque detectado
		'GEOVALLA',           // Geovalla
		'OXYGEN',             // Nivel de oxígeno
		'TEMPERATURE',        // Temperatura corporal
		'BLOOD_PRESSURE',     // Presión arterial
		'MEDICINE_REMINDER',  // Recordatorio de medicación
		'POWER_OFF',          // Apagado del dispositivo
		'WATCH_REMOVED',      // Reloj retirado
		'WATCH_DISCONNECTED', // Reloj desconectado
		'LOW_BATTERY',        // Batería baja
		'WATCH_CONNECTED',    // Reloj conectado
	];

	// Colores asociados (puedes ajustar los hex si quieres que sean idénticos a tu imagen)
	const eventTypeColors = {
		FALLDOWN: '#C62828',            // rojo fuerte
		SHOCK: '#EF5350',               // rojo claro
		GEOVALLA: '#FF8A65',            // naranja suave
		OXYGEN: '#FFB300',              // amarillo fuerte
		TEMPERATURE: '#FFA726',         // naranja claro
		BLOOD_PRESSURE: '#BA68C8',      // violeta
		MEDICINE_REMINDER: '#4DD0E1',   // azul claro
		POWER_OFF: '#FF9800',           // naranja medio
		WATCH_REMOVED: '#F57C00',       // naranja oscuro
		WATCH_DISCONNECTED: '#E57373',  // rojo medio
		LOW_BATTERY: '#FFD600',         // amarillo
		WATCH_CONNECTED: '#64DD17',     // verde claro
	};

	// Prioridad según la posición en el array de arriba
	const priority = useCallback(
		(eventType) => {
			const idx = eventTypePriorityOrder.indexOf(eventType);
			return idx === -1 ? 99 : idx;
		},
		[]
	);

	const [patients, setPatients] = useState([]);
	const [dismissedEventIds, setDismissedEventIds] = useState([]);
	const [expandedIds, setExpandedIds] = useState([]);
	const [modalInitialTab, setModalInitialTab] = useState(null);

	const columnCount = useBreakpointValue({ base: 1, sm: 2, md: 3, lg: 4, xl: 5 }) ?? 1;

	const mostCriticalEventName = useCallback(
		(events) => {
			if (!events.length) return null;
			return events.reduce((prev, curr) =>
				priority(curr.name) < priority(prev.name) ? curr : prev
			).name;
		},
		[priority]
	);

	const { t } = useTranslation();

	const toggleCardEvents = (patientId) =>
		setExpandedIds((prev) =>
			prev.includes(patientId) ? prev.filter((id) => id !== patientId) : [...prev, patientId],
		);

	const handleDismissEvent = async (eventId) => {
		try {
			await markAsReadEvent(eventId);
			setDismissedEventIds((prev) => [...prev, eventId]);
		} catch (err) {
			console.error('Error marcando evento como leído', err);
		}
	};

	const translateEventName = (name, t) => {
		switch (name) {
			case 'SHOCK': return t('Pulsaciones anormales');
			case 'LOW_BATTERY': return t('Low battery');
			case 'FALLDOWN': return t('Fall');
			case 'GEO_FENCE': return t('Geofence notice');
			case 'MEDICINE_REMINDER': return t('Medication reminder');
			case 'OXYGEN': return t('Low oxygen saturation');
			case 'BLOOD_PRESSURE': return t('Blood pressure alert');
			case 'TEMPERATURE': return t('Temperature Alert');
			case 'POWER_OFF': return t('Off');
			case 'WATCH_REMOVED': return t('Detached');
			case 'WATCH_CONNECTED': return t('Connected');
			case 'WATCH_DISCONNECTED': return t('Offline');
			default: return t(name);
		}
	};

	const handleOpenGeoFence = (patient) => {
		openViewModal(patient, 'reloj'); // Cambia 'reloj' por el nombre exacto de la pestaña si es diferente
	};

	useEffect(() => {
		(async () => {	
			const [patientList, events] = await Promise.all([
				getAllPacients(),
				getAllEventsNotRead(),
			]);

			// SOLO ACTIVOS
			const activos = patientList.filter(
				p => !p.deletedAt || p.deletedAt === '' || p.deletedAt === null
			);

			const eventsByPatient = {};
			events.forEach((e) => {
				const pid = e?.Patient?.patientId;
				if (!pid) return;
				(eventsByPatient[pid] ||= []).push(e);
			});

			const mapped = activos.map((p) => {
				const rawEvents = eventsByPatient[p.patientId] ?? [];
				const unreadEvents = rawEvents.filter(
					(e) => !e.read && !dismissedEventIds.includes(e.eventId)
				);

				const vitals = { heartRate: null, oxygen: null, bloodPressure: null };
				unreadEvents.forEach((e) => {
					switch (e.name) {
						case 'SHOCK':
							vitals.heartRate = e.value?.heartRate ?? null;
							break;
						case 'OXYGEN':
							vitals.oxygen = e.value?.oxygen ?? null;
							break;
						case 'BLOOD_PRESSURE':
							if (e.value?.bloodPressure) {
								const bp = e.value.bloodPressure;
								vitals.bloodPressure = `${bp.SYSTOLIC}/${bp.DIASTOLIC}`;
							}
							break;
						default:
					}
				});

				const criticalName = mostCriticalEventName(unreadEvents);
				const cardBg = criticalName ? eventTypeColors[criticalName] : 'white';

				return {
					id: p.patientId,
					name: `${p.name} ${p.lastname ?? ''}`.trim(),
					avatar:
						p.photoPatient?.url ||
						p?.photoPatient?.[0]?.url ||
						(Array.isArray(p?.photoPatient) ? p.photoPatient.find((f) => f.url)?.url : null) ||
						`https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/${p.dni}.png`,
					events: unreadEvents.map((e) => ({ id: e.eventId, type: e.name, title: e.title || e.name })),
					vitals,
					contact: { name: p.contactName, phone: p.phoneContact, email: p.emailContact },
					cardBg,
					priority: priority(cardBg),
					fullPatient: p,
				};
			});

			mapped.sort((a, b) =>
				a.priority !== b.priority ? a.priority - b.priority : b.events.length - a.events.length,
			);

			setPatients(mapped);
		})();
	}, [dismissedEventIds, eventTypeColors, priority, mostCriticalEventName]);


	const columns = useMemo(() => {
		const cols = Array.from({ length: columnCount }, () => []);
		patients.forEach((p, idx) => cols[idx % columnCount].push(p));
		return cols;
	}, [patients, columnCount]);

	const [selectedPatient, setSelectedPatient] = useState(null);
	const [isOpenView, setIsOpenView] = useState(false);
	const [isOpenEdit, setIsOpenEdit] = useState(false);

	const openViewModal = (patient, tab = null) => {
		setSelectedPatient(patient);
		setModalInitialTab(tab);
		setIsOpenView(true);
	};
	const openEditModal = (patient) => {
		setSelectedPatient(patient);
		setIsOpenEdit(true);
	};
	const closeModal = () => {
		setSelectedPatient(null);
		setIsOpenView(false);
		setIsOpenEdit(false);
	};

	return (
		<Box p={{ base: 2, md: 4 }}>
			<Flex gap={4} align="flex-start">
				{columns.map((col, ci) => (
					<Stack key={ci} flex="1" spacing={4} minW={0}>
						{col.map((p) => (
							<Box key={p.id} width="100%">
								{/* ---- CARD COLOR INTERIOR ---- */}
								<Box
									bg={p.cardBg}
									borderRadius="xl"
									position="relative"
									boxShadow="lg"
									p={3}
									mb={2}
								>
									{/* Botón editar IZQUIERDA */}
									<IconButton
										size="sm"
										icon={<FaCog />}
										aria-label="editar paciente"
										position="absolute"
										top="12px"
										left="12px"
										bg="whiteAlpha.900"
										_hover={{ bg: "teal.200" }}
										boxShadow="md"
										zIndex={3}
										onClick={() => openEditModal(p.fullPatient)}
									/>
									{/* Botón eventos DERECHA */}
									{p.events.length > 0 && (
										<IconButton
											size="sm"
											icon={<FaExclamationTriangle />}
											aria-label="mostrar eventos"
											position="absolute"
											top="12px"
											right="12px"
											bg="whiteAlpha.900"
											_hover={{ bg: "orange.200" }}
											boxShadow="md"
											zIndex={3}
											onClick={() => toggleCardEvents(p.id)}
										/>
									)}
									{/* Avatar y nombre */}
									<Box
										width="100%"
										display="flex"
										flexDirection="column"
										alignItems="center"
										justifyContent="flex-start"
										mt="4"
									>
										<Avatar
											boxSize="64px"
											src={p.avatar}
											onError={(e) => {
												e.target.src =
													'https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/default.png';
											}}
											cursor="pointer"
											onClick={() => openViewModal(p.fullPatient)}
											mb={2}
											zIndex={2}
										/>
										<Heading size="sm" isTruncated textAlign="center" mt={2}>
											{p.name}
										</Heading>
									</Box>

									{/* Lista de eventos si expandido */}
									{expandedIds.includes(p.id) && (
										<Stack spacing={2} mb={2}>
											{p.events
												.slice()
												.sort((a, b) => {
													const priA = priority(a.type);
													const priB = priority(b.type);
													if (priA !== priB) return priA - priB;
													const dateA = new Date(a.createdAt || a.timestamp || 0);
													const dateB = new Date(b.createdAt || b.timestamp || 0);
													return dateB - dateA;
												})
												.map((ev) => (
													<Flex
														key={ev.id}
														bg={eventTypeColors[ev.type]}
														p={2}
														borderRadius="md"
														justify="space-between"
														align="center"
													>
														<Text fontSize="sm" fontWeight="bold" noOfLines={1} maxW="140px">
															{translateEventName(ev.type, t)}
														</Text>
														<Stack direction="row" spacing={1}>
															<IconButton
																icon={<FaEye />}
																size="sm"
																variant="ghost"
																aria-label="marcar leído"
																onClick={() => handleDismissEvent(ev.id)}
															/>
															{(ev.type === "GEOVALLA" || ev.type === "GEO_FENCE") && (
																<IconButton
																	icon={<FaMapMarkerAlt />}
																	size="sm"
																	variant="ghost"
																	aria-label="Ver geovalla"
																	onClick={() => handleOpenGeoFence(p.fullPatient)}
																/>
															)}
														</Stack>
													</Flex>
												))}
										</Stack>
									)}

									{/* SIGNOS VITALES */}
									<Box
										bg="teal.300"
										color="white"
										p={2}
										borderRadius="md"
										boxShadow="sm"
										mb={2}
									>
										<Stack direction="row" align="center" justify="space-between">
											<Stack align="center" spacing={0}>
												<Image src="/heartRate.png" boxSize={8} />
												<Text
													color={
														(p.vitals.heartRate !== null &&
														(p.vitals.heartRate <= heartRate.min ||
															p.vitals.heartRate >= heartRate.max))
													? 'red'
													: 'white'
													}
													fontWeight={
														(p.vitals.heartRate !== null &&
														(p.vitals.heartRate <= heartRate.min ||
															p.vitals.heartRate >= heartRate.max))
													? 'bold'
													: null
													}
													fontSize="md"
												>
													{p.vitals.heartRate ?? 0}
												</Text>
												<Text fontSize="2xs">{t('Pulsations')}</Text>
											</Stack>
											<Stack align="center" spacing={0}>
												<Image src="/sato2.png" boxSize={8} />
												<Text
													color={
														(p.vitals.oxygen !== null &&
														(p.vitals.oxygen <= oxygen.min ||
															p.vitals.oxygen >= oxygen.max))
													? 'red'
													: 'white'
													}
													fontWeight={
														(p.vitals.oxygen !== null &&
														(p.vitals.oxygen <= oxygen.min ||
															p.vitals.oxygen >= oxygen.max))
													? 'bold'
													: null
													}
													fontSize="md"
												>
													{p.vitals.oxygen ?? 0}
												</Text>
												<Text fontSize="2xs">{t('Oxygen')}</Text>
											</Stack>
											<Stack align="center" spacing={0}>
												<Image src="/bloodPressure.png" boxSize={8} />
												<Text
													color={
														(p.vitals.bloodPressure &&
															(bloodPressure.min >= parseInt(p.vitals.bloodPressure.split('/')[0]) ||
																bloodPressure.max <= parseInt(p.vitals.bloodPressure.split('/')[0]) ||
																bloodPressure.min >= parseInt(p.vitals.bloodPressure.split('/')[1]) ||
																bloodPressure.max <= parseInt(p.vitals.bloodPressure.split('/')[1])))
													? 'red'
													: 'white'
													}
													fontWeight={
														(p.vitals.bloodPressure &&
															(bloodPressure.min >= parseInt(p.vitals.bloodPressure.split('/')[0]) ||
																bloodPressure.max <= parseInt(p.vitals.bloodPressure.split('/')[0]) ||
																bloodPressure.min >= parseInt(p.vitals.bloodPressure.split('/')[1]) ||
																bloodPressure.max <= parseInt(p.vitals.bloodPressure.split('/')[1])))
													? 'bold'
													: null
													}
													fontSize="md"
												>
													{p.vitals.bloodPressure ?? '-/-'}
												</Text>
												<Text fontSize="2xs">{t('Pressure')}</Text>
											</Stack>
										</Stack>
									</Box>
									{/* CONTACTO */}
									<Box
										bg="gray.700"
										color="white"
										p={2}
										borderRadius="md"
										boxShadow="sm"
										mt={2}
									>
										<Text
											fontSize="md"
											fontWeight="bold"
											mb={2}
											textAlign="center"
											textDecoration="underline"
										>
											Contacto
										</Text>
										<Stack spacing={1} align="center">
											<Text fontWeight="bold">
												Nombre:{' '}
												<Text as="span" fontWeight="normal">
													{p.contact.name || '--'}
												</Text>
											</Text>
											<Text fontWeight="bold">
												Correo:{' '}
												<Text as="span" fontWeight="normal">
													{p.contact.email || '--'}
												</Text>
											</Text>
											<Text fontWeight="bold">
												Teléfono:{' '}
												<Text as="span" fontWeight="normal">
													{p.contact.phone || '--'}
												</Text>
											</Text>
										</Stack>
									</Box>
								</Box>
							</Box>
						))}
					</Stack>
				))}
			</Flex>

			{selectedPatient && (
				<>
					<ViewPatientModal
						isOpen={isOpenView}
						onClose={closeModal}
						patient={selectedPatient}
						isReload={false}
						setIsReload={() => {}}
						initialTab={modalInitialTab}
					/>
					<FormModalPatient
						isOpen={isOpenEdit}
						onClose={closeModal}
						setInputUser={() => {}}
						inputUser={selectedPatient}
						isUpdate
						setIsUpdate={() => {}}
						setIsReload={() => {}}
						isReload={false}
						updatePatients={() => {}}
					/>
				</>
			)}
		</Box>
	);
};
