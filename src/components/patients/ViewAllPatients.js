import {
	Box,
	Center,
	Spinner,
	Stack,
	Text,
	useDisclosure,
	Input,
	Button,
} from '@chakra-ui/react';
import { HeaderAll } from '../general/HeaderAll';
import { useEffect, useState } from 'react';
import { getAllPacients } from '../../services/PatientServices';
import { CardPatient } from './subcomponents/CardPatient';
import { FormModalPatient } from './modal/FormModalPatient';
import { useSelector } from 'react-redux';
import { initiateDataPacient } from '../../data/initData';
import { Pagination } from '../general/Pagination';

export const ViewAllPatients = () => {
	const [inputUser, setInputUser] = useState(initiateDataPacient);
	const { user } = useSelector(state => state.auth);
	const { selectCenter } = useSelector(state => state.selectedCenter);
	const [patients, setPatients] = useState([]);
	const [filteredPatients, setFilteredPatients] = useState([]); // Pacientes filtrados
	const [isReload, setIsReload] = useState(false);
	const [isFinishGetAllPatients, setIsFinishGetAllPatients] = useState(false);
	const [isUpdate, setIsUpdate] = useState(false);
	const [searchQuery, setSearchQuery] = useState(''); // Texto de búsqueda
	const [searchType, setSearchType] = useState('all'); // Tipo de filtro
	const [currentPage, setCurrentPage] = useState(1);
	const [currentPatients, setCurrentPatients] = useState([]);
	const patientsPerPage = 5;

	const {
		isOpen: isOpenModalCreatePatient,
		onOpen: onOpenModalCreatePatient,
		onClose: onCloseModalCreatePatient,
	} = useDisclosure();

	const AllPatients = async () => {
		const data = await getAllPacients();
		setPatients(data);
		setFilteredPatients(data);
		setIsFinishGetAllPatients(true);
	};


	/* const AllPatientsAssignedToUser = async () => {}; */

	useEffect(() => {
		AllPatients();
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [selectCenter, user, isReload]);

	/* const onChangeSwitch = e => {
		const { checked } = e.target;
		if (!checked) {
			AllPatients();
		} else {
			AllPatientsAssignedToUser();
		}
	}; */

	// Filtrar pacientes según el texto de búsqueda y el tipo de filtro
	useEffect(() => {
		const filterPatients = () => {
			let filtered = patients;

			if (searchType !== 'all') {
				filtered = filtered.filter(patient => {
					if (searchType === 'name') {
						return patient.name.toLowerCase().includes(searchQuery.toLowerCase());
					} else if (searchType === 'apellido') {
						return patient.lastname.toLowerCase().includes(searchQuery.toLowerCase());
					} else if (searchType === 'dni') {
						return patient.dni.toString().includes(searchQuery);
					} else if (searchType === 'inss') {
						return patient.inss.toString().includes(searchQuery);
					} else if (searchType === 'privado') {
						return patient.privateInsurance.toString().includes(searchQuery);
					}
					return false;
				});
			}

			setFilteredPatients(filtered);
		};

		filterPatients();
	}, [searchQuery, searchType, patients]);

	useEffect(() => {
		const startIndex = (currentPage - 1) * patientsPerPage;
		const endIndex = startIndex + patientsPerPage;
		setCurrentPatients(filteredPatients.slice(startIndex, endIndex));
	}, [currentPage, filteredPatients]);

	const handlePageChange = (pageNumber) => {
		setCurrentPage(pageNumber);
		const startIndex = (pageNumber - 1) * patientsPerPage;
		const endIndex = startIndex + patientsPerPage;
		setCurrentPatients(filteredPatients.slice(startIndex, endIndex));
	};

	return (
		<>
			<Stack m={{ base: 5, lg: 10 }}>
				<HeaderAll
					title='Pacientes'
				// onOpen={onOpenModalCreatePatient}
				/>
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
							placeholder="Buscar pacientes..."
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
								<option value="name">Nombre</option>
								<option value="apellido">Apellido</option>
								<option value="dni">DNI</option>
								<option value="inss">INSS</option>
								<option value="privado">Privada</option>
							</select>
							<Button
								size="lg"
								bg="#4FD1C5"
								color="white"
								_hover={{ bg: "#4A5568", color: "white" }}
								ml="auto"
								onClick={onOpenModalCreatePatient}
							>
								Agregar
							</Button>
						</Stack>
					</Stack>

					{/* Mostrar pacientes */}
					{!isFinishGetAllPatients ? (
						<Center p={5}>
							<Spinner
								thickness='4px'
								speed='0.65s'
								emptyColor='gray.200'
								color='teal300'
								size='xl'
							/>
						</Center>
					) : (
						<>
								{currentPatients.length === 0 && isFinishGetAllPatients ? (
								<Center minW={'100%'} py={4}>
									<Text fontSize='2xl'>
										No hay pacientes asignados
									</Text>
								</Center>
							) : (
								currentPatients.map(patient => (
									<Box key={patient.patientId}>
										<CardPatient
											patient={patient}
											isReload={isReload}
											setIsReload={setIsReload}
											setIsUpdate={setIsUpdate}
											onOpen={onOpenModalCreatePatient}
											setInputUser={setInputUser}
										/>
									</Box>
								))
							)}
							<Pagination
								totalItems={filteredPatients.length}
								itemsPerPage={patientsPerPage}
								currentPage={currentPage}
								onPageChange={handlePageChange}
							/>
						</>
					)}
				</Stack>
			</Stack>
			<FormModalPatient
				isOpen={isOpenModalCreatePatient}
				onClose={onCloseModalCreatePatient}
				setInputUser={setInputUser}
				inputUser={inputUser}
				isUpdate={isUpdate}
				setIsUpdate={setIsUpdate}
				setIsReload={setIsReload}
				isReload={isReload}
				updatePatients={AllPatients}
			/>
		</>
	);
};
