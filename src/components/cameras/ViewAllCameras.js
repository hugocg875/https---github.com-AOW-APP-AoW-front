import { Stack, useDisclosure, Input, Button, Box } from '@chakra-ui/react';
import { useEffect, useState, useRef } from 'react';
import { getAllCameras } from '../../services/CameraServices';
import { CardCamera } from './subcomponents/CardCamera';
import { FormModalCamera } from './modal/FormModalCamera';
import { initialCreateCamera } from '../../data/initData';
import { Pagination } from '../general/Pagination';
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
	const searchInputRef = useRef(null);
	const [camerasPerPage] = useState(5);
	const { t } = useTranslation();
	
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
					} else if (searchType === 'surname') {
						return camera.Patient?.lastname?.toLowerCase().includes(searchQuery.toLowerCase());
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

	const [currentCameras, setCurrentCameras] = useState([]);

	const handlePageChange = (startIndex, endIndex) => {
		const newCameras = filteredCameras.slice(startIndex, endIndex);
		if (JSON.stringify(currentCameras) !== JSON.stringify(newCameras)) {
			setCurrentCameras(newCameras);
		}
	};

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
						{/* Filtro de tipo de búsqueda */}
						<Box w={{ base: '100%', md: '25%' }}>
							<select
								value={searchType ?? ""}
								onChange={(e) => {
									setSearchType(e.target.value);
									searchInputRef.current?.focus();
								}}
								style={{
									width: '100%',
									padding: '8px',
									borderRadius: '6px',
									border: '1px solid #ccc',
								}}
							>
								<option value="all">{t('Choose filter')}</option>
								<option value="name">{t('Name')}</option>
								<option value="surname">{t('Surname')}</option>
								<option value="center">{t('Center')}</option>
								<option value="serial">{t('Serial')}</option>
								<option value="modelo">{t('Model')}</option>
								<option value="ip">{t('IP')}</option>
							</select>
						</Box>

						{/* Input de búsqueda */}
						<Box w={{ base: '100%', md: '50%' }}>
							<Input
								ref={searchInputRef}
								placeholder={t('Search camera')}
								value={searchQuery ?? ""}
								onChange={(e) => setSearchQuery(e.target.value)}
								w="100%"
							/>
						</Box>

						{/* Botón de añadir */}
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
					{currentCameras?.map(camera => (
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
					<Pagination
						totalItems={filteredCameras.length}
						itemsPerPage={camerasPerPage}
						onPageChange={handlePageChange}
					/>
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
