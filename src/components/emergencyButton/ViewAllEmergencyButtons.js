import { Stack, useDisclosure, Input, Button, } from '@chakra-ui/react';
import { useEffect, useState } from 'react';
import { getAllEmergencyButtons } from '../../services/EmergencyButtonsServices';
import { FormModalEmergencyButton } from './modal/FormModalEmergencyButton';
import { initialEmergencyButton } from '../../data/initData';
import { CardEmergencyButton } from './subcomponents/CardEmergencyButton';
import { Pagination } from '../general/Pagination';
import { useTranslation } from 'react-i18next';

export const ViewAllEmergencyButtons = () => {
    const {
        isOpen: isOpenModalCreateEmergencyButton,
        onOpen: onOpenModalCreateEmergencyButton,
        onClose: onCloseModalCreateEmergencyButton,
    } = useDisclosure();
    const [emergencybuttons, setEmergencyButtons] = useState([]);
    const [filteredEmergencyButtons, setFilteredEmergencyButtons] = useState([]);
    const [isReload, setIsReload] = useState(false);
    const [isUpdate, setIsUpdate] = useState(false);
    const [inputEmergencyButtons, setInputEmergencyButtons] = useState(initialEmergencyButton);
    const [searchQuery, setSearchQuery] = useState(''); // Texto de búsqueda
    const [searchType, setSearchType] = useState('all'); // Tipo de filtro
    const [emergencyButtonsPerPage] = useState(5);
    const { t } = useTranslation();

    useEffect(() => {
        const allEmergencyButtons = async () => {
            const emergencybuttons = await getAllEmergencyButtons();
            setEmergencyButtons(emergencybuttons);
            setFilteredEmergencyButtons(emergencybuttons);
        };

        allEmergencyButtons();
    }, [isReload]);

    useEffect(() => {
        const filterEmergencyButtons = () => {
            let filtered = emergencybuttons;

            if (searchType !== 'all') {
                filtered = filtered.filter(emergencybutton => {
                    if (searchType === 'name') {
                        return emergencybutton.Patient?.name.toLowerCase().includes(searchQuery.toLowerCase());
                    } else if (searchType === 'surname') {
						return emergencybutton.Patient?.lastname?.toLowerCase().includes(searchQuery.toLowerCase());
					}  else if (searchType === 'center') {
                        return emergencybutton.Center?.name?.toLowerCase().includes(searchQuery.toLowerCase());
                    } else if (searchType === 'telefono') {
                        return emergencybutton.phoneNumber?.toString().toLowerCase().includes(searchQuery.toLowerCase());
                    } else if (searchType === 'modelo') {
                        return emergencybutton.model?.toString().includes(searchQuery);
                    } else if (searchType === 'imei') {
                        return emergencybutton.imei?.toString().includes(searchQuery);
                    }
                    return false;
                });
            }

            setFilteredEmergencyButtons(filtered);
        };

        filterEmergencyButtons();
    }, [searchQuery, searchType, emergencybuttons]);

    const [currentEmergencyButtons, setCurrentEmergencyButtons] = useState([]);

	const handlePageChange = (startIndex, endIndex) => {
		const newEmergencyButtons = filteredEmergencyButtons.slice(startIndex, endIndex);
		if (JSON.stringify(currentEmergencyButtons) !== JSON.stringify(newEmergencyButtons)) {
			setCurrentEmergencyButtons(newEmergencyButtons);
		}
	};

    return (
        <>
            <Stack m={{ base: 5, lg: 10 }}>
                <Stack>
                    {/* Barra de búsqueda y selección de filtros */}
                    <Stack
                        direction={{ base: 'column', md: 'row' }}
                        spacing={4}
                        align="center"
                        w="100%"
                        position="sticky"
                        top="20"
                        zIndex="10"
                        bg="white"
                        p={4}
                    >
                        <Box w={{ base: '100%', md: '25%' }}>
                            <select
                                value={searchType}
                                onChange={(e) => setSearchType(e.target.value)}
                                style={{
                                    width: '100%',
                                    padding: '8px',
                                    borderRadius: '6px',
                                    border: '1px solid #ccc',
                                }}
                            >
                                <option value="all">{t('No filter')}</option>
                                <option value="name">{t('Name')}</option>
                                <option value="surname">{t('Surname')}</option>
                                <option value="center">{t('Center')}</option>
                                <option value="telefono">{t('Phone')}</option>
                                <option value="modelo">{t('Model')}</option>
                                <option value="imei">IMEI</option>
                            </select>
                        </Box>

                        <Box w={{ base: '100%', md: '50%' }}>
                            <Input
                                placeholder={t('Search button')}
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                w="100%"
                            />
                        </Box>

                            <Button
                                size="lg"
                                bg="#4FD1C5"
                                color="white"
                                _hover={{ bg: "#4A5568", color: "white" }}
                                ml="auto"
                                onClick={onOpenModalCreateEmergencyButton}
                            >
                                {t('Add')}
                            </Button>
                        </Stack>
                    </Stack>
                    {/* Mostrar pulsadores */}
                    {currentEmergencyButtons?.map((emergencybutton, index) => (
                        <CardEmergencyButton
                            key={index}
                            emergencybutton={emergencybutton}
                            isReload={isReload}
                            setIsReload={setIsReload}
                            setIsUpdate={setIsUpdate}
                            onOpen={onOpenModalCreateEmergencyButton}
                            setInputEmergencyButtons={setInputEmergencyButtons}
                        />
                    ))}
                    <Pagination
						totalItems={filteredEmergencyButtons.length}
						itemsPerPage={emergencyButtonsPerPage}
						onPageChange={handlePageChange}
					/>
                </Stack>
            </Stack>
            {isOpenModalCreateEmergencyButton && (
                <FormModalEmergencyButton
                    isOpen={isOpenModalCreateEmergencyButton}
                    onClose={onCloseModalCreateEmergencyButton}
                    isReload={isReload}
                    setIsReload={setIsReload}
                    inputEmergencyButton={inputEmergencyButtons}
                    setInputEmergencyButton={setInputEmergencyButtons}
                    isUpdate={isUpdate}
                    setIsUpdate={setIsUpdate}
                />
            )}
        </>
    );

}