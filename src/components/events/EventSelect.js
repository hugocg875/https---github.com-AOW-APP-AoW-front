import { useState, useEffect } from 'react';
import { Stack, SimpleGrid, Box, Image, Heading, Flex } from '@chakra-ui/react';
import { SmartwatchEvents } from './subcomponents/SmartwatchEvents';
import EmergencyButtonEvents from './subcomponents/EmergencyButtonEvents';
import { getAllEventsNotRead } from '../../services/EventServices';
import { useTranslation } from 'react-i18next';

export const EventSelect = () => {
	const [selectedType, setSelectedType] = useState(null);
	const [hasWatchEvents, setHasWatchEvents] = useState(false);
	const [hasEmergencyButtonEvents, setHasEmergencyButtonEvents] = useState(false);
	const { t } = useTranslation();

	useEffect(() => {
	let disposed = false;
	const ctrl = new AbortController();

	const fetchEvents = async () => {
		const allEvents = await getAllEventsNotRead({ signal: ctrl.signal, silent: true });
		if (!disposed) setHasWatchEvents(allEvents.some(e => e.SmartWatch));
	};

	fetchEvents();
	return () => {
		disposed = true;
		ctrl.abort();
	};
	}, []);

	const handleSelect = (type) => {
		if (type === 'watch' && hasWatchEvents) {
			setSelectedType(type);
		}
		if (type === 'emergency' && hasEmergencyButtonEvents) {
			setSelectedType(type);
		}
	};

	return (
		<Stack m={{ base: 5, lg: 10 }} spacing={8}>
			{!selectedType ? (
				<Flex
					direction="column"
					align="center"
					justify="center"
					minHeight="70vh"
				>
					<Heading mb={10} textAlign="center" size="lg">
						{t('Select device type')}
					</Heading>

					<SimpleGrid columns={{ base: 1, md: 2 }} spacing={40}>
						<Box
							cursor={hasWatchEvents ? "pointer" : "not-allowed"}
							onClick={() => handleSelect('watch')}
							opacity={hasWatchEvents ? 1 : 0.5}
							transition="transform 0.3s, box-shadow 0.3s"
							_hover={hasWatchEvents ? { transform: 'scale(1.05)', boxShadow: '0 0 15px rgba(0, 0, 0, 0.3)' } : {}}
							display="flex"
							justifyContent="center"
							borderRadius="10mm" // ← CORREGIDO
						>
							<Image
								src={hasWatchEvents ? "/images/watch_on.png" : "/images/watch_off.png"}
								alt="Smartwatch"
								boxSize={{ base: "250px", md: "350px" }}
								borderRadius="10mm" // ← CORREGIDO
							/>
						</Box>

						<Box
							cursor={hasEmergencyButtonEvents ? "pointer" : "not-allowed"}
							onClick={() => handleSelect('emergency')}
							opacity={hasEmergencyButtonEvents ? 1 : 0.5}
							transition="transform 0.3s, box-shadow 0.3s"
							_hover={hasEmergencyButtonEvents ? { transform: 'scale(1.05)', boxShadow: '0 0 15px rgba(0, 0, 0, 0.3)' } : {}}
							display="flex"
							justifyContent="center"
							borderRadius="10mm" // ← CORREGIDO
						>
							<Image
								src={hasEmergencyButtonEvents ? "/images/token_on.png" : "/images/token_off.png"}
								alt="Emergency Button"
								boxSize={{ base: "250px", md: "350px" }}
								borderRadius="10mm" // ← BORDE REDONDEADO EN LA IMAGEN
							/>
						</Box>

					</SimpleGrid>
				</Flex>
			) : selectedType === 'watch' ? (
				<SmartwatchEvents onBack={() => setSelectedType(null)} />
			) : (
				<EmergencyButtonEvents onBack={() => setSelectedType(null)} />
			)}
		</Stack>
	);
};
