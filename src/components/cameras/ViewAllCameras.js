import { Stack, useDisclosure, Input, Button, Center, Spinner, Box, Text, VStack } from '@chakra-ui/react';
import { HeaderAll } from '../general/HeaderAll';
import { useEffect, useState } from 'react';
import { getAllCameras } from '../../services/CameraServices';
import { CardCamera } from './subcomponents/CardCamera';
import { FormModalCamera } from './modal/FormModalCamera';
import { initialCreateCamera } from '../../data/initData';
import { Pagination } from '../general/Pagination';

export const ViewAllCameras = () => {
    const {
        isOpen: isOpenModalCreateCamera,
        onOpen: onOpenModalCreateCamera,
        onClose: onCloseModalCreateCamera,
    } = useDisclosure();

    const [cameras, setCameras] = useState([]);
    const [filteredCameras, setFilteredCameras] = useState([]);
    const [currentCameras, setCurrentCameras] = useState([]); // Cámaras visibles en la página actual
    const [isReload, setIsReload] = useState(false);
    const [isUpdate, setIsUpdate] = useState(false);
    const [inputCamera, setInputCamera] = useState(initialCreateCamera);
    const [searchQuery, setSearchQuery] = useState(''); // Texto de búsqueda
    const [searchType, setSearchType] = useState('all'); // Tipo de filtro
    const [currentPage, setCurrentPage] = useState(1); // Página actual
    const camerasPerPage = 5; // Número de cámaras por página

    // Obtener todas las cámaras
    useEffect(() => {
        const AllCameras = async () => {
            const cameras = await getAllCameras();
            setCameras(cameras);
            setFilteredCameras(cameras);
        };

        AllCameras();
    }, [isReload]);

    // Filtrar cámaras según el texto de búsqueda y el tipo de filtro
    useEffect(() => {
        const filterCameras = () => {
            let filtered = cameras;

            if (searchType !== 'all') {
                filtered = filtered.filter(camera => {
                    if (searchType === 'name') {
                        return camera.Patient?.name.toLowerCase().includes(searchQuery.toLowerCase());
                    } else if (searchType === 'center') {
                        return camera.Center?.name?.toLowerCase().includes(searchQuery.toLowerCase());
                    } else if (searchType === 'serial') {
                        return camera.serial?.toString().toLowerCase().includes(searchQuery.toLowerCase());
                    } else if (searchType === 'modelo') {
                        return camera.model?.toString().includes(searchQuery);
                    } else if (searchType === 'ip') {
                        return camera.ip?.toString().includes(searchQuery);
                    }
                    return false;
                });
            }

            setFilteredCameras(filtered);
        };

        filterCameras();
    }, [searchQuery, searchType, cameras]);

    // Actualizar las cámaras visibles según la página actual
    useEffect(() => {
        const startIndex = (currentPage - 1) * camerasPerPage;
        const endIndex = startIndex + camerasPerPage;
        setCurrentCameras(filteredCameras.slice(startIndex, endIndex));
    }, [currentPage, filteredCameras]);

    const handlePageChange = (pageNumber) => {
        setCurrentPage(pageNumber);
        const startIndex = (pageNumber - 1) * camerasPerPage;
        const endIndex = startIndex + camerasPerPage;
        setCurrentCameras(filteredCameras.slice(startIndex, endIndex));
    };

    return (
        <>
            <Stack m={{ base: 5, lg: 10 }}>
                <HeaderAll title="Cámaras" />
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
                            placeholder="Buscar cámaras..."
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
                                <option value="serial">Serial</option>
                                <option value="modelo">Modelo</option>
                                <option value="ip">IP</option>
                            </select>
                            <Button
                                size="lg"
                                bg="#4FD1C5"
                                color="white"
                                _hover={{ bg: "#4A5568", color: "white" }}
                                ml="auto"
                                onClick={onOpenModalCreateCamera}
                            >
                                Agregar
                            </Button>
                        </Stack>
                    </Stack>

                    <VStack>
                        {currentCameras.length === 0 ? (
                            <Center minW={'100%'}>
                                <Text fontSize="2xl">No hay cámaras asignadas</Text>
                            </Center>
                        ) : (
                            currentCameras.map(camera => (
                                <Box w={'100%'} key={camera.cameraId}>
                                    <CardCamera
                                        camera={camera}
                                        onOpenModalCreateCamera={onOpenModalCreateCamera}
                                        setIsReload={setIsReload}
                                        isReload={isReload}
                                        setIsUpdate={setIsUpdate}
                                        setInputCamera={setInputCamera}
                                    />
                                </Box>
                            ))
                        )}
                        <Pagination
                            totalItems={filteredCameras.length}
                            itemsPerPage={camerasPerPage}
                            currentPage={currentPage}
                            onPageChange={handlePageChange}
                        />
                    </VStack>
                </Stack>
            </Stack>

            <FormModalCamera
                isOpen={isOpenModalCreateCamera}
                onClose={onCloseModalCreateCamera}
                isUpdate={isUpdate}
                setIsUpdate={setIsUpdate}
                setInputCamera={setInputCamera}
                inputCamera={inputCamera}
                isReload={isReload}
                setIsReload={setIsReload}
            />
        </>
    );
};
