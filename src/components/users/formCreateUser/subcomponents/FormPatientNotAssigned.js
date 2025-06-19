import {
	Box,
	Button,
	Flex,
	FormControl,
	FormLabel,
	Select,
	Stack,
	useToast,
} from '@chakra-ui/react';
import { MultiSelect } from 'chakra-multiselect';
import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { getPacientsToCenter } from '../../../../services/PatientServices';
import { formatedLastName } from '../../../../utils/FormatedLastName';
import {
	assingCenterAndPatients,
	getAllCenterByUser,
} from '../../../../services/UserServices';
import { errorToast, okToast } from '../../../../utils/toast';
import { useTranslation } from 'react-i18next';

export const FormPatientNotAssigned = ({
	onClose,
	userIdSelect,
	setIsReloadPatientsByUser,
	isReloadPatientsByUser,
	setIsFinishGetAllPatients,
	setNeedReload,
}) => {
	const { user } = useSelector(state => state.auth);
	const { selectCenter } = useSelector(state => state.selectedCenter);
	const toast = useToast();
	const [inputLinkCenter, setLinkCenter] = useState({
		centerId: '',
		userId: userIdSelect,
		patients: [],
	});
	const [centers, setCenters] = useState([]);
	const [options, setOptions] = useState([]);
	const { t } = useTranslation();

	useEffect(() => {
		const AllCenters = async () => {
			setCenters(await getAllCenterByUser(userIdSelect));
		};

		if (selectCenter?.role === 'admin') {
			setLinkCenter({
				...inputLinkCenter,
				centerId: selectCenter.centerId,
			});
			AllPacientsToCenter(selectCenter.centerId);
		} else {
			AllCenters();
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	const AllPacientsToCenter = async centerId => {
		const allPacients = [];

		const pacientsData = await getPacientsToCenter(centerId, userIdSelect);

		pacientsData.forEach(patient => {
			allPacients.push({
				label: `${patient.name} ${formatedLastName(patient.lastname)} (${patient.dni})`,
				value: patient.patientId,
			});
		});

		setOptions(allPacients);
	};

	const onChangeCenters = e => {
		const { value } = e.target;

		if (e.target.value !== '') {
			setLinkCenter({ ...inputLinkCenter, centerId: value });
			AllPacientsToCenter(value);
		}
	};

	const onChangePatients = e => {
		setLinkCenter({ ...inputLinkCenter, patients: e });
	};

	const assingToUser = async () => {
		try {
			delete inputLinkCenter.centerId;
			const result = await assingCenterAndPatients(inputLinkCenter);

			if (result) {
				okToast(toast, t('Correct assignment'));
				setIsReloadPatientsByUser(!isReloadPatientsByUser);
				setIsFinishGetAllPatients(false);
				setNeedReload(false);
				onClose();
			}
		} catch (error) {
			return errorToast(toast, t('Error Assigned patients'), error);
		}
	};

	const onSubmitAssingCenterAndPacients = () => {
		const { centerId } = inputLinkCenter;

		if (!centerId) {
			return errorToast(toast, t('Select center'));
		}

		assingToUser();
	};

	return (
		<Flex align={'center'} justify={'center'}>
			<Stack spacing={8} mx={'auto'} maxW={'lg'}>
				<Stack spacing={8} mx={'auto'} maxW={'lg'} py={12} px={6}>
					<FormControl id='centerId' isRequired>
						<FormLabel>{t('Center')}:</FormLabel>
						<Select
							name='centerId'
							type='select'
							value={inputLinkCenter.centerId}
							cursor={'pointer'}
							onChange={onChangeCenters}
							isDisabled={
								selectCenter?.role === 'admin' && !user?.isAdmin
							}
							placeholder={
								selectCenter?.role === 'admin'
									? selectCenter?.name
									: t('Select center')
							}
						>
							{centers?.map(center => {
								return (
									<option
										key={center?.centerId}
										value={center?.centerId ?? ""}
									>
										{center?.name}
									</option>
								);
							})}
						</Select>
					</FormControl>

					<FormControl
						id='patients'
						isRequired
						isDisabled={inputLinkCenter === ''}
					>
						<FormLabel>{t('Patient')}s:</FormLabel>
						<MultiSelect
							placeholder={t('Select patient/s')}
							options={options}
							value={inputLinkCenter.patients ?? ""}
							onChange={onChangePatients}
							selectionVisibleIn={inputLinkCenter.patients}
						/>
					</FormControl>
				</Stack>
				<Box rounded={'lg'} bg={'white'} p={3}>
					<Flex w='100%' justifyContent={'space-between'} gap={4}>
						<Button
							size='lg'
							w={'100%'}
							bg={'red'}
							color={'white'}
							transition={'0.5s'}
							_hover={{
								bg: 'gray.600',
								color: 'white',
							}}
							onClick={() => {
								onClose();
							}}
						>
							{t('Cancel')}
						</Button>

						<Button
							loadingText='Submitting'
							size='lg'
							w={'100%'}
							bg={'teal300'}
							color={'white'}
							transition={'0.5s'}
							_hover={{
								bg: 'gray.600',
								color: 'white',
							}}
							onClick={onSubmitAssingCenterAndPacients}
						>
						   {t('Assign patients')}
						</Button>
					</Flex>
				</Box>
			</Stack>
		</Flex>
	);
};
