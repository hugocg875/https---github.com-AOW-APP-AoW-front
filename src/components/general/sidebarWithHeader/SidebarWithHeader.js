import {
  Box,
  Drawer,
  DrawerContent,
  useDisclosure,
  HStack,
  Icon,
  Text,
} from '@chakra-ui/react';
import { Footer } from '../Footer';
import { SidebarContent } from './subcomponent/SidebarContent';
import { MobileNav } from './subcomponent/MobileNav';
import { useSelector } from 'react-redux';
import { useEffect, useState } from 'react';
import { BsPhoneVibrate } from 'react-icons/bs';
import { getCountEvent } from '../../../services/EventServices';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

/* -------------------------------------------------------------------------- */
/* 🔔 Indicador de eventos – ÚNICO (lado derecho)                              */
/* -------------------------------------------------------------------------- */
const EventAlertBadge = () => {
  const { t } = useTranslation();
  const navigate       = useNavigate();
  const { user }       = useSelector((s) => s.auth);
  const { selectCenter } = useSelector((s) => s.selectedCenter);

  const [total, setTotal] = useState(0);

  /* ───── Polling cada 10 s ───── */
  useEffect(() => {
    let id;
    const fetchEvents = async () => {
      try {
        const n = await getCountEvent();
        setTotal(n);
      } catch {
        /* silent fail */
      }
    };

    if (user && !user.isAdmin && selectCenter?.role === 'user') {
      fetchEvents();
      id = setInterval(fetchEvents, 10_000);
    }
    return () => clearInterval(id);
  }, [user, selectCenter]);

  /* Sólo para usuarios “cuidadores” */
  if (!(user && !user.isAdmin && selectCenter?.role === 'user')) return null;

  const isZero = total <= 0;

  return (
    <Box
      position="absolute"
      /* 80 px (barra) + 8 px → queda centrado verticalmente */
      top="8px"
      right="9rem"      /* separa 9 rem del borde p/ no solapar con el botón */
      zIndex={110}
    >
      <HStack
        bg="gray.700"
        p={2}
        borderRadius="md"
        cursor={isZero ? 'default' : 'pointer'}
        onClick={() => !isZero && navigate('/events')}
        gap={2}
      >
        <Icon
          as={BsPhoneVibrate}
          fontSize="24px"
          color={isZero ? 'gray.300' : 'red.400'}
        />
        <Box
          w="28px"
          h="28px"
          display="flex"
          alignItems="center"
          justifyContent="center"
          borderRadius="full"
          border="2px solid white"
          bg={isZero ? 'gray.300' : 'red.400'}
        >
          <Text fontSize="sm" color="white">
            {total}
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
    <>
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

            {/*  Top-bar */}
            <MobileNav onOpen={onOpen} position="sticky" top={0} zIndex={100} />

            {/*  ÚNICO badge */}
            <EventAlertBadge />

            {/*  [OLD events badge – removed] */}
            {/*
              Este bloque era el que generaba el duplicado en la parte izquierda.
              Si alguna vez necesitas recuperarlo, descomenta y ajusta estilos.
            */}
          </>
        )}

        {/*  Contenido principal */}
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
    </>
  );
};

export default SidebarWithHeader;
