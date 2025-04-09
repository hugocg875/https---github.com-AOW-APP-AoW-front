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

import { getAllUsers } from '../../services/UserServices';
import { FormModalUsers } from './modal/FormModalUsers';
import { FormModalViewCenters } from './modal/FormModalViewCenters';
import { FormModalViewPatients } from './modal/FormModalViewPatients';
import { errorToast } from '../../utils/toast';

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
	const [allUsers, setAllUsers] = useState([]); // Estado para almacenar todos los usuarios

	const [dataUserUpdate, setDataUserUpdate] = useState({});
	const [step, setStep] = useState(1);
	const [isFinishGetAllPatients, setIsFinishGetAllPatients] = useState(false);
	const [isFinishGetUsers, setIsFinishGetUsers] = useState(false);
	const [userIdSelect, setUserIdSelect] = useState('');
	const [onCloseStatus, setOnCloseStatus] = useState(false);

	const [searchQuery, setSearchQuery] = useState('');
	const [searchType, setSearchType] = useState('all'); // Nuevo estado para el tipo de filtro

	useEffect(() => {
		const getUsers = async () => {
			try {
                const allUsersData = await getAllUsers(); // Obtiene todos los usuarios
                setAllUsers(allUsersData); // Almacena todos los usuarios en un estado separado
                setUsers(allUsersData); // Inicialmente muestra todos los usuarios
                setIsFinishGetUsers(true);
            } catch (error) {
                errorToast(error, 'Error al obtener los usuarios');
            }
        };

		getUsers();
	}, [isReload]);

	useEffect(() => {
        const filterUsers = () => {
            if (searchType === 'all') {
                setUsers(allUsers); // Muestra todos los usuarios
            } else {
                const filteredUsers = allUsers.filter((user) => {
                    if (searchType === 'name') {
                        return (user.name?.toLowerCase() || '').includes(searchQuery.toLowerCase());
                    } else if (searchType === 'email') {
                        return (user.email?.toLowerCase() || '').includes(searchQuery.toLowerCase());
                    } else if (searchType === 'lastname') {
                        return (user.lastname?.toLowerCase() || '').includes(searchQuery.toLowerCase());
					}
                    return false;
                });
                setUsers(filteredUsers);
            }
        };

        filterUsers();
    }, [searchQuery, searchType, allUsers]);

	return (
		<>
			<Stack m={{ base: 5, lg: 10 }}>
				<Stack>
					{/* Search Bar */}
					<Stack
						direction={{ base: "column", md: "row" }}
						spacing={4}
						align="center"
						w="100%"
						position="sticky"
						top="20"
						zIndex="10"
						bg="white"
						p={4}
						boxShadow="0px 2px 5px 5px lightgrey"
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
								<option value="all">Elegir Filtro</option>
								<option value="name">Nombre</option>
								<option value="lastname">Apellidos</option>
								<option value="email">Email</option>
							</select>
							<Button
								size="lg"
								bg="#4FD1C5"
								color="white"
								_hover={{ bg: "#4A5568", color: "white" }}
								ml= "auto" 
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
								{users.length === 0 ? (
									<Center minW={'100%'}>
										<Text fontSize="2xl">No hay usuarios asignados</Text>
									</Center>
								) : (
									users.map(user => (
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
