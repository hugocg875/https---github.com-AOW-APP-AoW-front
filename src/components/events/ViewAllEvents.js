import { Box, Image, SimpleGrid, Heading } from '@chakra-ui/react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SmartwatchEvents } from './subcomponents/SmartwatchEvents';

import EmergencyButtonEvents from './subcomponents/EmergencyButtonEvents';

export const ViewAllEvents = () => {
	const { t } = useTranslation();
	const [selectedType, setSelectedType] = useState(null); // 'watch' o 'emergency'

	const handleSelect = (type) => {
		if (!selectedType) {
			setSelectedType(type);
		}
	};

	const isSelectionActive = !selectedType;

	return (
		<Box m={{ base: 5, lg: 10 }}>
			{!selectedType ? (
				<>
					<Heading mb={6} size="lg" textAlign="center">
						{t('Select device type')}
					</Heading>
					<SimpleGrid columns={{ base: 1, md: 2 }} spacing={10} justifyItems="center">
						{/* Smartwatch */}
						<Box
							cursor={isSelectionActive ? 'pointer' : 'default'}
							onClick={() => isSelectionActive && handleSelect('watch')}
							transition="transform 0.3s ease"
							_hover={isSelectionActive ? { transform: 'scale(1.05)' } : {}}
						>
							<Image
								src={`/images/watch_${isSelectionActive ? 'on' : 'off'}.png`}
								alt="Smartwatch"
								boxSize="400px"
								objectFit="contain"
							/>
						</Box>

						{/* Emergency Button */}
						<Box
							cursor={isSelectionActive ? 'pointer' : 'default'}
							onClick={() => isSelectionActive && handleSelect('emergency')}
							transition="transform 0.3s ease"
							_hover={isSelectionActive ? { transform: 'scale(1.05)' } : {}}
						>
							<Image
								src={`/images/token_${isSelectionActive ? 'on' : 'off'}.png`}
								alt="Emergency Button"
								boxSize="400px"
								objectFit="contain"
							/>
						</Box>
					</SimpleGrid>
				</>
			) : selectedType === 'watch' ? (
				<SmartwatchEvents onBack={() => setSelectedType(null)} />
			) : (
				<EmergencyButtonEvents onBack={() => setSelectedType(null)} />
			)}
		</Box>
	);
};
