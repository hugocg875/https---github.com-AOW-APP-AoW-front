import { useState, useEffect } from 'react';
import { Stack, SimpleGrid, Box, Image } from '@chakra-ui/react';
import { SmartwatchEvents } from './subcomponents/SmartwatchEvents';
import EmergencyButtonEvents from './subcomponents/EmergencyButtonEvents';
import { getAllEventsNotRead } from '../../services/EventServices'; // Ajusta el path si es necesario

export const EventSelect = () => {
	const [selectedType, setSelectedType] = useState(null);
	const [hasWatchEvents, setHasWatchEvents] = useState(false);
	const [hasEmergencyButtonEvents, setHasEmergencyButtonEvents] = useState(false);

	useEffect(() => {
		const fetchEvents = async () => {
			const allEvents = await getAllEventsNotRead();
			setHasWatchEvents(allEvents.some(e => e.SmartWatch));
			setHasEmergencyButtonEvents(allEvents.some(e => e.name === 'EMERGENCY_BUTTON'));
		};
		fetchEvents();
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
		<Stack m={{ base: 5, lg: 10 }}>
			{!selectedType ? (
				<SimpleGrid columns={{ base: 1, md: 2 }} spacing={8}>
					<Box
						cursor={hasWatchEvents ? "pointer" : "not-allowed"}
						onClick={() => handleSelect('watch')}
						opacity={hasWatchEvents ? 1 : 0.5}
					>
						<Image src={hasWatchEvents ? "/images/watch_on.png" : "/images/watch_off.png"} alt="Smartwatch" mx="auto" boxSize="400px" />
					</Box>

					<Box
						cursor={hasEmergencyButtonEvents ? "pointer" : "not-allowed"}
						onClick={() => handleSelect('emergency')}
						opacity={hasEmergencyButtonEvents ? 1 : 0.5}
					>
						<Image src={hasEmergencyButtonEvents ? "/images/token_on.png" : "/images/token_off.png"} alt="Emergency Button" mx="auto" boxSize="400px" />
					</Box>
				</SimpleGrid>
			) : selectedType === 'watch' ? (
				<SmartwatchEvents onBack={() => setSelectedType(null)} />
			) : (
				<EmergencyButtonEvents onBack={() => setSelectedType(null)} />
			)}
		</Stack>
	);
};
