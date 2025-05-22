import {
	Button,
	HStack,
	Select,
	Spacer,
	Stack,
	Text,
	VStack,
	useToast,
	useDisclosure,
} from '@chakra-ui/react';
import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { assingEmergencyButton, deleteEmergencyButton } from '../../../services/EmergencyButtonsServices';
import { errorToast, okToast } from '../../../utils/toast';
import { getAllCenter } from '../../../services/CenterServices';
import { getAllPacientsToCenter } from '../../../services/PatientServices';
import { AlertDeleteEmergencyButton } from './AlertDeleteEmergencyButton';
import { useTranslation } from 'react-i18next';

export const CardEmergencyButton = ({
	emergencybutton,
	isReload,
	setIsReload,
	setIsUpdate,
	onOpen,
	setInputEmergencyButtons,
}) => {
    const {
        isOpen: isOpenAlert,
        onOpen: onOpenAlert,
        onClose: onCloseAlert,
    } = useDisclosure();
    const { user } = useSelector(state => state.auth);
    const [isAssing, setIsAssing] = useState(false);
    const [centers, setCenters] = useState([]);
    const [patients, setPatients] = useState([]);
	const { t } = useTranslation();
    const [inputSelectAssingEmergencyButton, setInputSelectAssingEmergencyButton] = useState({
        emergencyButtonId: emergencybutton?.emergencyButtonId,
        centerId: emergencybutton?.Center?.centerId,
        patientId: emergencybutton?.Patient?.patientId,
    });
    const [needReload, setNeedReload] = useState(true);
    const toast = useToast();

    const handlerChangeAssing = e => {
		const { name, value } = e.target;
		const realValue = value === '' ? undefined : value;

		let data;

		if (name === 'centerId') {
			activateAssing();
			setNeedReload(true);
			data = {
				...inputSelectAssingEmergencyButton,
				patientId: undefined,
				centerId: realValue,
			};
		} else {
			data = {
				...inputSelectAssingEmergencyButton,
				[name]: realValue,
			};
		}

		setInputSelectAssingEmergencyButton(data);
	};

    const activateAssing = () => {
        setIsAssing(true);
        getAllCenter().then(centers => setCenters(centers));
    
        // TODO: ¿Hace falta?
        if (setInputSelectAssingEmergencyButton?.centerId) allPatients();
    };

    const allPatients = async () => {
        if (inputSelectAssingEmergencyButton?.centerId === '') return;
    
        const patients = await getAllPacientsToCenter(
            inputSelectAssingEmergencyButton?.centerId,
            true,
        );
    
        // Añadir el paciente que tiene asignado
        if (emergencybutton.Patient) {
            patients.push({
                patientId: emergencybutton.Patient.patientId,
                name: emergencybutton.Patient.name,
                lastname: emergencybutton.Patient.lastname,
                dni: emergencybutton.Patient.dni,
                });
            }
    
        setPatients(patients);
    };

    useEffect(() => {
		if (centers && isAssing && needReload) {
			setNeedReload(false);
			allPatients();
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [centers, isAssing, needReload]);

    const updateEmergencyButton = () => {
		setIsUpdate(true);
		setInputEmergencyButtons({
			emergencyButtonId: emergencybutton?.emergencyButtonId,
			company: emergencybutton?.company,
			model: emergencybutton?.model,
			imei: emergencybutton?.imei,
			phoneNumber: emergencybutton?.phoneNumber,
			phoneAlert1: emergencybutton?.phoneAlert1,
			phoneAlert2: emergencybutton?.phoneAlert2,
			phoneAlertCentral: emergencybutton?.phoneAlertCentral,
			patientId: emergencybutton?.patientId,
			patientName: emergencybutton?.patientName,
			patientLastname: emergencybutton?.patientLastname,
			patientDni: emergencybutton?.patientDni,
			centerId: emergencybutton?.centerId,
			centerName: emergencybutton?.centerName,
		});
		onOpen();
	};

    const onDelete = async () => {
        try {
            const deleted = await deleteEmergencyButton(emergencybutton?.emergencyButtonId);
    
            if (deleted) {
                okToast(toast, t('Delete device'));
                setIsReload(!isReload);
            }
            } catch (error) {
                errorToast(toast, t('Error delete device'));
        }
    };

    const onSubmit = async () => {
        try {
            let dataToSend = inputSelectAssingEmergencyButton;
    
            if (patients.length === 0) {
                dataToSend = {
                    ...dataToSend,
                    patientId: undefined,
                };
                setInputSelectAssingEmergencyButton(dataToSend);
            }
            const rest = await assingEmergencyButton(dataToSend);
    
            if (rest) {
                okToast(toast, t('Assigned device'));
                setIsAssing(false);
                setIsReload(!isReload);
            }
        } catch (error) {
            errorToast(toast, t('Error Assigned device'), error.message);
        }
    };

    return(
        <VStack w={'100%'} gap={5} p={5} bg={'white'} borderRadius={5}>
            <Stack direction={{ base: 'column', xl: 'row' }} w='100%'>
                <HStack bgColor={'gray.100'} p={2} px={4} rounded={'lg'}>
                {!isAssing ? (
						<>
							<Text fontWeight={'bold'}>{t('Assigned to')}</Text>
							<Text>
								{emergencybutton?.Center?.name
									? emergencybutton?.Center.name
									: t('Not assigned')}
							</Text>
						</>
					) : (
						<>
							<Text fontWeight={'bold'}>{t('Assign')}:</Text>
							<Select
								placeholder={t('Not center')}
								value={inputSelectAssingEmergencyButton?.centerId}
								name='centerId'
								onChange={handlerChangeAssing}
								isDisabled={!user?.isAdmin}
							>
								{centers?.map(center => (
									<option
										key={`${Math.random()}_${center?.centerId}`}
										value={center?.centerId}
									>
										{center?.name}
									</option>
								))}
							</Select>
						</>
					)}
                
                </HStack>
                <HStack bgColor={'gray.100'} p={2} rounded={'lg'}>
					{!isAssing ? (
						<>
							<Text fontWeight={'bold'}>{t('Assigned patient')}</Text>
							<Text>
								{emergencybutton?.Patient
									? `${emergencybutton?.Patient?.name} ${emergencybutton?.Patient?.lastname} (${emergencybutton?.Patient?.dni})`
									: t('Not assigned')}
							</Text>
						</>
					) : (
						<>
							<Text fontWeight={'bold'}>{t('Assign')}:</Text>
							<Select
								isDisabled={
									inputSelectAssingEmergencyButton.centerId === ''
								}
								value={inputSelectAssingEmergencyButton?.patientId}
								placeholder={'Sin paciente'}
								name='patientId'
								onChange={handlerChangeAssing}
							>
								{patients?.map(patient => (
									<option
										key={`${Math.random()}_${patient?.patientId}`}
										value={patient?.patientId}
									>
										{`${patient?.name} ${patient?.lastname} (${patient?.dni})`}
									</option>
								))}
							</Select>
						</>
					)}
				</HStack>
                <Spacer />
            </Stack>
            <Stack 
                w={'100%'}
				direction={{ base: 'column', xl: 'row' }}
				justify={'space-between'}
            >
                <VStack gap={0} alignItems={'left'}>
					<HStack>
						<Text fontWeight={'bold'}>{t('Phone')}:</Text>
						<Text>{emergencybutton?.phoneNumber}</Text>
					</HStack>
					<Spacer />
					<HStack>
						<Text fontWeight={'bold'}>{t('Model')}:</Text>
						<Text>
							{emergencybutton?.company} / {emergencybutton?.model}
						</Text>
					</HStack>
					<Spacer />
					<HStack>
						<Text fontWeight={'bold'}>IMEI:</Text>
						<Text>{emergencybutton?.full_imei || emergencybutton?.imei || "No disponible"}</Text>
					</HStack>
				</VStack>

                <HStack gap={2} justifyContent={'center'} alignItems={'center'}>
                {!isAssing && (
					<Button
						w={'full'}
						bg={'grayAow'}
						color={'white'}
						rounded={'md'}
						_hover={{
							transform: 'translateY(-2px)',
							boxShadow: 'lg',
						}}
						onClick={() => {
							activateAssing();
						}}
					>
						{t('Assign')}
					</Button>
				)}
                {isAssing ? (
						<>
							<Button
								w={'full'}
								bg={'teal300'}
								color={'white'}
								rounded={'md'}
								_hover={{
									transform: 'translateY(-2px)',
									boxShadow: 'lg',
								}}
								onClick={() => {
									onSubmit();
								}}
							>
								{t('Save')}
							</Button>
							<Button
								w={'full'}
								bg={'red'}
								color={'white'}
								rounded={'md'}
								_hover={{
									transform: 'translateY(-2px)',
									boxShadow: 'lg',
								}}
								onClick={() => {
									setIsAssing(false);
									setInputSelectAssingEmergencyButton({
										emergencyButtonId: emergencybutton?.emergencyButtonId,
										centerId: emergencybutton?.Center?.centerId,
										patientId:
											emergencybutton?.Patient?.patientId,
									});
								}}
							>
								{t('Cancel')}
							</Button>
						</>
					) : (
						user.isAdmin && (
							<>
								<Button
									w={'full'}
									bg={'teal300'}
									color={'white'}
									rounded={'md'}
									_hover={{
										transform: 'translateY(-2px)',
										boxShadow: 'lg',
									}}
									onClick={() => updateEmergencyButton()}
								>
									{t('Edit')}
								</Button>
								<Button
									w={'full'}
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
							</>
						)
					)} 
                    <AlertDeleteEmergencyButton
                        isOpen={isOpenAlert}
                        onClose={onCloseAlert}
                        onDelete={onDelete}
                    />
                
               </HStack>
                
            </Stack>
        </VStack>
    );


};