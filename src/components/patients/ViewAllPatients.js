import {
	Box,
	Center,
	Spinner,
	Stack,
	Text,
	useDisclosure,
	Input,
	Button,
	HStack
} from '@chakra-ui/react';
import { useEffect, useState, useRef, useCallback } from 'react';
import { getAllPacients } from '../../services/PatientServices';
import { CardPatient } from './subcomponents/CardPatient';
import { FormModalPatient } from './modal/FormModalPatient';
import { useSelector } from 'react-redux';
import { initiateDataPacient } from '../../data/initData';
import { Pagination } from '../general/Pagination';
import { useTranslation } from 'react-i18next';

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
	const [patientsPerPage] = useState(5);
	const { t } = useTranslation();
	const [showActive, setShowActive] = useState(true);
	const [recentSearches, setRecentSearches] = useState([]);
	const [showSuggestions, setShowSuggestions] = useState(false);


	const {
		isOpen: isOpenModalCreatePatient,
		onOpen: onOpenModalCreatePatient,
		onClose: onCloseModalCreatePatient,
	} = useDisclosure();

	const AllPatients = async () => {
		const data = await getAllPacients();

		if (!data || data.length === 0) {
			setPatients([]);
			setFilteredPatients([]);
			setIsFinishGetAllPatients(true);
			return;
		}

		// console.log('Pacientes recibidos:', data);

		let filtered = data;

		console.log('filtered:', data);

		if (user && selectCenter && !user.isAdmin && !user.role === 'corporacion' && selectCenter.centerId) {
			filtered = data.filter(p => p.centerId === selectCenter.centerId);
		}

		// console.log('Pacientes filtrados:', filtered);

		setPatients(filtered);
		setFilteredPatients(filtered);
		setIsFinishGetAllPatients(true);
	};

	useEffect(() => {
		if (!searchQuery.trim() || searchType === 'all') return;
	
		const timer = setTimeout(() => {
			const query = searchQuery.trim().toLowerCase();
	
			// Selección dinámica del campo correspondiente
			const matchFound = patients.some((p) => {
				const field = {
					name: p.name,
					apellido: p.lastname,
					dni: p.dni?.toString(),
					inss: p.inss?.toString(),
					privado: p.privateInsurance?.toString(),
				}[searchType];
	
				return field?.toLowerCase().includes(query);
			});
	
			if (!matchFound) return;
	
			setRecentSearches((prev) => {
				const updated = [query, ...prev.filter((item) => item !== query)];
				return updated.slice(0, 4);
			});
		}, 1000); // tiempo en ms
	
		return () => clearTimeout(timer);
	}, [searchQuery, searchType, patients]);
	



	const searchInputRef = useRef(null);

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

		// Filtrar por estado (activo / histórico)
		filtered = filtered.filter(p => showActive ? !p.deletedAt : true);

			// Filtrar por tipo de búsqueda
			if (searchType !== 'all') {
				filtered = filtered.filter(patient => {
					if (searchType === 'name') return patient.name?.toLowerCase().includes(searchQuery.toLowerCase());
					if (searchType === 'apellido') return patient.lastname?.toLowerCase().includes(searchQuery.toLowerCase());
					if (searchType === 'dni') return patient.dni?.toString().includes(searchQuery);
					if (searchType === 'inss') return patient.inss?.toString().includes(searchQuery);
					if (searchType === 'privado') return patient.privateInsurance?.toString().includes(searchQuery);
					return false;
				});
			}

			setFilteredPatients(filtered);
		};

		filterPatients();
	}, [searchQuery, searchType, patients, showActive]);


	const [currentPatients, setCurrentPatients] = useState([]);

	const handlePageChange = (startIndex, endIndex) => {
		const newPatients = filteredPatients.slice(startIndex, endIndex);
		if (JSON.stringify(currentPatients) !== JSON.stringify(newPatients)) {
			setCurrentPatients(newPatients);
		}
		console.log(currentPatients, 'currentPatients')
	};

	const debounce = (func, delay) => {
		let timer;
		return (...args) => {
			clearTimeout(timer);
			timer = setTimeout(() => func(...args), delay);
		};
	};

	const handleSearch = useCallback(
		debounce((query) => {
			setSearchQuery(query);
		}, 10),
		[]
	);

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
							boxShadow="0px 2px 5px 5px lightgrey"
							>
							{/* CONTENEDOR RELATIVO */}
							<Box position="relative" w={{ base: '100%', md: '50%' }}>
							<Input
								ref={searchInputRef}
								placeholder={t('Search patients')}
								value={searchQuery}
								onChange={(e) => handleSearch(e.target.value)}
								onFocus={() => setShowSuggestions(true)}
								onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
								w="100%"
							/>

								{/* SUGERENCIAS */}
								{showSuggestions && recentSearches.length > 0 && (
								<Box
									position="absolute"
									top="100%"
									mt="2px"
									left={0}
									right={0}
									bg="white"
									border="1px solid #ccc"
									borderRadius="md"
									boxShadow="md"
									zIndex={20}
									maxH="160px"        // altura máxima (4 elementos * 40px)
									overflowY="auto"
								>
							
									{recentSearches.slice(0, 4).map((item, index) => (
									<Box
										key={index}
										px={4}
										py={2}
										cursor="pointer"
										borderBottom={index !== Math.min(recentSearches.length, 4) - 1 ? '1px solid #eee' : 'none'}
										_hover={{ bg: 'gray.100' }}
										onClick={() => {
											setSearchQuery(item);
											setShowSuggestions(false);
										}}										  
									>
										{item}
									</Box>
									))}
								</Box>
								)}

							</Box>

							{/* SELECT y botones */}
							<Stack direction="row" spacing={4} align="center" w="100%">
								<select
								value={searchType}
								onChange={(e) => {
									setSearchType(e.target.value);
									setShowSuggestions(false);
									setRecentSearches([]); // opcional
									searchInputRef.current?.focus();
								}}								
								>
								<option value="all">{t('Choose filter')}</option>
								<option value="name">{t('Name')}</option>
								<option value="apellido">{t('Surnames')}</option>
								<option value="dni">DNI</option>
								<option value="inss">INSS</option>
								<option value="privado">{t('Private')}</option>
								</select>
								{/* Botones aquí... */}

							<HStack spacing={2}
                                ml="auto"
                                flexWrap="wrap"
                                justifyContent="flex-end"
                                w="100%"
							>
                                <Button
                                    bg={showActive ? 'gray' : 'green'}
									color="white"
									_hover={{ bg: "#4A5568", color: "white" }}
									size={{ base: 'xs', md: 'lg' }}
                                    fontSize={{ base: 'xs', md: 'md' }}
                                    px={{ base: 3, md: 6 }}
                                    onClick={() => setShowActive(true)}
                                >
                                    {t('Actives')}
                                </Button>
                                <Button
                                    bg={!showActive ? 'gray' : 'red'}
									color="white"
									_hover={{ bg: "#4A5568", color: "white" }}
									size={{ base: 'xs', md: 'lg' }}
                                    fontSize={{ base: 'xs', md: 'md' }}
                                    px={{ base: 3, md: 6 }}
                                    onClick={() => setShowActive(false)}
                                >
                                    {t('Historical')}
                                </Button>

								{!['cuidadora', 'auxiliar', 'enfermera', 'medico'].includes(user?.role)  && (
								<Button
		 							size={{ base: 'xs', md: 'lg' }}
                                    fontSize={{ base: 'xs', md: 'md' }}
                                    px={{ base: 3, md: 6 }}
									bg="#4FD1C5"
									color="white"
									_hover={{ bg: "#4A5568", color: "white" }}
									onClick={onOpenModalCreatePatient}
								>
									{t('Add')}
								</Button>
							)}
                            </HStack>
							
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
							{filteredPatients.length === 0 && isFinishGetAllPatients ? (
								<Center minW={'100%'} py={4}>
									<Text fontSize='2xl'>
										{t('No patient assigned')}
									</Text>
								</Center>
							) : (
								<>
									{currentPatients.map(patient => (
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
									))}
									<Pagination
										totalItems={filteredPatients.length}
										itemsPerPage={patientsPerPage}
										onPageChange={handlePageChange}
									/>
								</>
							)}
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
