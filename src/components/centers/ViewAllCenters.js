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
import { useEffect, useState, useRef  } from 'react';
import {
	getAllCenter,
} from '../../services/CenterServices';
import { HeaderAll } from '../general/HeaderAll';
import { FormModalCenters } from './modal/FormModalCenters';
import { errorToast } from '../../utils/toast';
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
<<<<<<< HEAD
	const { t } = useTranslation();
=======
	const searchInputRef = useRef(null);
>>>>>>> 1f777ab1ee93240c231856866921bb6281737f44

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
	}, [isReload]);

	useEffect(() => {
		const filterCenters = () => {
			if (searchType === 'all') {
				setCenters(allCenters); // Muestra todos los centros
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
				setCenters(filteredCenters);
			}
		};

		filterCenters();
	}, [searchQuery, searchType, allCenters]);

	useEffect(() => {
		console.log('Datos en allCenters:', allCenters);
	}, [allCenters]);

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
<<<<<<< HEAD
							placeholder={t('Search centers')}
=======
							ref={searchInputRef}
							placeholder="Buscar centros..."
>>>>>>> 1f777ab1ee93240c231856866921bb6281737f44
							value={searchQuery}
							onChange={(e) => setSearchQuery(e.target.value)}
							w={{ base: "100%", md: "50%" }}

						/>
						<Stack direction="row" spacing={4} align="center" w="100%">
							<h1> {t('Filters')}: </h1>
							<select
								value={searchType}
								onChange={(e) => {
									setSearchType(e.target.value);
									searchInputRef.current?.focus();
								}}
								
							>

<<<<<<< HEAD
								<option value="all">{t('No filter')}</option>
								<option value="email">Email</option>
								<option value="cifdni">CIF/DNI</option>
								<option value="cityname">{t('City')}</option>
								<option value="centername">{t('Center')}</option>
								<option value="telefono">{t('Phone')}</option>
							</select>
							<Button
								size="lg"
								bg="#4FD1C5"
								color="white"
								_hover={{ bg: "#4A5568", color: "white" }}
								ml="auto"
								onClick={onOpen} // Abre el modal para agregar un centro
							>
								{t('Add')}
							</Button>
						</Stack>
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
									centers.map(center => (
										<Box w={'100%'} key={center.center_id}>
											<CardsCenters
												center={center}
												setIsReload={setIsReload}
												isReload={isReload}
												onOpenFormModal={onOpen}
												setIsUpdateData={
													setIsUpdateData
												}
												setDataCenterUpdate={
													setDataCenterUpdate
												}
											/>
										</Box>
									))
								)}
							</>
						)}
					</VStack>
=======
							<option value="all">Elegir Filtro</option>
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
>>>>>>> 1f777ab1ee93240c231856866921bb6281737f44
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
										No hay centros asignados
									</Text>
								</Center>
							) : (
								centers.map(center => (
									<Box w={'100%'} key={center.center_id}>
										<CardsCenters
											center={center}
											setIsReload={setIsReload}
											isReload={isReload}
											onOpenFormModal={onOpen}
											setIsUpdateData={
												setIsUpdateData
											}
											setDataCenterUpdate={
												setDataCenterUpdate
											}
										/>
									</Box>
								))
							)}
						</>
					)}
				</VStack>
			</Stack>
		</Stack >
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
