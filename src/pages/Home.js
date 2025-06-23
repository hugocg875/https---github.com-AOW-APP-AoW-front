import {
	Box,
	SimpleGrid,
	Flex,
	Avatar,
	Heading,
	IconButton,
	Stack,
	Text,
} from '@chakra-ui/react';
import { FaCog, FaEye, FaExclamationTriangle } from 'react-icons/fa';
import { useState, useEffect } from 'react';
import { getAllPacients } from '../services/PatientServices';
import { getAllEventsNotRead } from '../services/EventServices';

export const Home = () => {
    const eventTypeColors = {
		FALLDOWN: 'red.200',
		MEDICINE_REMINDER: 'orange.200',
		LOW_BATTERY: 'yellow.200',
		SHOCK: 'red.300',
		OXYGEN: 'cyan.200',
		BLOOD_PRESSURE: 'teal.200',
		TEMPERATURE: 'purple.200',
	};

	const colorPriority = {
		'red.300': 1,
		'red.200': 1,
		'orange.200': 2,
		'yellow.200': 3,
		'cyan.200': 4,
		'teal.200': 4,
		'purple.200': 4,
	};
	const priority = c => colorPriority[c] || 99;

	const [dismissedEventIds, setDismissedEventIds] = useState([]);
	const [expandedPatientIds, setExpandedPatientIds] = useState([]);


	const patientColor = events => {
		if (!events?.length) return 'white';
		const mostCritical = events.reduce((prev, curr) => {
			const prevPriority =
				colorPriority[eventTypeColors[prev.type]] || 99;
			const currPriority =
				colorPriority[eventTypeColors[curr.type]] || 99;
			return currPriority < prevPriority ? curr : prev;
		});
		return eventTypeColors[mostCritical.type] || 'white';
	};

	const [patients, setPatients] = useState([]);

	const toggleEvents = (id) => {
		setExpandedPatientIds((prev) =>
			prev.includes(id) ? prev.filter(pid => pid !== id) : [...prev, id]
		);
	};


	useEffect(() => {
		const loadData = async () => {
			try {
				const [patientList, events] = await Promise.all([
					getAllPacients(),
					getAllEventsNotRead(),
				]);

				const eventsByPatient = {};
				events.forEach(ev => {
					const pid = ev?.Patient?.patientId;
					if (!pid) return;
					if (!eventsByPatient[pid]) eventsByPatient[pid] = [];
					eventsByPatient[pid].push(ev);
				});

				const mapped = patientList.map(p => {
					const evs = eventsByPatient[p.patientId] || [];
					const activeEvents = evs.filter(ev => !dismissedEventIds.includes(ev.eventId));

					const vitals = {
						heartRate: null,
						oxygen: null,
						bloodPressure: null,
					};

					evs.forEach(e => {
						switch (e.name) {
							case 'SHOCK':
								vitals.heartRate = e.value?.heartRate;
								break;
							case 'OXYGEN':
								vitals.oxygen = e.value?.oxygen;
								break;
							case 'BLOOD_PRESSURE':
								if (e.value?.bloodPressure) {
									vitals.bloodPressure = `${e.value.bloodPressure.SYSTOLIC}/${e.value.bloodPressure.DIASTOLIC}`;
								}
								break;
							default:
								break;
						}
					});

					const priorityColor = patientColor(activeEvents);

					return {
						id: p.patientId,
						name: `${p.name} ${p.lastname || ''}`,
						avatar: p.photoPatient?.url || '/logoBlack.png',
						events: activeEvents.map(ev => ({
							id: ev.eventId,
							type: ev.name,
							title: ev.title || ev.name,
						})),
						vitals,
						priority: colorPriority[priorityColor] || 99,
						color: priorityColor,
						contact: {
							name: p.contactName,
							phone: p.phoneContact,
							email: p.emailContact,
						},
					};
				});
				mapped.sort((a, b) => {
					if (a.priority !== b.priority) return a.priority - b.priority;
					// si empatan en prioridad, el que tenga más eventos activos va primero
					return b.events.length - a.events.length;
				});
				setPatients(mapped);
			} catch (err) {
				console.error('Error loading home data', err);
			}
		};
		loadData();
	}, [dismissedEventIds]); 

	const handleDismissEvent = (eventId) => {
		setDismissedEventIds(prev => [...prev, eventId]);
	};

	return (
		<Box p={{ base: 4, md: 8 }}>
			<SimpleGrid columns={{ base: 1, md: 2, xl: 3 }} spacing={6}>
				{patients.map(p => (
					<Box
						key={p.id}
						bg={patientColor(p.events)}
						borderRadius='xl'
						boxShadow='md'
						p={4}
					>

						<Flex justify='space-between' align='center' mb={4}>
						<Flex align='center' gap={2}>
							<Avatar src={p.avatar} />
							<Heading size='sm' fontWeight='bold'>
							{p.name}
							</Heading>
						</Flex>
						<Stack direction='row' spacing={2}>
							{p.events.length > 0 && (
							<IconButton
								size='sm'
								aria-label='alerts'
								icon={<FaExclamationTriangle />}
								onClick={() => toggleEvents(p.id)}
							/>
							)}
							<IconButton
							size='sm'
							aria-label='settings'
							icon={<FaCog />}
							/>
							<IconButton
							size='sm'
							aria-label='view'
							icon={<FaEye />}
							/>
						</Stack>
						</Flex>

						{expandedPatientIds.includes(p.id) && (
						<Stack spacing={3} mb={4}>
							{p.events
							.sort(
								(a, b) =>
								priority(eventTypeColors[a.type]) -
								priority(eventTypeColors[b.type]),
							)
							.map(ev => (
								<Flex
								key={ev.id}
								bg={eventTypeColors[ev.type]}
								borderRadius='lg'
								p={2}
								boxShadow='sm'
								justify='space-between'
								align='center'
								>
								<Text fontWeight='bold'>{ev.title}</Text>
								<IconButton
									icon={<FaEye />}
									size='sm'
									aria-label='dismiss'
									onClick={() => handleDismissEvent(ev.id)}
								/>
								</Flex>
							))}
						</Stack>
						)}

						<Box
						bg='teal.300'
						color='white'
						p={3}
						borderRadius='lg'
						boxShadow='sm'
						mb={4}
						>
						<Text fontWeight='bold' mb={1}>
							Vital signs
						</Text>
						<Text>HR: {p.vitals.heartRate} bpm</Text>
						<Text>O₂: {p.vitals.oxygen}%</Text>
						<Text>BP: {p.vitals.bloodPressure}</Text>
						</Box>

						<Box
						bg='gray.700'
						color='white'
						p={3}
						borderRadius='lg'
						boxShadow='sm'
						>
						<Text fontWeight='bold' mb={1}>
							Contact
						</Text>
						<Text>{p.contact.name}</Text>
						<Text>{p.contact.phone}</Text>
						<Text>{p.contact.email}</Text>
						</Box>
					</Box>
				))}
			</SimpleGrid>

			<IconButton
				position='fixed'
				top='100px'
				right='20px'
				colorScheme='orange'
				borderRadius='full'
				aria-label='help'
			>
			</IconButton>
		</Box>
	);
};