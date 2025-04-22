import { Stack, Button, useToast, useDisclosure, Input } from '@chakra-ui/react';
import { HeaderAll } from '../general/HeaderAll';
// import { FilterNavbar } from './subcomponents/FilterNavbar';
import { useEffect, useState } from 'react';
import {
	getAllEventsNotRead,
	markAsReadAllEvent,
	deleteAllReadEvents,
} from '../../services/EventServices';
import { CardEvent } from './subcomponents/CardEvent';
import { errorToast, okToast } from '../../utils/toast';
import { AlertMarkAsReadAllEvent } from './subcomponents/AlertMarkAsReadAllEvent';
import { AlertDeleteAllReadEvents } from './subcomponents/AlertDeleteAllReadEvents';
import { Pagination } from '../general/Pagination';
import { useTranslation } from 'react-i18next';


export const ViewAllEvents = () => {
	const [originalEvents, setOriginalEvents] = useState([]); // Almacena todos los eventos originales
	const [allEvents, setAllEvents] = useState([]);
	const [isReload, setIsReload] = useState(true);
	const { t } = useTranslation();
	const {
		isOpen: isOpenMarkAsRead,
		onOpen: onOpenMarkAsRead,
		onClose: onCloseMarkAsRead,
	} = useDisclosure();
	const {
		isOpen: isOpenDeleteAllRead,
		onOpen: onOpenDeleteAllRead,
		onClose: onCloseDeleteAllRead,
	} = useDisclosure();
	const toast = useToast();
	const [searchQuery, setSearchQuery] = useState('');
	const [searchType, setSearchType] = useState('all');
	const [eventType, setEventType] = useState('');
	const [eventsPerPage] = useState(5);
	const eventTypes = [
		'FALLDOWN',
		'MEDICINE_REMINDER',
		'LOW_BATTERY',
		'SHOCK',
		'POWER_OFF',
		'WATCH_REMOVED',
		'WATCH_CONNECTED',
		'WATCH_DISCONNECTED',
		'OXYGEN',
		'BLOOD_PRESSURE',
		'GEO_FENCE',
		'TEMPERATURE',
	];
	// Mapa de textos amigables para los botones
	const eventTypeLabels = {
		FALLDOWN: t('Fall detected'),
		MEDICINE_REMINDER: t('Medication reminder'),
		LOW_BATTERY: t('Low battery'),
		SHOCK: t('Crash detected'),
		POWER_OFF: t('Turning off the device'),
		WATCH_REMOVED: t('Retired watch'),
		WATCH_CONNECTED: t('Connected watch'),
		WATCH_DISCONNECTED: t('Disconnected watch'),
		OXYGEN: t('Oxygen level'),
		BLOOD_PRESSURE: t('Blood pressure'),
		GEO_FENCE: t('GpsFence'),
		TEMPERATURE: t('Body temperature'),
	};


	useEffect(() => {
		const fetchAllEvents = async () => {
			const events = await getAllEventsNotRead();
			setOriginalEvents(events); // Guarda los eventos originales
			setAllEvents(events);
			setIsReload(false);
		};

		if (isReload) {
			fetchAllEvents();
		}
	}, [isReload]);

	useEffect(() => {
		const filterEvents = () => {
			let filteredEvents = originalEvents;

			// Filtrar por tipo de búsqueda
			if (searchType !== 'all') {
				filteredEvents = filteredEvents.filter((event) => {
					if (searchType === 'name') {
						return (event.Patient.name.toLowerCase() || '').includes(searchQuery.toLowerCase());
					} else if (searchType === 'imei') {
						return (event.SmartWatch.imei.toLowerCase() || '').includes(searchQuery.toLowerCase());
					}
					return false;
				});
			}

			// Filtrar por tipo de evento
			if (eventType) {
				filteredEvents = filteredEvents.filter((event) => event.name === eventType);
			}

			setAllEvents(filteredEvents);
		};

		filterEvents();
	}, [searchQuery, searchType, eventType, originalEvents]);

	// Calcular los eventos visibles en la página actual
	const [currentEvents, setCurrentEvents] = useState([]);

	const handlePageChange = (startIndex, endIndex) => {
		setCurrentEvents(allEvents.slice(startIndex, endIndex));
	};

	const handleMarkAllAsRead = async () => {
		try {
			await markAsReadAllEvent();
			okToast(toast, t('Events read'));
			setIsReload(true);
		} catch (error) {
			errorToast(toast, t('Error events read'));
		}
	};

	const handleDeleteAllRead = async () => {
		try {
			await deleteAllReadEvents();
			okToast(toast, t('Events read deleted'));
			setIsReload(true);
		} catch (error) {
			errorToast(toast, t('Error events read deleted'));
		}
	};

	return (
		<Stack m={{ base: 5, lg: 10 }}>
			<Stack
				direction={{ base: 'column', md: 'row' }}
				justifyContent={{ base: 'center', md: 'space-between' }}
				alignItems='center'
				mb={4}
				top="20"
			>
				<Stack
					direction={{ base: 'column', md: 'row' }}
					spacing={2}
					alignItems='center'
					width={{ base: '100%', md: 'auto' }}
				>
					<Button
						bg='#4FD1C5'
						_hover={{ bg: '#4A5568', color: 'white' }}
						color='white'
						onClick={onOpenMarkAsRead}
						width={{ base: '100%', md: 'auto' }}
					>
						{t('All read')}
					</Button>
					<Button
						variant='redAow'
						_hover={{ bg: '#4A5568', color: 'white' }}
						color='white'
						onClick={onOpenDeleteAllRead}
						width={{ base: '100%', md: 'auto' }}
					>
						{t('Delete read events')}
					</Button>
				</Stack>
			</Stack>
			<Stack>
				<Stack
					direction="column"
					spacing={4}
					align="center"
					w="100%"
					position="sticky"
					top="0"
					zIndex="10"
					bg="white"
					p={4}
				>
					{/* Barra de búsqueda y selección de filtros */}
					<Stack
						direction={{ base: "column", md: "row" }}
						spacing={4}
						align="center"
						w="100%"
					>
						<Input
							placeholder={t('Search events')}
							value={searchQuery}
							onChange={(e) => setSearchQuery(e.target.value)}
							w={{ base: "100%", md: "50%" }}
						/>
						<Stack direction="row" spacing={4} align="center">
							<h1>{t('Filters')}:</h1>
							<select
								value={searchType}
								onChange={(e) => setSearchType(e.target.value)}
							>
								<option value="all">{t('No filter')}</option>
								<option value="name">{t('Name')}</option>
								<option value="imei">IMEI</option>
							</select>
						</Stack>
					</Stack>

					{/* Botones de tipo de evento */}
					<Stack
						direction="row"
						spacing={2}
						wrap="wrap"
						w="100%"
						justify="center"
						flexWrap="wrap"
					>
						{eventTypes.map((type) => (
							<Button
								key={type}
								size="sm"
								variant={eventType === type ? 'solid' : 'outline'}
								colorScheme={eventType === type ? 'teal' : 'gray'}
								onClick={() => setEventType(eventType === type ? '' : type)}
							>
								{eventTypeLabels[type]}
							</Button>
						))}
					</Stack>
				</Stack>

				{/* Renderizar eventos de la página actual */}
				{currentEvents.map(event => (
					<CardEvent
						key={event.id}
						event={event}
						setIsReload={setIsReload}
						isReload={isReload}
					/>
				))}
				{/* Controles de paginación */}
				<Pagination
					totalItems={allEvents.length}
					itemsPerPage={eventsPerPage}
					onPageChange={handlePageChange}
				/>
			</Stack>
			<AlertMarkAsReadAllEvent
				isOpen={isOpenMarkAsRead}
				onClose={onCloseMarkAsRead}
				onConfirm={handleMarkAllAsRead}
			/>
			<AlertDeleteAllReadEvents
				isOpen={isOpenDeleteAllRead}
				onClose={onCloseDeleteAllRead}
				onConfirm={handleDeleteAllRead}
			/>
		</Stack>
	);
};
