import {
	Flex,
	FormControl,
	FormLabel,
	Textarea,
	VStack,
} from '@chakra-ui/react';
import { useTranslation } from 'react-i18next';
import { useEffect, useRef} from 'react';

export const FormMedicalData = ({
	handleChangeUser,
	setInputUser = {
		covidSymptoms: false,
		pcr: false,
		antigen: false,
		testQuick: false,
	},
	inputUser,
	clickOnSubmit,
	isVisible,
}) => {
	const { t } = useTranslation();

	// const [covidSymptoms, setCovidSymptoms] = useState(inputUser?.covidSymptoms?.toString() || 'false');
	// const [pcr, setPcr] = useState(inputUser?.pcr?.toString() || 'false');
	// const [antigen, setAntigen] = useState(inputUser?.antigen?.toString() || 'false');
	// const [testQuick, setTestQuick] = useState(inputUser?.testQuick?.toString() || 'false');

	const diseasesRef = useRef(null);
	const diagnosisRef = useRef(null);
	const treatmentsRef = useRef(null);

	const autoResize = (ref) => {
		if (ref.current) {
			ref.current.style.height = 'auto';
			ref.current.style.height = `${ref.current.scrollHeight}px`;
		}
	};

	// Ajuste automático al activarse el tab
	useEffect(() => {
		if (isVisible) {
			setTimeout(() => {
				autoResize(diseasesRef);
				autoResize(diagnosisRef);
				autoResize(treatmentsRef);
			}, 0);
		}
	}, [isVisible]);
	/*
	useEffect(() => {
		if (inputUser) {
			setInputUser(prev => ({
				...prev,
				covidSymptoms,
				pcr,
				antigen,
				testQuick,
			}));
		}
	}, [covidSymptoms, pcr, antigen, testQuick]);
	*/

	return (
		<Flex gap={5}>
			<VStack w="100%">
				<FormControl>
					<FormLabel htmlFor='diseases' fontWeight='normal'>
						{t('Diseases')}
					</FormLabel>
					<Textarea
						ref={diseasesRef}
						id='diseases'
						name='diseases'
						value={inputUser?.diseases ?? ""}
						onChange={handleChangeUser}
						onInput={() => autoResize(diseasesRef)}
						resize='vertical'
						minH='3rem'
						overflow='hidden'
					/>
				</FormControl>

				<FormControl>
					<FormLabel htmlFor='diagnosis' fontWeight='normal'>
						{t('Diagnostics')}
					</FormLabel>
					<Textarea
						ref={diagnosisRef}
						id='diagnosis'
						name='diagnosis'
						value={inputUser?.diagnosis ?? ""}
						onChange={handleChangeUser}
						onInput={() => autoResize(diagnosisRef)}
						resize='vertical'
						minH='3rem'
						overflow='hidden'
					/>
				</FormControl>

				<FormControl>
					<FormLabel htmlFor='treatments' fontWeight='normal'>
						{t('Treatments')}
					</FormLabel>
					<Textarea
						ref={treatmentsRef}
						id='treatments'
						name='treatments'
						value={inputUser?.treatments ?? ""}
						onChange={handleChangeUser}
						onInput={() => autoResize(treatmentsRef)}
						resize='vertical'
						minH='3rem'
						overflow='hidden'
					/>
				</FormControl>
			</VStack>
		</Flex>
	);
};
