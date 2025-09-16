import {
    Box,
    Stack,
    Button,
    useToast,
    useDisclosure,
    Input,
    useBreakpointValue,
    Select,
    Flex,
} from '@chakra-ui/react';
import { useEffect, useState, useRef } from 'react';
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
import { ChevronLeftIcon } from '@chakra-ui/icons';
import { useNavigate } from 'react-router-dom';

export const SmartwatchEvents = () => {
    const [originalEvents, setOriginalEvents] = useState([]);
    const [allEvents, setAllEvents] = useState([]);
    const [currentEvents, setCurrentEvents] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchType, setSearchType] = useState('all');
    const [eventType, setEventType] = useState('');
    const [isReload, setIsReload] = useState(true);
    const [eventsPerPage] = useState(5);
    const user = useSelector(state => state.auth.user);
    const navigate = useNavigate();

    const { t } = useTranslation();
    const toast = useToast();
    const searchInputRef = useRef(null);
    const isMobile = useBreakpointValue({ base: true, md: false });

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

    const eventTypes = [
        'FALLDOWN', 'MEDICINE_REMINDER', 'LOW_BATTERY', 'SHOCK',
        'POWER_OFF', 'WATCH_REMOVED', 'WATCH_CONNECTED',
        'WATCH_DISCONNECTED', 'OXYGEN', 'BLOOD_PRESSURE', 'GEO_FENCE', 'TEMPERATURE',
    ];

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

    const eventTypeColors = {
        FALLDOWN: 'red', MEDICINE_REMINDER: 'blue.200', LOW_BATTERY: 'yellow',
        SHOCK: 'orange.200', POWER_OFF: 'gray.200', WATCH_REMOVED: 'purple.200',
        WATCH_CONNECTED: 'green.200', WATCH_DISCONNECTED: 'red',
        OXYGEN: 'cyan.200', BLOOD_PRESSURE: 'teal.200',
        GEO_FENCE: 'lime.200', TEMPERATURE: 'amber.200',
    };

    useEffect(() => {
        if (!isReload) return;

        let disposed = false;
        const ctrl = new AbortController();

        const fetchAllEvents = async () => {
            try {
                const events = await getAllEventsNotRead({ signal: ctrl.signal, silent: true });
                if (!disposed) {
                    setOriginalEvents(events);
                    setIsReload(false);
                }
            } catch (err) {
                if (!disposed) console.error("Error fetching events", err);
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
                    return (event?.SmartWatch?.imei?.toLowerCase() || '').includes(searchQuery.toLowerCase());
                }
                return true;
            });
        }

        if (eventType) {
            filtered = filtered.filter(e => e.name === eventType);
        }

        setAllEvents(filtered);
    }, [searchQuery, searchType, eventType, originalEvents]);

    const handlePageChange = (start, end) => {
        setCurrentEvents(allEvents.slice(start, end));
    };

    const handleMarkAllAsRead = async () => {
        try {
            await markAsReadAllEvent();
            okToast(toast, t('Events read'));
            setIsReload(true);
        } catch {
            errorToast(toast, t('Error events read'));
        }
    };

    const handleDeleteAllRead = async () => {
        try {
            await deleteAllReadEvents();
            okToast(toast, t('Events read deleted'));
            setIsReload(true);
        } catch {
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

                <Stack direction={{ base: 'column', md: 'row' }} spacing={2} alignItems='center' width={{ base: '100%', md: 'auto' }}>
                    <Button bg='#4FD1C5' _hover={{ bg: '#4A5568', color: 'white' }} color='white' onClick={onOpenMarkAsRead}>
                        {t('All read')}
                    </Button>
                    {!['cuidadora', 'auxiliar', 'enfermera', 'medico', 'limpiadora', 'fisio'].includes(user?.role) && (
                        <Button variant='redAow' _hover={{ bg: '#4A5568', color: 'white' }} color='white' onClick={onOpenDeleteAllRead}>
                            {t('Delete read events')}
                        </Button>
                    )}
                </Stack>
            </Flex>

            <Box
                p={3}
                bg="gray.50"
                rounded="md"
                shadow="sm"
                border="1px solid"
                borderColor="gray.200"
            >
                <Stack direction={{ base: 'column', md: 'row' }} spacing={2} align="center">
                    <Input
                        ref={searchInputRef}
                        placeholder={t('Search events')}
                        value={searchQuery ?? ""}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        w={{ base: "65%" }}
                        size="sm"
                    />
                    <select
                        value={searchType ?? ""}
                        onChange={(e) => {
                            setSearchType(e.target.value);
                            searchInputRef.current?.focus();
                        }}
                        style={{
                            height: "32px",
                            fontSize: "0.95rem",
                            padding: "0 8px",
                            borderRadius: "6px"
                        }}
                    >
                        <option value="all">{t('Choose filter')}</option>
                        <option value="name">{t('Name')}</option>
                        <option value="imei">IMEI</option>
                    </select>
                </Stack>

                <Box mt={4}>
                    {isMobile ? (
                        <Select value={eventType ?? ""} onChange={(e) => setEventType(e.target.value)}>
                            <option value="">{t('All types')}</option>
                            {eventTypes.map(type => (
                                <option key={type} value={type ?? ""}>
                                    {eventTypeLabels[type]}
                                </option>
                            ))}
                        </Select>
                    ) : (
                        <Stack direction="row" wrap="wrap" spacing={2} mt={2}>
                            {eventTypes.map(type => (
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
                    )}
                </Box>
            </Box>

            {currentEvents.map((event, idx) => (
                <CardEvent
                    key={event.id || idx}
                    event={event}
                    setIsReload={setIsReload}
                    isReload={isReload}
                    bgColor={eventTypeColors[event.name] || 'white'}
                />
            ))}

            <Pagination
                totalItems={allEvents.length}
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
