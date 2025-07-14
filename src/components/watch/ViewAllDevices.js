import {
	Stack,
	useDisclosure,
	Input,
	Button,
	Box
} from '@chakra-ui/react';
import { useEffect, useState, useRef } from 'react';
import { getAllWatches } from '../../services/WatchService';
import { FormModalWatch } from './modal/FormModalWatch';
import { initialWatch } from '../../data/initData';
import { Pagination } from '../general/Pagination';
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
	const [searchQuery, setSearchQuery] = useState('');
	const [searchType, setSearchType] = useState('all');
	const searchInputRef = useRef(null);
	const [watchesPerPage] = useState(5);
	const { t } = useTranslation();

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
						return smartwatch.Patient?.name?.toLowerCase().includes(searchQuery.toLowerCase());
					} else if (searchType === 'surname') {
						return smartwatch.Patient?.lastname?.toLowerCase().includes(searchQuery.toLowerCase());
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

	const [currentWatches, setCurrentWatches] = useState([]);

	const handlePageChange = (startIndex, endIndex) => {
		const newWatches = filteredWatches.slice(startIndex, endIndex);
		if (JSON.stringify(currentWatches) !== JSON.stringify(newWatches)) {
			setCurrentWatches(newWatches);
		}
	};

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
						{/* Selector de filtro antes del input */}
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
									border: '1px solid #ccc'
								}}
							>
								<option value="all">{t('Choose filter')}</option>
								<option value="name">{t('Name')}</option>
								<option value="surname">{t('Surname')}</option>
								<option value="center">{t('Center')}</option>
								<option value="telefono">{t('Phone')}</option>
								<option value="modelo">{t('Model')}</option>
								<option value="imei">{t('IMEI')}</option>
							</select>
						</Box>

						{/* Campo de búsqueda */}
						<Input
							ref={searchInputRef}
							placeholder={t('Search devices')}
							value={searchQuery ?? ""}
							onChange={(e) => setSearchQuery(e.target.value)}
							w={{ base: '100%', md: '50%' }}
						/>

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

					{/* Mostrar relojes */}
					{currentWatches?.map((smartwatch, index) => (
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
					<Pagination
						totalItems={filteredWatches.length}
						itemsPerPage={watchesPerPage}
						onPageChange={handlePageChange}
					/>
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
