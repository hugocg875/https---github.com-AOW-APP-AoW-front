import {
	Text,
	Button,
	HStack,
	useToast,
	useDisclosure,
	Stack,
	GridItem,
	Grid,
} from '@chakra-ui/react';
import { useSelector } from 'react-redux';
import { errorToast, okToast } from '../../../utils/toast';
import { deletedUser } from '../../../services/UserServices';
import { AlertDeleteUser } from './AlertDeleteUser';
import { formatedLastNameCardsUser } from '../../../utils/FormatedLastNameCardsUser';
import { useTranslation } from 'react-i18next';
export const CardsUsers = ({
	user2,
	isAdmin,
	isReload,
	setIsReload,
	onOpenFormModal,
	onOpenFormModalViewCenters,
	onOpenFormModalViewPatients,
	setIsUpdateData,
	setDataUserUpdate,
	setStep,
	setUserIdSelect,
}) => {
	const {
		isOpen: isOpenAlert,
		onOpen: onOpenAlert,
		onClose: onCloseAlert,
	} = useDisclosure();
	const toast = useToast();
	const { userId, name, lastname, email, role } = user2;
	const { selectCenter } = useSelector(state => state.selectedCenter);
    const { t } = useTranslation();
	const onDelete = async () => {
		try {
			const deleted = await deletedUser(userId);

			if (deleted) {
				okToast(toast, t('User deleted'));
				setIsReload(!isReload);
			}
		} catch (error) {
			errorToast(toast, t('Error user deleted'), error.message);
		}
	};

	const openFormUpdateModal = () => {
		setIsUpdateData(true);
		setDataUserUpdate(user2);
		setStep(1);
		onOpenFormModal();
	};

	const isCenterAdmin = selectCenter?.role === 'admin';

	return (
		<Stack
			direction={{ base: 'column', lg: 'row' }}
			w={'100%'}
			p={{ base: 3, lg: 5 }}
			gap={{ base: 5, lg: 10 }}
			bg={'white'}
			justify={'space-between'}
			borderRadius={5}
		>
			<Grid
				templateColumns={{ base: 'repeat(1,1fr)', xl: 'repeat(2,2fr)' }}
				templateRows={{ base: 'repeat(3,1fr)', xl: 'repeat(1,1fr)' }}
				w={'70%'}
				alignContent={'center'}
			>
				<GridItem>
					<HStack>
						<Text fontWeight={'bold'}>{t('Name')}:</Text>
						<Text>
							{user2?.name} {formatedLastNameCardsUser(user2?.lastname)}
						</Text>
					</HStack>
				</GridItem>
				<GridItem>
					<HStack>
						<Text fontWeight={'bold'}>{t('Email')}:</Text>
						<Text>{user2?.email}</Text>
					</HStack>
				</GridItem>
				<GridItem>
					<HStack>
						<Text fontWeight={'bold'}>{t('Role')}:</Text>
						<Text>{user2?.role ? t(user2.role) : '-'}</Text>
					</HStack>
				</GridItem>
			</Grid>

			<Stack
				direction={'row'}
				gap={2}
				justifyContent={'center'}
				alignItems={'center'}
			>
				{!isAdmin && !isCenterAdmin && (
					<Button
						w={'full'}
						onClick={() => {
							onOpenFormModalViewCenters();
							setUserIdSelect(userId);
						}}
					>
						{t('Centers')}
					</Button>
				)}
				<Button
					w={'full'}
					onClick={() => {
						onOpenFormModalViewPatients();
						setUserIdSelect(userId);
					}}
				>
					{t('Patients')}
				</Button>

				<Stack
					direction={{ base: 'column', xl: 'row' }}
					gap={2}
					w={'100%'}
				>
					<Button
						w={'full'}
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
						w={'full'}
						bg={'red'}
						color={'white'}
						rounded={'md'}
						_hover={{
							transform: 'translateY(-2px)',
							boxShadow: 'lg',
						}}
						onClick={() => onOpenAlert()}
					>
						{t('Delete')}
					</Button>
				</Stack>

				<AlertDeleteUser
					isOpen={isOpenAlert}
					onClose={onCloseAlert}
					onDelete={onDelete}
				/>
			</Stack>
		</Stack>
	);
};
