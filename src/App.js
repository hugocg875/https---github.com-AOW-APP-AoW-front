import React, { useEffect } from 'react';
import { ChakraProvider, Center, VStack, Spinner, Text } from '@chakra-ui/react';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';

import AppRoutes from './routes/AppRoutes';
import { theme } from './theme/aowTheme';
import './theme/app.css';
import './setupAxios';
import './i18n';
import { bootstrapAuth } from './redux/reducers/AuthReducer';

export default function App() {
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const { ready, isLoading } = useSelector((s) => s.auth);

  // Bootstrap una sola vez
  useEffect(() => { dispatch(bootstrapAuth()); }, [dispatch]);

  // Loader global: se muestra mientras Auth decide (con o sin sesión)
  if (!ready) {
    return (
      <ChakraProvider theme={theme}>
        <Center minH="100vh" bg="#22b8b4">
          <VStack spacing={3}>
            <Spinner size="lg" thickness="3px" speed="0.65s" />
            <Text fontSize="md" color="white" fontWeight="medium">
              {t(isLoading ? 'Loading' : 'Loading')}
            </Text>
          </VStack>
        </Center>
      </ChakraProvider>
    );
  }

  return (
    <ChakraProvider theme={theme}>
      <AppRoutes />
    </ChakraProvider>
  );
}
