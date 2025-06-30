import { Box, Drawer, DrawerContent, useDisclosure, HStack, Icon, Text } from '@chakra-ui/react';
import { Footer } from '../Footer';
import { SidebarContent } from './subcomponent/SidebarContent';
import { MobileNav } from './subcomponent/MobileNav';
import { useSelector } from 'react-redux';
// 🆕 extras
import { useEffect, useState } from 'react';
import { BsPhoneVibrate } from 'react-icons/bs';
import { getCountEvent } from '../../../services/EventServices';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

/* -------------------------------------------------------------------------- */
/* 🔔 Indicador de eventos – lado derecho de la top-bar                        */
/* -------------------------------------------------------------------------- */
const EventAlertBadge = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user }          = useSelector(state => state.auth);
  const { selectCenter }  = useSelector(state => state.selectedCenter);

  const [total, setTotal] = useState(0);

  // fetch periódico
  useEffect(() => {
    let id;
    const fetchEvents = async () => {
      try {
        const n = await getCountEvent();
        setTotal(n);
      } catch { /* ignore */ }
    };

    if (user && !user.isAdmin && selectCenter?.role === 'user') {
      fetchEvents();
      id = setInterval(fetchEvents, 10000);
    }
    return () => clearInterval(id);
  }, [user, selectCenter]);

  // si no aplica → nada
  if (!(user && !user.isAdmin && selectCenter?.role === 'user')) return null;

  return (
    <Box
      position="absolute"         // 🆕 flota sobre la barra
      top="0"                     // alineado con top bar (MobileNav tiene 80 px de alto)
      right="1rem"
      h="80px"
      display="flex"
      alignItems="center"
      zIndex={110}                // > MobileNav (100)
    >
      <HStack
        bg="gray.600"
        p={3}
        borderRadius={10}
        cursor={total <= 0 ? 'default' : 'pointer'}
        onClick={() => total > 0 && navigate('/events')}
      >
        <Icon
          as={BsPhoneVibrate}
          fontSize="28px"
          color={total <= 0 ? 'teal.300' : 'red.400'}
        />
        <Box
          display="flex"
          alignItems="center"
          justifyContent="center"
          w="32px"
          h="32px"
          rounded="full"
          border="2px solid white"
          bg={total <= 0 ? 'teal.300' : 'red.400'}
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
/* Main layout                                                                */
/* -------------------------------------------------------------------------- */
const SidebarWithHeader = ({ children }) => {
  const { isSuccess }                = useSelector(state => state.auth);
  const { isOpen, onOpen, onClose }  = useDisclosure();

  return (
    <>
      <Box bg="gray.100" position="relative"> {/* 🆕 position relative para anclar el badge */}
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

            {/* Barra superior */}
            <MobileNav
              onOpen={onOpen}
              position="sticky"
              top={0}
              zIndex={100}
            />

            {/* 🆕 Badge flotante */}
            <EventAlertBadge />
          </>
        )}

        {/* Contenido principal */}
        <Box
          ml={isSuccess ? { base: 0, xl: 60 } : 0}
          minH={{
            base: '70vh',
            sm : '79vh',
            md : 'calc(81vh)',
            xl : isSuccess ? 'calc(100vh - 160.8px)' : '100vh',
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
