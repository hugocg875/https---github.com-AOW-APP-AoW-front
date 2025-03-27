import {
    Box,
    Center,
    Spinner,
    Stack,
    Text,
    VStack,
    useDisclosure,
    Input,
    Button,
} from '@chakra-ui/react';
import { CardsCenters } from './subcomponents/CardsCenters';
import { useEffect, useState } from 'react';
import { getAllCenter } from '../../services/CenterServices';
import { HeaderAll } from '../general/HeaderAll';
import { FormModalCenters } from './modal/FormModalCenters';
import { errorToast } from '../../utils/toast';
import { Pagination } from '../general/Pagination';

export const ViewAllCenters = () => {
    const { isOpen, onOpen, onClose } = useDisclosure();
    const [isUpdateData, setIsUpdateData] = useState(false);
    const [isReload, setIsReload] = useState(false);
    const [centers, setCenters] = useState([]);
    const [allCenters, setAllCenters] = useState([]);
    const [dataCenterUpdate, setDataCenterUpdate] = useState({});
    const [isFinishGetCenters, setIsFinishGetCenters] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchType, setSearchType] = useState('all');
    const [currentPage, setCurrentPage] = useState(1);
    const [currentCenters, setCurrentCenters] = useState([]);
    const centersPerPage = 5;

    useEffect(() => {
        const getCenters = async () => {
            try {
                const allCentersData = await getAllCenter(); // Carga todos los centros
                setAllCenters(allCentersData); // Almacena todos los centros en un estado separado
                setCenters(allCentersData); // Inicialmente muestra todos los centros
                setIsFinishGetCenters(true);
            } catch (error) {
                errorToast(error, 'Error al obtener los centros');
            }
        };

        getCenters();
    }, [isReload]);

    useEffect(() => {
        const filterCenters = () => {
            if (searchType === 'all') {
                setCenters(allCenters); // Muestra todos los centros
            } else {
                const filteredCenters = allCenters.filter((center) => {
                    if (searchType === 'email') {
                        return (center.email?.toLowerCase() || '').includes(searchQuery.toLowerCase());
                    } else if (searchType === 'cifdni') {
                        return (center.cifDni?.toLowerCase() || '').includes(searchQuery.toLowerCase());
                    } else if (searchType === 'cityname') {
                        return (center.city?.toLowerCase() || '').includes(searchQuery.toLowerCase());
                    } else if (searchType === 'centername') {
                        return (center.name?.toLowerCase() || '').includes(searchQuery.toLowerCase());
                    } else if (searchType === 'telefono') {
                        return (center.phoneNumber?.toLowerCase() || '').includes(searchQuery.toLowerCase());
                    }
                    return false;
                });
                setCenters(filteredCenters);
            }
        };

        filterCenters();
    }, [searchQuery, searchType, allCenters]);

    // Actualizar los centros visibles según la página actual
    useEffect(() => {
        const startIndex = (currentPage - 1) * centersPerPage;
        const endIndex = startIndex + centersPerPage;
        setCurrentCenters(centers.slice(startIndex, endIndex));
    }, [currentPage, centers]);

    const handlePageChange = (pageNumber) => {
        setCurrentPage(pageNumber);
        const startIndex = (pageNumber - 1) * centersPerPage;
        const endIndex = startIndex + centersPerPage;
        setCurrentCenters(centers.slice(startIndex, endIndex));
    };

    return (
        <>
            <Stack m={{ base: 5, lg: 10 }}>
                <HeaderAll title="Centros" />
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
                            placeholder="Buscar centros..."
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
                                <option value="email">Email</option>
                                <option value="cifdni">CIF/DNI</option>
                                <option value="cityname">Ciudad</option>
                                <option value="centername">Centro</option>
                                <option value="telefono">Teléfono</option>
                            </select>
                            <Button
                                size="lg"
                                bg="#4FD1C5"
                                color="white"
                                _hover={{ bg: "#4A5568", color: "white" }}
                                ml="auto"
                                onClick={onOpen} // Abre el modal para agregar un centro
                            >
                                Agregar
                            </Button>
                        </Stack>
                    </Stack>

                    <VStack>
                        {!isFinishGetCenters ? (
                            <Center p={5}>
                                <Spinner
                                    thickness="4px"
                                    speed="0.65s"
                                    emptyColor="gray.200"
                                    color="teal300"
                                    size="xl"
                                />
                            </Center>
                        ) : (
                            <>
                                {currentCenters.length === 0 ? (
                                    <Center minW={'100%'}>
                                        <Text fontSize="2xl">No hay centros asignados</Text>
                                    </Center>
                                ) : (
                                    currentCenters.map((center) => (
                                        <Box w={'100%'} key={center.center_id}>
                                            <CardsCenters
                                                center={center}
                                                setIsReload={setIsReload}
                                                isReload={isReload}
                                                onOpenFormModal={onOpen}
                                                setIsUpdateData={setIsUpdateData}
                                                setDataCenterUpdate={setDataCenterUpdate}
                                            />
                                        </Box>
                                    ))
                                )}
                                <Pagination
                                    totalItems={centers.length}
                                    itemsPerPage={centersPerPage}
                                    currentPage={currentPage}
                                    onPageChange={handlePageChange}
                                />
                            </>
                        )}
                    </VStack>
                </Stack>
            </Stack>
            <FormModalCenters
                isOpen={isOpen}
                onClose={onClose}
                setIsReload={setIsReload}
                isReload={isReload}
                isUpdateData={isUpdateData}
                setIsUpdateData={setIsUpdateData}
                dataCenterUpdate={dataCenterUpdate}
                setDataCenterUpdate={setDataCenterUpdate}
            />
        </>
    );
};
