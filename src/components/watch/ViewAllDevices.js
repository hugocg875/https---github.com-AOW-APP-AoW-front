import { Stack, useDisclosure, Input, Button, Center, Spinner, Box, Text, VStack } from '@chakra-ui/react';
import { HeaderAll } from '../general/HeaderAll';
import { useEffect, useState } from 'react';
import { getAllWatches } from '../../services/WatchService';
import { FormModalWatch } from './modal/FormModalWatch';
import { initialWatch } from '../../data/initData';
import { CardDevice } from './subcomponents/CardDevice';
import { Pagination } from '../general/Pagination';

export const ViewAllDevices = () => {
    const {
        isOpen: isOpenModalCreateSmartWatch,
        onOpen: onOpenModalCreateSmartWatch,
        onClose: onCloseModalCreateSmartWatch,
    } = useDisclosure();

    const [smartwatches, setSmartwatches] = useState([]);
    const [filteredWatches, setFilteredWatches] = useState([]);
    const [currentWatches, setCurrentWatches] = useState([]); // Dispositivos visibles en la página actual
    const [isReload, setIsReload] = useState(false);
    const [isUpdate, setIsUpdate] = useState(false);
    const [inputWatch, setInputWatch] = useState(initialWatch);
    const [searchQuery, setSearchQuery] = useState(''); // Texto de búsqueda
    const [searchType, setSearchType] = useState('all'); // Tipo de filtro
    const [currentPage, setCurrentPage] = useState(1); // Página actual
    const devicesPerPage = 5; // Número de dispositivos por página

    // Obtener todos los dispositivos
    useEffect(() => {
        const allSmartwatches = async () => {
            const smartwatches = await getAllWatches();
            setSmartwatches(smartwatches);
            setFilteredWatches(smartwatches);
        };

        allSmartwatches();
    }, [isReload]);

    // Filtrar dispositivos según el texto de búsqueda y el tipo de filtro
    useEffect(() => {
        const filterWatches = () => {
            let filtered = smartwatches;

            if (searchType !== 'all') {
                filtered = filtered.filter(smartwatch => {
                    if (searchType === 'name') {
                        return smartwatch.Patient?.name.toLowerCase().includes(searchQuery.toLowerCase());
                    } else if (searchType === 'center') {
                        return smartwatch.Center?.name?.toLowerCase().includes(searchQuery.toLowerCase());
                    } else if (searchType === 'telefono') {
                        return smartwatch.phoneNumber?.toString().toLowerCase().includes(searchQuery.toLowerCase());
                    } else if (searchType === 'modelo') {
                        return smartwatch.model?.toString().includes(searchQuery);
                    } else if (searchType === 'imei') {
                        return smartwatch.imei?.toString().includes(searchQuery);
                    }
                    return false;
                });
            }

            setFilteredWatches(filtered);
        };

        filterWatches();
    }, [searchQuery, searchType, smartwatches]);

    // Actualizar los dispositivos visibles según la página actual
    useEffect(() => {
        const startIndex = (currentPage - 1) * devicesPerPage;
        const endIndex = startIndex + devicesPerPage;
        setCurrentWatches(filteredWatches.slice(startIndex, endIndex));
    }, [currentPage, filteredWatches]);

    const handlePageChange = (pageNumber) => {
        setCurrentPage(pageNumber);
        const startIndex = (pageNumber - 1) * devicesPerPage;
        const endIndex = startIndex + devicesPerPage;
        setCurrentWatches(filteredWatches.slice(startIndex, endIndex));
    };

    return (
        <>
            <Stack m={{ base: 5, lg: 10 }}>
                <HeaderAll title="Dispositivos" />
                <Stack>
                    {/* Barra de búsqueda y selección de filtros */}
                    <Stack
                        direction={{ base: 'column', md: 'row' }}
                        spacing={4}
                        align="center"
                        w="100%"
                        position="sticky"
                        top="0"
                        zIndex="10"
                        bg="white"
                        p={4}
                    >
                        <Input
                            placeholder="Buscar dispositivos..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            w={{ base: '100%', md: '50%' }}
                        />
                        <Stack direction="row" spacing={4} align="center" w="100%">
                            <h1>Filtros:</h1>
                            <select
                                value={searchType}
                                onChange={(e) => setSearchType(e.target.value)}
                            >
                                <option value="all">Sin filtro</option>
                                <option value="name">Paciente</option>
                                <option value="center">Centro</option>
                                <option value="telefono">Teléfono</option>
                                <option value="modelo">Modelo</option>
                                <option value="imei">IMEI</option>
                            </select>
                            <Button
                                size="lg"
                                bg="#4FD1C5"
                                color="white"
                                _hover={{ bg: "#4A5568", color: "white" }}
                                ml="auto"
                                onClick={onOpenModalCreateSmartWatch}
                            >
                                Agregar
                            </Button>
                        </Stack>
                    </Stack>

                    <VStack>
                        {currentWatches.length === 0 ? (
                            <Center minW={'100%'}>
                                <Text fontSize="2xl">No hay dispositivos asignados</Text>
                            </Center>
                        ) : (
                            currentWatches.map((smartwatch, index) => (
                                <Box w={'100%'} key={index}>
                                    <CardDevice
                                        smartwatch={smartwatch}
                                        isReload={isReload}
                                        setIsReload={setIsReload}
                                        setIsUpdate={setIsUpdate}
                                        onOpen={onOpenModalCreateSmartWatch}
                                        setInputWatch={setInputWatch}
                                    />
                                </Box>
                            ))
                        )}
                        <Pagination
                            totalItems={filteredWatches.length}
                            itemsPerPage={devicesPerPage}
                            currentPage={currentPage}
                            onPageChange={handlePageChange}
                        />
                    </VStack>
                </Stack>
            </Stack>
            {isOpenModalCreateSmartWatch && (
                <FormModalWatch
                    isOpen={isOpenModalCreateSmartWatch}
                    onClose={onCloseModalCreateSmartWatch}
                    isReload={isReload}
                    setIsReload={setIsReload}
                    inputWatch={inputWatch}
                    setInputWatch={setInputWatch}
                    isUpdate={isUpdate}
                    setIsUpdate={setIsUpdate}
                />
            )}
        </>
    );
};
