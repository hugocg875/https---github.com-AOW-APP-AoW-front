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
import { useEffect, useState, useRef } from 'react';
import {
	getAllCenter,
} from '../../services/CenterServices';
import { FormModalCenters } from './modal/FormModalCenters';
import { errorToast } from '../../utils/toast';
import { Pagination } from '../general/Pagination';
import { useTranslation } from 'react-i18next';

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
	const searchInputRef = useRef(null);
	const { t } = useTranslation();
	const [centersPerPage] = useState(5);
	const [filteredCenters, setFilteredCenters] = useState([]);

	useEffect(() => {
		const getCenters = async () => {
			try {
				const allCentersData = await getAllCenter(); // Carga todos los centros
				setAllCenters(allCentersData); // Almacena todos los centros en un estado separado
				setCenters(allCentersData); // Inicialmente muestra todos los centros
				setIsFinishGetCenters(true);
			} catch (error) {
				errorToast(error, t('Error getting centers'));
			}
		};

		getCenters();
	}, [isReload, t]);

	useEffect(() => {
		const filterCenters = () => {
			if (searchType === 'all') {
				setFilteredCenters(allCenters); // Muestra todos los centros
			} else {
				const filteredCenters = allCenters.filter((center) => {
					console.log('Evaluando centro:', center);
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
				console.log('Centros filtrados:', filteredCenters);
				setFilteredCenters(filteredCenters);
			}
		};

		filterCenters();
	}, [searchQuery, searchType, allCenters]);

	const [currentCenters, setCurrentCenters] = useState([]);

	const handlePageChange = (startIndex, endIndex) => {
		const newCenters = filteredCenters.slice(startIndex, endIndex);
		if (JSON.stringify(currentCenters) !== JSON.stringify(newCenters)) {
			setCurrentCenters(newCenters);
		}
	};

	/*
	useEffect(() => {
		console.log('Datos en allCenters:', allCenters);
	}, [allCenters]);
	*/

	return (
		<>
			<Stack m={{ base: 5, lg: 10 }}>
				<Stack>
					{/* Search Bar reorganizada con el SELECT a la izquierda */}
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
						{/* Selector de filtros */}
						<Box w={{ base: "100%", md: "25%" }}>
							<select
								value={searchType ?? ""}
								onChange={(e) => {
									setSearchType(e.target.value);
									searchInputRef.current?.focus();
								}}
								style={{
									width: "100%",
									padding: "8px",
									borderRadius: "6px",
									border: "1px solid #ccc"
								}}
							>
								<option value="all">{t('Choose filter')}</option>
								<option value="email">{t('Email')}</option>
								<option value="cifdni">{t('ID')}</option>
								<option value="cityname">{t('City')}</option>
								<option value="centername">{t('Center')}</option>
								<option value="telefono">{t('Phone')}</option>
							</select>
						</Box>

						{/* Campo de búsqueda */}
						<Box w={{ base: "100%", md: "50%" }}>
							<Input
								ref={searchInputRef}
								placeholder={t('Search centers')}
								value={searchQuery ?? ""}
								onChange={(e) => setSearchQuery(e.target.value)}
								w="100%"
							/>
						</Box>

						{/* Botón agregar */}
						<Box ml="auto" w={{ base: "100%", md: "auto" }}>
							<Button
								size="lg"
								bg="#4FD1C5"
								color="white"
								_hover={{ bg: "#4A5568", color: "white" }}
								onClick={onOpen} // Abre el modal para agregar un centro
								w={{ base: "100%", md: "auto" }}
							>
								{t('Add')}
							</Button>
						</Box>
					</Stack>

					<VStack>
						{!isFinishGetCenters ? (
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
								{centers.length === 0 ? (
									<Center minW={'100%'}>
										<Text fontSize='2xl'>
											{t('No assigned centers')}
										</Text>
									</Center>
								) : (
									<>
										{currentCenters.map(center => (
											<Box w={'100%'} key={center.centerId}>
												<CardsCenters
													center={center}
													isReload={isReload}
													setIsReload={setIsReload}
													onOpenFormModal={onOpen}
													setIsUpdateData={setIsUpdateData}
													setDataCenterUpdate={setDataCenterUpdate}
												/>
											</Box>
										))}
										<Pagination
											totalItems={allCenters.length}
											itemsPerPage={centersPerPage}
											onPageChange={handlePageChange}
										/>
									</>
								)}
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
