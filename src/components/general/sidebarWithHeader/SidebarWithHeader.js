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
  const { user } = useSelector(state => state.auth);
  const { selectCenter } = useSelector(state => state.selectedCenter);
  const [numerEvent, setNumerEvent] = useState(0);
  const navigate = useNavigate();

  const countEvent = async () => {
    try {
      const total = await getCountEvent();
      setNumerEvent(total);
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    if (user && !user.isAdmin && selectCenter?.role === 'user') {
      countEvent();
      const id = setInterval(countEvent, 10000);
      return () => clearInterval(id);
    }
  }, [user, selectCenter]);

  if (!(user && !user.isAdmin && selectCenter?.role === 'user')) return null;

  return (
    <Box position="absolute" top="8px" right="9rem" zIndex={110}>
      <HStack
        bg="gray.600"
        p={3}
        borderRadius={10}
        justifyContent="center"
        cursor={numerEvent <= 0 ? 'default' : 'pointer'}
        onClick={() => navigate('/events')}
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
          <Text fontSize="md">{numerEvent}</Text>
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
