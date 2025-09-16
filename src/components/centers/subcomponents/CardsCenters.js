import {
	Heading,
	Text,
	Button,
	HStack,
	Image,
	VStack,
	Link,
	useToast,
	useDisclosure,
	Stack,
	GridItem,
	Grid,
} from '@chakra-ui/react';
import { errorToast, okToast } from '../../../utils/toast';
import { deletedCenter } from '../../../services/CenterServices';
import { AlertDeleteCenter } from './AlertDeleteCenter';
import { useTranslation } from 'react-i18next';
import { getFullLocationFromCityId } from '../../../utils/locationResolver';
import { useEffect, useState } from 'react';
import { FormModalBuild } from '../modal/FormModalBuilds';

export const CardsCenters = ({
	center,
	isReload,
	setIsReload,
	onOpenFormModal,
	setIsUpdateData,
	setDataCenterUpdate,
}) => {
	const {
		isOpen: isOpenAlert,
		onOpen: onOpenAlert,
		onClose: onCloseAlert,
	} = useDisclosure();
	const toast = useToast();
	const {
		name,
		cifDni,
		email,
		logoUrl,
		phoneNumber,
		address,
		websiteUrl,
	} = center;

	const [resolvedLocation, setResolvedLocation] = useState({
		city: '',
		province: '',
		country: ''
	});

	const [cacheBuster, setCacheBuster] = useState(Date.now());

	useEffect(() => {
		if (center.cityId) {
			const location = getFullLocationFromCityId(center.cityId);
			if (location) setResolvedLocation(location);
		}
	}, [center.cityId]);

	useEffect(() => {
		setCacheBuster(Date.now());
	}, [isReload]);

    
	const onDelete = async () => {
		console.log('CENTER PARA BORRAR:', center);
		
		try {
			const deleted = await deletedCenter(center.centerId);

			if (deleted) {
				okToast(toast, t('Center deleted'));
				setIsReload(!isReload);
			}
		} catch (error) {
			errorToast(toast, t('Error center deleted'), error.message);
		}
	};

	const openFormUpdateModal = () => {
		setIsUpdateData(true);
		setDataCenterUpdate(center);
		onOpenFormModal();
	};

	const { t } = useTranslation();
	const {
	isOpen: isOpenBuild,
	onOpen: onOpenBuild,
	onClose: onCloseBuild,
} = useDisclosure();


	return (
		<>
			<Grid
				templateColumns={{
					base: 'repeat(1,2fr)',
					xl: 'repeat(5, 1fr)',
				}}
				columnGap={3}
				bg={'white'}
				p={3}
				gap={3}
				h={'100%'}
				borderRadius={5}
			>
				<GridItem colSpan={{ base: 0, xl: 0 }}>
					<VStack gap={0}>
						<Image
							w={'100px'}
							rounded={'full'}
							bgSize='cover'
							src={`https://aow-bucket.s3.eu-west-3.amazonaws.com/centers/${logoUrl}?v=${cacheBuster}`}
							onError={e => {
								e.target.src =
									// 'https://angels-on-watch.s3.eu-west-3.amazonaws.com/centers/default.png';
									'https://aow-bucket.s3.eu-west-3.amazonaws.com/centers/default.png'
							}}
							css={{
								border: '2px solid white',
							}}
						/>
						<Heading
							fontSize={'xl'}
							fontWeight={500}
							fontFamily={'body'}
							textAlign={'center'}
						>
							{name}
						</Heading>
						{websiteUrl !== '' && (
							<Link href={`https://${websiteUrl}`} isExternal>
								{websiteUrl}
							</Link>
						)}
					</VStack>
				</GridItem>

				<GridItem
					w={'100%'}
					colSpan={{ base: 1, xl: 1 }}
					alignContent={'center'}
				>
					<HStack justifyContent={'left'}>
						<Text fontWeight={'bold'}>{t('ID')}:</Text>
						<Text>{cifDni}</Text>
					</HStack>
					<HStack>
						<Text fontWeight={'bold'}>{t('Email')}:</Text>
						<Text>{email}</Text>
					</HStack>
					<HStack>
						<Text fontWeight={'bold'}>{t('Phone')}:</Text>
						<Text>{phoneNumber}</Text>
					</HStack>
				</GridItem>

				<GridItem
					w={'100%'}
					colSpan={{ base: 0, xl: 2 }}
					alignContent={'center'}
				>
					<HStack>
						<Text fontWeight={'bold'}>{t('Address')}:</Text>
						<Text>{address}</Text>
					</HStack>
					<HStack>
						<Text fontWeight={'bold'}>{t('Country')}:</Text>
						<Text>{resolvedLocation.country}</Text>
					</HStack>
					<HStack>
						<Text fontWeight={'bold'}>{t('Province')}:</Text>
						<Text>{resolvedLocation.province}</Text>
					</HStack>
					<HStack>
						<Text fontWeight={'bold'}>{t('City')}:</Text>
						<Text>{resolvedLocation.city}</Text>
					</HStack>
				</GridItem>

				<GridItem colSpan={{ base: 0, xl: 0 }} alignContent={'center'}>
					<Stack
						direction={{ base: 'row', xl: 'column' }}
						justify={'center'}
					>
						<Button
							bg={'teal300'}
							color={'white'}
							rounded={'md'}
							_hover={{
								transform: 'translateY(-2px)',
								boxShadow: 'lg',
							}}
							onClick={() => openFormUpdateModal()}
						>
							{t('Edit')}
						</Button>
						<Button
							bg={'red'}
							color={'white'}
							rounded={'md'}
							_hover={{
								transform: 'translateY(-2px)',
								boxShadow: 'lg',
							}}
							onClick={() => {
								onOpenAlert();
							}}
						>
							{t('Delete')}
						</Button>

						<Button
							bg={'gray.700'}
							color={'white'}
							rounded={'md'}
							_hover={{
								transform: 'translateY(-2px)',
								boxShadow: 'lg',
								bg: 'gray.800',
							}}
							onClick={() => {
								// Aquí iría la lógica para abrir el modal de "Build"
								onOpenBuild();
							}}
						>
							{t('Build')}
						</Button>

					</Stack>
				</GridItem>
			</Grid>

			<AlertDeleteCenter
				isOpen={isOpenAlert}
				onClose={onCloseAlert}
				onDelete={onDelete}
			/>
			<FormModalBuild
				isOpen={isOpenBuild}
				onClose={onCloseBuild}
				nombreCentro={center.name}
			/>
		</>


	);
};
