import {
  Box,
  Drawer,
  DrawerContent,
  useDisclosure,
  HStack,
  Text,
} from '@chakra-ui/react';
import { Footer } from '../Footer';
import { SidebarContent } from './subcomponent/SidebarContent';
import { MobileNav } from './subcomponent/MobileNav';
import { useSelector } from 'react-redux';
import { useCallback, useEffect, useState } from 'react';
import { BsPhoneVibrate } from 'react-icons/bs';
import { getCountEvent } from '../../../services/EventServices';
import { useNavigate } from 'react-router-dom';

/* -------------------------------------------------------------------------- */
/* 🔔 Indicador de eventos – ÚNICO (lado izquierdo alineado con “Inicio”)     */
/* -------------------------------------------------------------------------- */
const EventAlert = () => {
  const { user } = useSelector((state) => state.auth);
  const { selectCenter } = useSelector((state) => state.selectedCenter);
  const [numerEvent, setNumerEvent] = useState(0);
  const navigate = useNavigate();

  const fetchCountEvent = useCallback(async () => {
    try {
      if (selectCenter?.patientId) {
        const total = await getCountEvent(selectCenter.patientId);
        setNumerEvent(total);
      } else {
        setNumerEvent(0);
      }
    } catch {
      /* ignore */
    }
  }, [selectCenter?.patientId]);

  useEffect(() => {
    // Si no aplica mostrar (admin o sin paciente/rol), resetea y no programes intervalos
    if (!user || user.isAdmin || selectCenter?.role !== 'user' || !selectCenter?.patientId) {
      setNumerEvent(0);
      return;
    }
    fetchCountEvent();
    const id = setInterval(fetchCountEvent, 10000);
    return () => clearInterval(id);
  }, [user, selectCenter?.role, selectCenter?.patientId, fetchCountEvent]);

  // No renderices el badge si no aplica al usuario/rol
  if (!(user && !user.isAdmin && selectCenter?.role === 'user')) return null;

  return (
    <Box position="absolute" top="112px" ml="60" zIndex={110}>
      <HStack
        bg="gray.600"
        p={3}
        borderRadius={10}
        justifyContent="center"
        cursor={numerEvent <= 0 ? 'default' : 'pointer'}
        onClick={() => numerEvent > 0 && navigate('/events')}
      >
        <BsPhoneVibrate
          color={numerEvent <= 0 ? 'teal300' : 'red'}
          fontSize="35px"
        />
        <Box
          display="flex"
          alignItems="center"
          w="35px"
          h="35px"
          justifyContent="center"
          border="2px solid white"
          rounded="full"
          bgColor={numerEvent <= 0 ? 'teal300' : 'red'}
          p={1}
        >
          <Text fontSize="md">
            {typeof numerEvent === 'number' ? numerEvent : 0}
          </Text>
        </Box>
      </HStack>
    </Box>
  );
};

/* -------------------------------------------------------------------------- */
/*  MAQUETACIÓN PRINCIPAL                                                     */
/* -------------------------------------------------------------------------- */
const SidebarWithHeader = ({ children }) => {
  const { isSuccess } = useSelector((s) => s.auth);
  const { isOpen, onOpen, onClose } = useDisclosure();

  return (
    <Box bg="gray.100" position="relative">
      {isSuccess && (
        <>
          <SidebarContent
            onClose={onClose}
            display={{ base: 'none', xl: 'block' }}
          />

          <Drawer
            isOpen={isOpen}
            placement="left"
            onClose={onClose}
            returnFocusOnClose={false}
            onOverlayClick={onClose}
            size="xs"
          >
            <DrawerContent>
              <SidebarContent onClose={onClose} />
            </DrawerContent>
          </Drawer>

          <MobileNav onOpen={onOpen} position="sticky" top={0} zIndex={100} />

          {/* Indicador de eventos */}
          <EventAlert />
        </>
      )}

      <Box
        ml={isSuccess ? { base: 0, xl: 60 } : 0}
        minH={{
          base: '70vh',
          sm: '79vh',
          md: 'calc(81vh)',
          xl: isSuccess ? 'calc(100vh - 160.8px)' : '100vh',
        }}
      >
        {children}
      </Box>

      {isSuccess && <Footer />}
    </Box>
  );
};

export default SidebarWithHeader;
