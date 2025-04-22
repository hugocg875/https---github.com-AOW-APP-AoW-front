import { Stack, useDisclosure, Input, Button, } from '@chakra-ui/react';
<<<<<<< HEAD
import { useEffect, useState } from 'react';
=======
import { HeaderAll } from '../general/HeaderAll';
import { useEffect, useState, useRef } from 'react';
>>>>>>> 1f777ab1ee93240c231856866921bb6281737f44
import { getAllWatches } from '../../services/WatchService';
import { FormModalWatch } from './modal/FormModalWatch';
import { initialWatch } from '../../data/initData';
import { CardDevice } from './subcomponents/CardDevice';
import { useTranslation } from 'react-i18next';
export const ViewAllDevices = () => {
	const {
		isOpen: isOpenModalCreateSmartWatch,
		onOpen: onOpenModalCreateSmartWatch,
		onClose: onCloseModalCreateSmartWatch,
	} = useDisclosure();
	const [smartwatches, setSmartwatches] = useState([]);
	const [filteredWatches, setFilteredWatches] = useState([]);
	const [isReload, setIsReload] = useState(false);
	const [isUpdate, setIsUpdate] = useState(false);
	const [inputWatch, setInputWatch] = useState(initialWatch);
	const [searchQuery, setSearchQuery] = useState(''); // Texto de búsqueda
	const [searchType, setSearchType] = useState('all'); // Tipo de filtro
<<<<<<< HEAD
	const { t } = useTranslation();
=======
	const searchInputRef = useRef(null);
>>>>>>> 1f777ab1ee93240c231856866921bb6281737f44


	useEffect(() => {
		const allSmartwatches = async () => {
			const smartwatches = await getAllWatches();
			setSmartwatches(smartwatches);
			setFilteredWatches(smartwatches);
		};

		allSmartwatches();
	}, [isReload]);

	useEffect(() => {
		const filterWatches = () => {
			let filtered = smartwatches;

			if (searchType !== 'all') {
				filtered = filtered.filter(smartwatch => {
					if (searchType === 'name') {
						return smartwatch.Patient?.name.toLowerCase().includes(searchQuery.toLowerCase());
					} else if (searchType === 'center') {
						return smartwatch.Center?.name?.toLowerCase().includes(searchQuery.toLowerCase());
					} else if (searchType === 'telefono') {
						return smartwatch.phoneNumber?.toString().toLowerCase().includes(searchQuery.toLowerCase());
					} else if (searchType === 'modelo') {
						return smartwatch.model?.toString().includes(searchQuery);
					} else if (searchType === 'imei') {
						return smartwatch.imei?.toString().includes(searchQuery);
					}
					return false;
				});
			}

			setFilteredWatches(filtered);
		};

		filterWatches();
	}, [searchQuery, searchType, smartwatches]);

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
						<Input
<<<<<<< HEAD
							placeholder={t('Search devices')}
=======
							ref={searchInputRef}
							placeholder="Buscar dispositivos..."
>>>>>>> 1f777ab1ee93240c231856866921bb6281737f44
							value={searchQuery}
							onChange={(e) => setSearchQuery(e.target.value)}
							w={{ base: '100%', md: '50%' }}
						/>
						<Stack direction="row" spacing={4} align="center" w="100%">
							<h1>Filtros:</h1>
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
								<option value="telefono">{t('Phone')}</option>
								<option value="modelo">{t('Model')}</option>
=======
								<option value="all">Elegir Filtro</option>
								<option value="name">Paciente</option>
								<option value="center">Centro</option>
								<option value="telefono">Télefono</option>
								<option value="modelo">Modelo</option>
>>>>>>> 1f777ab1ee93240c231856866921bb6281737f44
								<option value="imei">IMEI</option>
							</select>
							<Button
								size="lg"
								bg="#4FD1C5"
								color="white"
								_hover={{ bg: "#4A5568", color: "white" }}
								ml="auto"
								onClick={onOpenModalCreateSmartWatch}
							>
								{t('Add')}
							</Button>
						</Stack>
					</Stack>
					{/* Mostrar relojes */}
					{filteredWatches?.map((smartwatch, index) => (
						<CardDevice
							key={index}
							smartwatch={smartwatch}
							isReload={isReload}
							setIsReload={setIsReload}
							setIsUpdate={setIsUpdate}
							onOpen={onOpenModalCreateSmartWatch}
							setInputWatch={setInputWatch}
						/>
					))}
				</Stack>
			</Stack>
			{isOpenModalCreateSmartWatch && (
				<FormModalWatch
					isOpen={isOpenModalCreateSmartWatch}
					onClose={onCloseModalCreateSmartWatch}
					isReload={isReload}
					setIsReload={setIsReload}
					inputWatch={inputWatch}
					setInputWatch={setInputWatch}
					isUpdate={isUpdate}
					setIsUpdate={setIsUpdate}
				/>
			)}
		</>
	);
};
