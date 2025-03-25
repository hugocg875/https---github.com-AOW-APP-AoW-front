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
import { 
	getAllCenter,
	// getCenterById,
	getCenterByEmail,
	// getFullCenter,
	getCenterByCifDni,
	getCenterByCityName,
	getCenterByCenterName,
 } from '../../services/CenterServices';
// import { FilterNavbar } from './subcomponents/FilterNavbar';
import { HeaderAll } from '../general/HeaderAll';
import { FormModalCenters } from './modal/FormModalCenters';
import { errorToast } from '../../utils/toast';

export const ViewAllCenters = () => {
	const { isOpen, onOpen, onClose } = useDisclosure();
	const [isUpdateData, setIsUpdateData] = useState(false);
	const [isReload, setIsReload] = useState(false);
	const [centers, setCenters] = useState([]);
	const [dataCenterUpdate, setDataCenterUpdate] = useState({});
	const [isFinishGetCenters, setIsFinishGetCenters] = useState(false);
	const [searchQuery, setSearchQuery] = useState('');
    const [searchType, setSearchType] = useState('all');

	useEffect(() => {
		const getCenters = async () => {	
		try {
			let allCenters = [];
			if (searchType === 'all') {
				allCenters = await getAllCenter();
			// No tiene sentido buscar un centro por la ID interna en la BBDD
			/* } else if (searchType === 'id') {
				const center = await getCenterById(searchQuery);
				allCenters = center ? [center] : []; */
			} else if (searchType === 'email') {
				const center = await getCenterByEmail(searchQuery);
				allCenters = center ? [center] : [];
			// No tiene sentido buscar un centro por la ID interna en la BBDD
			/* } else if (searchType === 'full') {
				const center = await getFullCenter(searchQuery);
				allCenters = center ? [center] : []; */
			} else if (searchType === 'cifdni') {
				const center = await getCenterByCifDni(searchQuery);
				allCenters = center ? [center] : [];
			} else if (searchType === 'cityname') {
				const center = await getCenterByCityName(searchQuery);
				allCenters = center ? [center] : [];
			}  else if (searchType === 'centername') {
				const center = await getCenterByCenterName(searchQuery);
				allCenters = center ? [center] : [];
			} 

			setCenters(allCenters);
			setIsFinishGetCenters(true);
		} catch (error) {
			errorToast(error, 'Error al obtener los centros');
		}

	};

	getCenters();
}, [isReload, searchQuery, searchType]);

const handleSearch = () => {
	setIsReload(!isReload);
}
	return (
		<>
			<Stack m={{ base: 5, lg: 10 }}>
				<HeaderAll title='Centros' onOpen={onOpen} />
				<Stack>
					{/* Search Bar */}
					<Stack direction="row" spacing={4} align="center">
                        <Input
                            placeholder="Buscar centros..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                        <Button onClick={handleSearch}>Buscar</Button>
                        <select
                            value={searchType}
                            onChange={(e) => setSearchType(e.target.value)}
                        >
                            <option value="all">Todos</option>
                            <option value="email">Email</option>
                            <option value="cifdni">CIF/DNI</option>
							<option value="cityname">Nombre de ciudad</option>
                            <option value="centername">Nombre de centro</option>
                        </select>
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
