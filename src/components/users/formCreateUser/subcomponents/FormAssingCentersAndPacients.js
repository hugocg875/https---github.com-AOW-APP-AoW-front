import {
	Stack,
	Select,
	FormControl,
	FormLabel,
	RadioGroup,
	Radio,
} from '@chakra-ui/react';
import { MultiSelect } from 'chakra-multiselect';
import { useEffect, useState } from 'react';
import { getAllCenter } from '../../../../services/CenterServices';
import { getPacientsToCenter } from '../../../../services/PatientServices';
import { formatedLastName } from '../../../../utils/FormatedLastName';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';

export const FormAssingCentersAndPacients = ({
	inputLinkCenter,
	setLinkCenter,
	selectRadio,
	setSelectRadio,
	userRole,
	setCreateUser,
}) => {
	const { user } = useSelector(state => state.auth);
	const { selectCenter } = useSelector(state => state.selectedCenter);
	const [selectInputCenter, setSelectInputCenter] = useState('');
	const [centers, setCenters] = useState([]);
	const [options, setOptions] = useState([]);
	const { t } = useTranslation();


	// Obtener centros si no eres admin
	const handleChange = e => {
		const { name, value } = e.target;
	
		setCreateUser(prev => ({ ...prev, [name]: value }));
	
		// Si el campo modificado es 'role', actualizamos también el link center
		if (name === 'role') {
			setLinkCenter(prev => ({ ...prev, role: value }));
		}
	};

	useEffect(() => {
		const AllCenters = async () => {
			const res = await getAllCenter();
			console.log('[DEBUG] Centros cargados:', res);
			setCenters(res);
		};
	
		AllCenters(); // cargar siempre, independientemente del rol
	
		if (selectCenter?.role === 'admin') {
			setLinkCenter(prev => ({
				...prev,
				centerId: selectCenter.centerId,
			}));
		}
	}, []);

	useEffect(() => {
		if (['familiar', 'cuidadora', 'fisio'].includes(userRole)) {
			setLinkCenter(prev => ({ ...prev, role: 'user' }));
		} else if (userRole === 'corporacion') {
			setLinkCenter(prev => ({ ...prev, role: 'admin' }));
		}
	}, [userRole, setLinkCenter]);
	
	const onChangeCenters = e => {
		const AllPacientsToCenter = async centerId => {
			const allPacients = [];

			const pacientsData = await getPacientsToCenter(
				centerId,
				inputLinkCenter?.userId,
			);

			pacientsData.forEach(patient => {
				allPacients.push({
					label: `${patient.name} ${formatedLastName(patient.lastname)} (${patient.dni})`,
					value: patient.patientId,
				});
			});

			setOptions(allPacients);
		};

		const { name, value } = e.target;

		if (value !== '') {
			setLinkCenter({ ...inputLinkCenter, [name]: value });
			AllPacientsToCenter(value);
		}
		setSelectInputCenter(value);
	};

	const onChangePatients = e => {
		setLinkCenter({ ...inputLinkCenter, patients: e });
	};

	const onChangeSelect = e => {
		e === 'all'
			? setLinkCenter({ ...inputLinkCenter, viewAll: true, patients: [] })
			: setLinkCenter({ ...inputLinkCenter, viewAll: false });
		setSelectRadio(e);
	};


	return (
		<Stack spacing={8} mx={'auto'} maxW={'lg'} py={12} px={6}>
			<FormControl id='centerId' isRequired>
				<FormLabel>{t('Center')}:</FormLabel>
				<Select
					name='centerId'
					type='select'
					value={inputLinkCenter.centerId}
					cursor={'pointer'}
					onChange={onChangeCenters}
					isDisabled={selectCenter?.role === 'admin' && !user?.isAdmin}
					placeholder={t('Select center')}
				>
					<option value="">{t('None')}</option> {/* <-- Opción manual */}
					{centers?.map(center => (
						<option key={center.centerId} value={center.centerId}>
							{center.name}
						</option>
					))}
				</Select>
			</FormControl>


			{['cuidadora', 'familiar', 'fisio'].includes(userRole) && inputLinkCenter.centerId && (
				<>
					<RadioGroup onChange={onChangeSelect} value={selectRadio}>
						<FormLabel>{t('Assign patients to user')}:</FormLabel>
						<Stack direction='row'>
							<Radio value='all'>{t('Assign all')}</Radio>
							<Radio value='selection'>{t('Select patient')}s</Radio>
						</Stack>
					</RadioGroup>

					{selectRadio === 'selection' && (
						<MultiSelect
							placeholder={t('Select patient/s')}
							options={options}
							value={inputLinkCenter.patients}
							onChange={onChangePatients}
							selectionVisibleIn={inputLinkCenter.patients}
						/>
					)}
				</>
			)}
		</Stack>
	);
};
