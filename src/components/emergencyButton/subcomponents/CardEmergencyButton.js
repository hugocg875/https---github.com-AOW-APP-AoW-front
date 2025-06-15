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
    Modal,
    ModalOverlay,
    ModalContent,
    ModalHeader,
    ModalBody,
    ModalFooter,
    ModalCloseButton,
} from '@chakra-ui/react';
import { useEffect, useState } from 'react';
import axios from 'axios';
import { useSelector } from 'react-redux';
import { assingEmergencyButton, deleteEmergencyButton } from '../../../services/EmergencyButtonsServices';
import { errorToast, okToast } from '../../../utils/toast';
import { getAllCenter } from '../../../services/CenterServices';
import { getAllPacientsToCenter } from '../../../services/PatientServices';
import { AlertDeleteEmergencyButton } from './AlertDeleteEmergencyButton';
import { useTranslation } from 'react-i18next';

// Función para recortar el IMEI eliminando los primeros 4 y el último dígito
const getShortImei = (imei = '') => imei.slice(4, -1);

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

    const {
        isOpen: isOpenReconfigModal,
        onOpen: onOpenReconfigModal,
        onClose: onCloseReconfigModal,
    } = useDisclosure();

    const [selectedEnv, setSelectedEnv] = useState('old');
    const [selectedIp, setSelectedIp] = useState('dev');

    const ipValues = {
        dev: '15.236.57.158', // IP desarrollo
        prod: '52.47.56.20',  // IP producción
		'api.angelsonwatch.com': 'api.angelsonwatch.com', // dominio api
    };

    const getApiUrl = () => {
        if (selectedEnv === 'old') return 'https://api.angelsonwatch.com/watch/socket/reconfig/';
        if (selectedEnv === 'dev') return 'https://api-dev-developers.angelsonwatch.com/watch/socket/reconfig/';
        if (selectedEnv === 'prod') return 'https://api-developers.angelsonwatch.com/watch/socket/reconfig/';
        return '';
    };

    const handleReconfigure = async () => {
        try {
            const apiUrl = getApiUrl();
            const response = await fetch(
                `${apiUrl}${emergencybutton?.imei}`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        imei: emergencybutton?.imei,
                        full_imei: emergencybutton?.full_imei,
                        ip: ipValues[selectedIp],
                        port: '9001',
                    }),
                }
            );

            if (response.ok) {
                okToast(toast, t('Reconfiguration successful'));
                onCloseReconfigModal();
            } else {
                errorToast(toast, t('Reconfiguration failed'));
            }
        } catch (error) {
            errorToast(toast, t('Reconfiguration failed'), error.message);
        }
    };

	// Función que envía la orden para que el botón emita sonido
    const handleFindButton = async (imei) => {
        try {
            await axios.post(`/watch/socket/find/${imei}`);
            okToast(toast, t('Button found'));
        } catch (error) {
            errorToast(toast, t('Error finding button'), error.response?.data?.message || '');
        }
    };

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
            'emergencyButton',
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
			full_imei: emergencybutton?.full_imei,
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
								<Button
									w={'full'}
									bg={'blue.500'}
									color={'white'}
									rounded={'md'}
									_hover={{
										transform: 'translateY(-2px)',
										boxShadow: 'lg',
									}}
									onClick={onOpenReconfigModal}
								>
									{t('Reconfigure')}
								</Button>
								<Button
									size="sm"
									bg="#2D3748"
									color="white"
									borderRadius="md"
									w={'full'}
									h={10}
									_hover={{
										transform: 'translateY(-2px)',
										boxShadow: 'lg',
									}}
									onClick={() => handleFindButton(getShortImei(emergencybutton?.full_imei || emergencybutton?.imei))}
								>
									{t('Find')}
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
            <Modal isOpen={isOpenReconfigModal} onClose={onCloseReconfigModal}>
                <ModalOverlay />
                <ModalContent>
                    <ModalHeader>{t('Reconfigure device')}</ModalHeader>
                    <ModalCloseButton />
                    <ModalBody>
                        <Text fontWeight={'bold'} mb={2}>{t('Current page')}:</Text>
                        <Select
                            mb={4}
                            value={selectedEnv}
                            onChange={e => setSelectedEnv(e.target.value)}
                        >
                           <option value="old">api.angelsonwatch.com</option>
                            <option value="dev">{t('Development page')}</option>
                            <option value="prod">{t('Production page')}</option>
                        </Select>
                        <Text fontWeight={'bold'} mb={2}>{t('New page')}:</Text>
                        <Select
                            mb={4}
                            value={selectedIp}
                            onChange={e => setSelectedIp(e.target.value)}
                        >
                            <option value="dev">{t('Development')}</option>
                            <option value="prod">{t('Production')}</option>
							<option value="api.angelsonwatch.com">api.angelsonwatch.com</option>
                        </Select>
                    </ModalBody>
                    <ModalFooter>
                        <Button
                            colorScheme="blue"
                            mr={3}
                            onClick={handleReconfigure}
                            isDisabled={!selectedEnv || !selectedIp}
                        >
                            {t('Accept')}
                        </Button>
                        <Button onClick={onCloseReconfigModal}>{t('Cancel')}</Button>
                    </ModalFooter>
                </ModalContent>
            </Modal>
        </VStack>
    );


};