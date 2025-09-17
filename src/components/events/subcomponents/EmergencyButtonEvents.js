import {
	Box,
	Stack,
	Button,
	useToast,
	useDisclosure,
	Input,
	Select,
	Flex,
	useBreakpointValue,
} from '@chakra-ui/react';
import { ChevronLeftIcon } from '@chakra-ui/icons';
import { useEffect, useRef, useState } from 'react';
import {
	getAllEventsNotRead,
	markAsReadAllEvent,
	deleteAllReadEvents,
} from '../../../services/EventServices';
import { CardEvent } from '../../events/subcomponents/CardEvent';
import { Pagination } from '../../general/Pagination';
import { useTranslation } from 'react-i18next';
import { AlertMarkAsReadAllEvent } from '../../events/subcomponents/AlertMarkAsReadAllEvent';
import { AlertDeleteAllReadEvents } from '../../events/subcomponents/AlertDeleteAllReadEvents';
import { okToast, errorToast } from '../../../utils/toast';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';

const EmergencyButtonEvents = () => {
	const { t } = useTranslation();
	const [originalEvents, setOriginalEvents] = useState([]);
	const [events, setEvents] = useState([]);
	const [currentEvents, setCurrentEvents] = useState([]);
	const [isReload, setIsReload] = useState(true);
	const [searchQuery, setSearchQuery] = useState('');
	const [searchType, setSearchType] = useState('all');
	const [eventsPerPage] = useState(5);
	const user = useSelector(state => state.auth.user);
	const searchInputRef = useRef(null);
	const toast = useToast();
	const isMobile = useBreakpointValue({ base: true, md: false });
	const navigate = useNavigate();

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

	useEffect(() => {
		if (!isReload) return;
		let disposed = false;
		const ctrl = new AbortController();

		const fetchAllEvents = async () => {
			try {
				const allEvents = await getAllEventsNotRead({ signal: ctrl.signal, silent: true });
				if (disposed) return;
				const filtered = allEvents.filter(event => event?.EmergencyButton);
				setOriginalEvents(filtered);
				setIsReload(false);
			} catch (error) {
				if (!disposed) console.error("Error loading EB events", error);
			}
		};

		fetchAllEvents();

		return () => {
			disposed = true;
			ctrl.abort();
		};
	}, [isReload]);

	useEffect(() => {
		let filtered = [...originalEvents];
		if (searchType !== 'all') {
			filtered = filtered.filter(event => {
				if (searchType === 'name') {
					return (event?.Patient?.name?.toLowerCase() || '').includes(searchQuery.toLowerCase());
				} else if (searchType === 'imei') {
					return (event?.EmergencyButton?.imei?.toLowerCase() || '').includes(searchQuery.toLowerCase());
				}
				return true;
			});
		}
		setEvents(filtered);
	}, [searchQuery, searchType, originalEvents]);

	const handlePageChange = (start, end) => {
		setCurrentEvents(events.slice(start, end));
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
		<Stack m={{ base: 5, lg: 10 }} spacing={6}>
			<Flex justify="space-between" align="center">
				<Button
					onClick={() => navigate('/events')}
					bg="#2D3748"
					color="white"
					_hover={{ bg: "#4A5568" }}
					px={isMobile ? 2 : 4}
				>
					<ChevronLeftIcon boxSize={5} />
					{!isMobile && t('Back')}
				</Button>

				<Stack direction={{ base: 'column', md: 'row' }} spacing={2} alignItems="center" width={{ base: '100%', md: 'auto' }}>
					<Button bg="#4FD1C5" _hover={{ bg: '#4A5568', color: 'white' }} color="white" onClick={onOpenMarkAsRead}>
						{t('All read')}
					</Button>
					{!['cuidadora', 'auxiliar', 'enfermera', 'medico', 'limpiadora', 'fisio'].includes(user?.role) && (
						<Button variant="redAow" _hover={{ bg: '#4A5568', color: 'white' }} color="white" onClick={onOpenDeleteAllRead}>
							{t('Delete read events')}
						</Button>
					)}
				</Stack>
			</Flex>

			<Box
				p={5}
				bg="gray.50"
				rounded="lg"
				shadow="sm"
				border="1px solid"
				borderColor="gray.200"
			>
				<Stack direction={{ base: 'column', md: 'row' }} spacing={4}>
					<Input
						ref={searchInputRef}
						placeholder={t('Search events')}
						value={searchQuery ?? ""}
						onChange={(e) => setSearchQuery(e.target.value)}
					/>
					<Select value={searchType ?? ""} onChange={(e) => setSearchType(e.target.value)}>
						<option value="all">{t('Choose filter')}</option>
						<option value="name">{t('Name')}</option>
						<option value="imei">IMEI</option>
					</Select>
				</Stack>
			</Box>

			{currentEvents.map(event => (
				<CardEvent
					key={event.id}
					event={event}
					bgColor="gray.100"
				/>
			))}

			<Pagination
				totalItems={events.length}
				itemsPerPage={eventsPerPage}
				onPageChange={handlePageChange}
			/>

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

export default EmergencyButtonEvents;
