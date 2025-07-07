import {
	Box,
	Flex,
	Avatar,
	Heading,
	IconButton,
	Stack,
	Text,
	useBreakpointValue,
	Image,
	Link,
	Tag,
	TagLabel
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
import { convertDateAndTimeNow } from '../utils/ConvertDateNow';
import { calculateTimePassed } from '../utils/CalculateTimePassed';



export const Home = () => {
	// Orden y colores estrictamente según la leyenda visual:
	const eventTypePriorityOrder = [
		'FALLDOWN',            // Caída detectada
		'SHOCK',               // Choque detectado
		'GEO_FENCE',           // Geovalla
		'OXYGEN',              // Nivel de oxígeno
		'TEMPERATURE',         // Temperatura corporal
		'BLOOD_PRESSURE',      // Presión arterial
		'MEDICINE_REMINDER',   // Recordatorio de medicación
		'POWER_OFF',           // Apagado del dispositivo
		'WATCH_REMOVED',       // Reloj retirado
		'WATCH_DISCONNECTED',  // Reloj desconectado
		'LOW_BATTERY',         // Batería baja
		'WATCH_CONNECTED',     // Reloj conectado
	];

	// Colores asociados (puedes ajustar los hex si quieres que sean idénticos a tu imagen)
	const eventTypeColors = {
		FALLDOWN: '#E8474C',           // rojo muy oscuro
		SHOCK: '#E8474C',              // rojo muy oscuro
		GEO_FENCE: '#E8474C',          // rojo muy oscuro
		OXYGEN: '#E8474C',             // rojo muy oscuro
		TEMPERATURE: '#E8474C',        // rojo muy oscuro
		BLOOD_PRESSURE: '#FAB144',     // naranja
		POWER_OFF: '#FAB144',          // naranja
		WATCH_REMOVED: '#FAB144',      // naranja
		WATCH_DISCONNECTED: '#FAB144', // naranja
		LOW_BATTERY: '#FAB144',        // naranja
		MEDICINE_REMINDER: '#4FD1C5',  // turquesa
		WATCH_CONNECTED: '#4FD1C5',    // turquesa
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
		openViewModal(patient, 'smartwatch'); // Cambia 'reloj' por el nombre exacto de la pestaña si es diferente
	};

	const getEventMainValue = (ev) => {
		switch (ev.type) {
			case 'SHOCK':
				return ev.value?.heartRate ? `${ev.value.heartRate} BPM` : '';
			case 'OXYGEN':
				return ev.value?.oxygen ? `${ev.value.oxygen} %` : '';
			case 'BLOOD_PRESSURE':
				return ev.value?.bloodPressure
					? `${ev.value.bloodPressure.SYSTOLIC}/${ev.value.bloodPressure.DIASTOLIC} mmHg`
					: '';
			case 'GEO_FENCE':
				return ev.value?.distance
					? `${ev.value.distance} ${t('Meters outside')}`
					: '';
			case 'MEDICINE_REMINDER':
				return ev.value?.reminderText || '';
			case 'TEMPERATURE':
				return ev.value?.temperature
					? `${ev.value.temperature} ºC`
					: '';
			case 'LOW_BATTERY':
				return ev.value?.powerPercentage
					? `${ev.value.powerPercentage} %`
					: '';
			default:
				return '';
		}	
	};

	const [inputUser, setInputUser] = useState(null);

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
					events: unreadEvents.map((e) => ({ ...e, id: e.eventId, type: e.name, title: e.title || e.name })),
					vitals,
					contact: { name: p.contactName, phone: p.phoneContact, email: p.emailContact },
					cardBg,
					priority: priority(criticalName),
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
		setInputUser(patient);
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
					<Stack key={ci} flex="1" spacing={8} minW={0}>
						{col.map((p) => (
							<Box key={p.id} width="100%">
								{/* ---- CARD COLOR INTERIOR ---- */}
								<Box
									bg={p.cardBg}
									borderRadius="xl"
									position="relative"
									boxShadow="0 10px 24px 0px rgba(10, 24, 50, 0.32)"
									minH="180px" 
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
										justifyContent="center"
										flex="1"
										minH="120px"
										pt={4}
									>
										<Avatar
											boxSize="100px"
											src={p.avatar}
											onError={(e) => { e.target.src = 'https://aow-bucket.s3.eu-west-3.amazonaws.com/patients/default.png'; }}
											cursor="pointer"
											onClick={() => openViewModal(p.fullPatient)}
											mb={4}
											zIndex={2}
											border="3px solid #fff"
											bg="gray.200"
											boxShadow="md"
										/>
										<Heading
											as="button"
											fontSize={{ base: "xl", md: "2xl", lg: "2.5xl" }}
											fontWeight="bold"
											color="black"
											bg="transparent"
											border="none"
											_hover={{ textDecoration: "underline", cursor: "pointer" }}
											onClick={() => openViewModal(p.fullPatient)}
											mt={2}
											mb={2}
											textAlign="center"
											maxW="90%"
											isTruncated
										>
											{p.name}
										</Heading>
										<Tag
											size="md"
											px={3}
											py={1}
											borderRadius="full"
											variant="solid"
											bgColor={p.fullPatient?.connectionStatus ? 'green' : 'red'}
											color="white"
											fontWeight="bold"
											fontSize="sm"
											minW="75px"
											justifyContent="center"
											mt={2}
											mb={0}
										>
											<TagLabel>
											{p.fullPatient?.connectionStatus ? t('Active') : t('Inactive')}
											</TagLabel>
										</Tag>
										</Box>
								</Box>
								{/* Lista de eventos si expandido */}
								{expandedIds.includes(p.id) && (
									<Stack mb={2}>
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
											.map((ev,idx, arr) => (
												<Box
													key={ev.id}
													bg={eventTypeColors[ev.type]}
													p={4}
													borderRadius="2xl"
													minH="100px"
													display="flex"
													flexDirection="column"
													justifyContent="space-between"
												>
													{/* Cabecera: botones alineados a izq y dcha */}
													<Flex align="center" mb={1} w="100%" position="relative" justify="space-between">
														{/* Pin IZQUIERDA SOLO si es GEO_FENCE */}
														<Box>
														{ev.type === "GEO_FENCE" && (
															<IconButton
															icon={<FaMapMarkerAlt />}
															size="sm"
															variant="ghost"
															colorScheme="whiteAlpha"
															aria-label="Ver geovalla"
															onClick={() => handleOpenGeoFence(p.fullPatient)}
															_hover={{ bg: "whiteAlpha.300" }}
															border="1px solid #fff"
															borderRadius="full"
															bg="rgba(255,255,255,0.18)"
															boxShadow="md"
															/>
														)}
														</Box>
														{/* OJO DERECHO */}
														<Box>
														<IconButton
															icon={<FaEye />}
															size="sm"
															variant="ghost"
															colorScheme="whiteAlpha"
															aria-label="marcar leído"
															onClick={() => handleDismissEvent(ev.id)}
															_hover={{ bg: "whiteAlpha.300" }}
															border="1px solid #fff"
															borderRadius="full"
															bg="rgba(255,255,255,0.18)"
															boxShadow="md"
														/>
														</Box>
													</Flex>
													{/* TÍTULO CENTRADO EN SU PROPIA LÍNEA */}
													<Box w="100%" mb={2}>
														<Text
														fontSize="2xl"
														fontWeight="bold"
														color="#fff"
														letterSpacing={1}
														textAlign="center"
														maxW="90%"
														mx="auto"
														overflow="hidden"
														textOverflow="ellipsis"
														whiteSpace="nowrap"
														>
														{translateEventName(ev.type, t)}
														</Text>
													</Box>
													{/* Valor principal CENTRADO y DESTACADO */}
													<Text
														fontSize="xl"
														fontWeight="bold"
														color="#fff"
														textAlign="center"
														mb={2}
														maxW="90%"
														mx="auto"
														overflow="hidden"
														textOverflow="ellipsis"
														whiteSpace="nowrap"
													>
														{getEventMainValue(ev)}
													</Text>
													{/* Fecha y hace X tiempo */}
													<Flex justify="space-between" align="center" mt={2}>
														<Text fontSize="sm" color="#fff">
														{ev.createdAt ? convertDateAndTimeNow(ev.createdAt) : ''}
														</Text>
														<Text fontSize="sm" color="#fff" opacity={0.9}>
														{ev.createdAt ? t('hace') + ' ' + calculateTimePassed(ev.createdAt) : ''}
														</Text>
													</Flex>
													</Box>
											))}
									</Stack>
								)}

								{/* SIGNOS VITALES */}
								<Box
									bg="teal.300"
									color="white"
									py={{ base: 3, md: 6 }}
									px={{ base: 2, md: 8 }}
									borderRadius="xl"
									boxShadow="0 10px 24px 0px rgba(10, 24, 50, 0.32)"
									mb={2}
									minH={{ base: "auto", md: "180px" }}
									width="100%"
									maxW="600px"
									mx="auto"
								>
									<Stack
										direction={{ base: 'column', md: 'row' }}
										align="center"
										justify="space-between"
										spacing={{ base: 2, md: 4 }}
										width="100%"
									>
										{/* PULSACIONES */}
										<Stack align="center" spacing={0} flex="1" minW={0} maxW="100%">
											<Image src="/heartRate.png" boxSize={{ base: 10, md: 14 }} mb={2} />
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
												fontSize={{ base: "2xl", md: "3xl" }}
												maxW="90%"
												overflow="hidden"
												textOverflow="ellipsis"
												whiteSpace="nowrap"
												textAlign="center"
											>
												{p.vitals.heartRate ?? 0}
											</Text>
											<Text
												fontSize="md"
												maxW="90%"
												overflow="hidden"
												textOverflow="ellipsis"
												whiteSpace="nowrap"
												textAlign="center"
											>
												{t('Pulsations')}
											</Text>
										</Stack>
										{/* OXIGENO */}
										<Stack align="center" spacing={0} flex="1" minW={0} maxW="100%">
											<Image src="/sato2.png" boxSize={{ base: 10, md: 14 }} mb={2} />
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
												fontSize={{ base: "2xl", md: "3xl" }}
												maxW="90%"
												overflow="hidden"
												textOverflow="ellipsis"
												whiteSpace="nowrap"
												textAlign="center"
											>
												{p.vitals.oxygen ?? 0}
											</Text>
											<Text
												fontSize="md"
												maxW="90%"
												overflow="hidden"
												textOverflow="ellipsis"
												whiteSpace="nowrap"
												textAlign="center"
											>
												{t('Oxygen')}
											</Text>
										</Stack>
										{/* PRESION */}
										<Stack align="center" spacing={0} flex="1" minW={0} maxW="100%">
											<Image src="/bloodPressure.png" boxSize={{ base: 10, md: 14 }} mb={2} />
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
												fontSize={{ base: "2xl", md: "3xl" }}
												maxW="90%"
												overflow="hidden"
												textOverflow="ellipsis"
												whiteSpace="nowrap"
												textAlign="center"
											>
												{p.vitals.bloodPressure ?? '-/-'}
											</Text>
											<Text
												fontSize="md"
												maxW="90%"
												overflow="hidden"
												textOverflow="ellipsis"
												whiteSpace="nowrap"
												textAlign="center"
											>
												{t('Pressure')}
											</Text>
										</Stack>
									</Stack>
								</Box>

								{/* CONTACTO */}
								<Flex
								bg="gray.700"
								color="white"
								p={3}
								borderRadius="xl"
								boxShadow="0 10px 24px 0px rgba(10, 24, 50, 0.32)"
								mt={2}
								minH="160px"
								align="center"
								justify="center"
								direction="column"
								width="100%"
								>
									<Text
										fontSize="xl"
										fontWeight="bold"
										mb={2}
										textAlign="center"
									>
										Contacto
									</Text>
									<Stack spacing={1} align="center" width="100%">
										{/* Nombre */}
										<Text
										as="span"
										fontWeight="normal"
										textAlign="center"
										maxW="90%"
										overflow="hidden"
										textOverflow="ellipsis"
										whiteSpace="nowrap"
										width="100%"
										display="block"
										>
										{p.contact.name || '--'}
										</Text>
										{/* Correo */}
										{p.contact.email ? (
										<Link
											as="a"
											href={`mailto:${p.contact.email}`}
											color="teal.200"
											fontWeight="normal"
											_hover={{ textDecoration: "underline", color: "teal.100" }}
											maxW="90%"
											overflow="hidden"
											textOverflow="ellipsis"
											whiteSpace="nowrap"
											width="100%"
											display="block"
											textAlign="center"
										>
											{p.contact.email}
										</Link>
										) : (
										<Text
											as="span"
											fontWeight="normal"
											textAlign="center"
											maxW="90%"
											overflow="hidden"
											textOverflow="ellipsis"
											whiteSpace="nowrap"
											width="100%"
											display="block"
										>
											--
										</Text>
										)}
										{/* Teléfono */}
										<Text
											as="span"
											fontWeight="normal"
											textAlign="center"
											maxW="90%"
											overflow="hidden"
											textOverflow="ellipsis"
											whiteSpace="nowrap"
											width="100%"
											display="block"
										>
										{p.contact.phone || '--'}
										</Text>
									</Stack>
								</Flex>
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
						setInputUser={setInputUser}
						inputUser={inputUser}
						isUpdate={true}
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
