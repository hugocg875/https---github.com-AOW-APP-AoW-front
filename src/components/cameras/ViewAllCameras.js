import { Stack, useDisclosure, Input, Button } from '@chakra-ui/react';
import { HeaderAll } from '../general/HeaderAll';
import { useEffect, useState, useRef } from 'react';
import { getAllCameras } from '../../services/CameraServices';
import { CardCamera } from './subcomponents/CardCamera';
import { FormModalCamera } from './modal/FormModalCamera';
import { initialCreateCamera } from '../../data/initData';
import { useTranslation } from 'react-i18next';

export const ViewAllCameras = () => {
	const {
		isOpen: isOpenModalCreateCamera,
		onOpen: onOpenModalCreateCamera,
		onClose: onCloseModalCreateCamera,
	} = useDisclosure();
	const [cameras, setCameras] = useState([]);
	const [filteredCameras, setFilteredCameras] = useState([]);
	const [isReload, setIsReload] = useState(false);
	const [isUpdate, setIsUpdate] = useState(false);
	const [inputCamera, setInputCamera] = useState(initialCreateCamera);
	const [searchQuery, setSearchQuery] = useState(''); // Texto de búsqueda
	const [searchType, setSearchType] = useState('all'); // Tipo de filtro
<<<<<<< HEAD
    const { t } = useTranslation();
=======
	const searchInputRef = useRef(null);
>>>>>>> 1f777ab1ee93240c231856866921bb6281737f44

	useEffect(() => {
		const AllCameras = async () => {
			const cameras = await getAllCameras();
			setCameras(cameras);
			setFilteredCameras(cameras);
		};

		AllCameras();
	}, [isReload]);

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

	return (
		<>
			<Stack m={{ base: 5, lg: 10 }}>
				<Stack>
					{/* <FilterNavbar /> */}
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
						<Input
<<<<<<< HEAD
							placeholder={t('Search camera')}
=======
							ref={searchInputRef}
							placeholder="Buscar cámaras..."
>>>>>>> 1f777ab1ee93240c231856866921bb6281737f44
							value={searchQuery}
							onChange={(e) => setSearchQuery(e.target.value)}
							w={{ base: '100%', md: '50%' }}
						/>
						<Stack direction="row" spacing={4} align="center" w="100%">
							<h1>{t('Filters')}:</h1>
							<select
								value={searchType}
								onChange={(e) => {
									setSearchType(e.target.value);
									searchInputRef.current?.focus();
								}}
							>
<<<<<<< HEAD
								<option value="all">{t('No filter')}</option>
								<option value="name">{t('Patient')}</option>
								<option value="center">{t('Center')}</option>
								<option value="serial">{t('Serial')}</option>
								<option value="modelo">{t('Model')}</option>
=======
								<option value="all">Elegir Filtro</option>
								<option value="name">Paciente</option>
								<option value="center">Centro</option>
								<option value="serial">Serial</option>
								<option value="modelo">Modelo</option>
>>>>>>> 1f777ab1ee93240c231856866921bb6281737f44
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
								{t('Add')}
							</Button>
						</Stack>
					</Stack>
					{filteredCameras?.map(camera => (
						<CardCamera
							key={camera.cameraId}
							camera={camera}
							onOpenModalCreateCamera={onOpenModalCreateCamera}
							setIsReload={setIsReload}
							isReload={isReload}
							setIsUpdate={setIsUpdate}
							setInputCamera={setInputCamera}
						/>
					))}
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
