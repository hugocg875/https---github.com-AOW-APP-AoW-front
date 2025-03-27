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
import { HeaderAll } from '../general/HeaderAll';
import { CardsUsers } from './subcomponents/CardsUsers';
import { useEffect, useState } from 'react';

import { getAllUsers, getUsersByName } from '../../services/UserServices';
import { FormModalUsers } from './modal/FormModalUsers';
import { FormModalViewCenters } from './modal/FormModalViewCenters';
import { FormModalViewPatients } from './modal/FormModalViewPatients';
import { errorToast } from '../../utils/toast';
import { Pagination } from '../general/Pagination';

export const ViewAllUsers = () => {
    const {
        isOpen: isOpenModalUser,
        onOpen: onOpenModalUser,
        onClose: onCloseModalUser,
    } = useDisclosure();

    const [isReload, setIsReload] = useState(false);
    const {
        isOpen: isOpenModalViewCenters,
        onOpen: onOpenModalViewCenters,
        onClose: onCloseModalViewCenters,
    } = useDisclosure();
    const {
        isOpen: isOpenModalViewPatients,
        onOpen: onOpenModalViewPatients,
        onClose: onCloseModalViewPatients,
    } = useDisclosure();

    const [isUpdateData, setIsUpdateData] = useState(false);
    const [isReloadCentersByUser, setIsReloadCentersByUser] = useState(false);
    const [isReloadPatientsByUser, setIsReloadPatientsByUser] = useState(false);

    const [users, setUsers] = useState([]);
    const [currentUsers, setCurrentUsers] = useState([]); // Usuarios visibles en la página actual
    const [dataUserUpdate, setDataUserUpdate] = useState({});
    const [step, setStep] = useState(1);
    const [isFinishGetAllPatients, setIsFinishGetAllPatients] = useState(false);
    const [isFinishGetUsers, setIsFinishGetUsers] = useState(false);
    const [userIdSelect, setUserIdSelect] = useState('');
    const [onCloseStatus, setOnCloseStatus] = useState(false);

    const [searchQuery, setSearchQuery] = useState('');
    const [searchType, setSearchType] = useState('all'); // Nuevo estado para el tipo de filtro

    const [currentPage, setCurrentPage] = useState(1); // Página actual
    const usersPerPage = 7; // Número de usuarios por página

    // Obtener usuarios y aplicar filtros
    useEffect(() => {
        const getUsers = async () => {
            try {
                let allUsers = [];
                if (searchType === 'all') {
                    allUsers = await getAllUsers(); // Obtiene todos los usuarios
                } else if (searchType === 'name') {
                    allUsers = await getUsersByName(searchQuery); // Filtra por nombre
                } else if (searchType === 'email') {
                    allUsers = (await getAllUsers()).filter(user =>
                        user.email?.toLowerCase().includes(searchQuery.toLowerCase())
                    ); // Filtra por email
                }
                setUsers(Array.isArray(allUsers) ? allUsers : []);
                setIsFinishGetUsers(true);
            } catch (error) {
                errorToast(error, 'Error al obtener los usuarios');
            }
        };

        setIsReload(false);
        getUsers();
    }, [isReload, searchQuery, searchType]);

    // Actualizar los usuarios visibles según la página actual
    useEffect(() => {
        const startIndex = (currentPage - 1) * usersPerPage;
        const endIndex = startIndex + usersPerPage;
        setCurrentUsers(users.slice(startIndex, endIndex));
    }, [currentPage, users]);

    const handlePageChange = (pageNumber) => {
        setCurrentPage(pageNumber);
        const startIndex = (pageNumber - 1) * usersPerPage;
        const endIndex = startIndex + usersPerPage;
        setCurrentUsers(users.slice(startIndex, endIndex));
    };

    return (
        <>
            <Stack m={{ base: 5, lg: 10 }}>
                <HeaderAll title="Usuarios" />
                <Stack>
                    {/* Barra de búsqueda y selección de filtros */}
                    <Stack
                        direction={{ base: "column", md: "row" }}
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
                            placeholder="Buscar usuarios..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            w={{ base: "100%", md: "50%" }}
                        />
                        <Stack direction="row" spacing={4} align="center" w="100%">
                            <h1>Filtros:</h1>
                            <select
                                value={searchType}
                                onChange={(e) => setSearchType(e.target.value)}
                            >
                                <option value="all">Sin filtro</option>
                                <option value="name">Nombre</option>
                                <option value="email">Email</option>
                            </select>
                            <Button
                                size="lg"
                                bg="#4FD1C5"
                                color="white"
                                _hover={{ bg: "#4A5568", color: "white" }}
                                ml="auto"
                                onClick={onOpenModalUser} // Abre el modal para agregar un usuario
                            >
                                Agregar
                            </Button>
                        </Stack>
                    </Stack>

                    <VStack>
                        {!isFinishGetUsers ? (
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
                                {currentUsers.length === 0 ? (
                                    <Center minW={'100%'}>
                                        <Text fontSize="2xl">No hay usuarios asignados</Text>
                                    </Center>
                                ) : (
                                    currentUsers.map(user => (
                                        <Box minW={'100%'} key={user.userId}>
                                            <CardsUsers
                                                user2={user}
                                                isAdmin={user?.isAdmin}
                                                setIsReload={setIsReload}
                                                isReload={isReload}
                                                onOpenFormModal={onOpenModalUser}
                                                onOpenFormModalViewCenters={
                                                    onOpenModalViewCenters
                                                }
                                                onOpenFormModalViewPatients={
                                                    onOpenModalViewPatients
                                                }
                                                setIsUpdateData={setIsUpdateData}
                                                setDataUserUpdate={
                                                    setDataUserUpdate
                                                }
                                                setStep={setStep}
                                                setUserIdSelect={setUserIdSelect}
                                            />
                                        </Box>
                                    ))
                                )}
                                <Pagination
                                    totalItems={users.length}
                                    itemsPerPage={usersPerPage}
                                    currentPage={currentPage}
                                    onPageChange={handlePageChange}
                                />
                            </>
                        )}
                    </VStack>
                </Stack>
            </Stack>
            {isOpenModalUser && (
                <FormModalUsers
                    isOpen={isOpenModalUser}
                    onClose={onCloseModalUser}
                    setIsReload={setIsReload}
                    isReload={isReload}
                    isUpdateData={isUpdateData}
                    setIsUpdateData={setIsUpdateData}
                    dataUserUpdate={dataUserUpdate}
                    setDataUserUpdate={setDataUserUpdate}
                    step={step}
                    setStep={setStep}
                    userIdSelect={userIdSelect}
                    isReloadCentersByUser={isReloadCentersByUser}
                    setIsReloadCentersByUser={setIsReloadCentersByUser}
                    isReloadPatientsByUser={isReloadPatientsByUser}
                    setIsReloadPatientsByUser={setIsReloadPatientsByUser}
                    setOnCloseStatus={setOnCloseStatus}
                    onCloseStatus={onCloseStatus}
                />
            )}
            {isOpenModalViewCenters && (
                <FormModalViewCenters
                    isOpen={isOpenModalViewCenters}
                    onClose={onCloseModalViewCenters}
                    setUserIdSelect={setUserIdSelect}
                    isFinishGetAllPatients={isFinishGetAllPatients}
                    setIsFinishGetAllPatients={setIsFinishGetAllPatients}
                    onOpenModalUser={onOpenModalUser}
                    setStep={setStep}
                    userIdSelect={userIdSelect}
                    isReloadCentersByUser={isReloadCentersByUser}
                    setIsReloadCentersByUser={setIsReloadCentersByUser}
                    setOnCloseStatus={setOnCloseStatus}
                />
            )}
            {isOpenModalViewPatients && (
                <FormModalViewPatients
                    isOpen={isOpenModalViewPatients}
                    onClose={onCloseModalViewPatients}
                    setUserIdSelect={setUserIdSelect}
                    isFinishGetAllPatients={isFinishGetAllPatients}
                    setIsFinishGetAllPatients={setIsFinishGetAllPatients}
                    onOpenModalUser={onOpenModalUser}
                    setStep={setStep}
                    userIdSelect={userIdSelect}
                    isReloadPatientsByUser={isReloadPatientsByUser}
                    setIsReloadPatientsByUser={setIsReloadPatientsByUser}
                    setOnCloseStatus={setOnCloseStatus}
                />
            )}
        </>
    );
};
