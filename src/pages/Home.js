import { Box, Heading, Image, Stack, Text, Link } from '@chakra-ui/react';
import { useTranslation } from 'react-i18next';

export const Home = () => {
	const { t } = useTranslation();
	return (
		<Box
			h={{
				base: 'calc(100vh - 187px)',
				sm: 'calc(100vh - 189px)',
				lg: 'calc(100vh - 220px)',
			}}
			display={'flex'}
			justifyContent={'center'}
			alignItems={'center'}
		>
			<Stack spacing={6} textAlign={'center'}>
				<Heading fontSize={'5xl'} mb={6}>
					{t('Welcome to')}
				</Heading>
				<Image src='./logoBlack.png' />
				<Text fontSize='xl' as='b'>
					{t('Hire a watch')}{' '}
					<Link
						href='https://www.angelsonwatch.com/'
						isExternal
						color='teal.500'
					>
						{t('Visit this link')}
					</Link>
				</Text>
			</Stack>
		</Box>
	);
};
