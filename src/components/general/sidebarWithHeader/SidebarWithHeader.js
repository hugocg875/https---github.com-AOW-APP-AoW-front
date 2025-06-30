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

/* 🔔 Indicador de eventos – lado derecho de la top-bar */
const EventAlertBadge = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const { selectCenter } = useSelector((state) => state.selectedCenter);

  const [total, setTotal] = useState(0);

  useEffect(() => {
    let id;
    const fetchEvents = async () => {
      try {
        const n = await getCountEvent();
        setTotal(n);
      } catch {}
    };

    if (user && !user.isAdmin && selectCenter?.role === 'user') {
      fetchEvents();
      id = setInterval(fetchEvents, 10000);
    }
    return () => clearInterval(id);
  }, [user, selectCenter]);

  if (!(user && !user.isAdmin && selectCenter?.role === 'user')) return null;

  return (
    <Box
      position="absolute"
      top="1rem"
      right="6rem" // 🧩 separado del botón "Abrir app"
      zIndex={110}
    >
      <HStack
        bg="gray.700"
        p={2}
        borderRadius="md"
        cursor={total <= 0 ? 'default' : 'pointer'}
        onClick={() => total > 0 && navigate('/events')}
      >
        <Icon
          as={BsPhoneVibrate}
          fontSize="24px"
          color={total <= 0 ? 'gray.300' : 'red.400'}
        />
        <Box
          display="flex"
          alignItems="center"
          justifyContent="center"
          w="28px"
          h="28px"
          borderRadius="full"
          border="2px solid white"
          bg={total <= 0 ? 'gray.300' : 'red.400'}
        >
          <Text fontSize="sm" color="white">
            {total}
          </Text>
        </Box>
      </HStack>
    </Box>
  );
};

/* Main layout */
const SidebarWithHeader = ({ children }) => {
  const { isSuccess } = useSelector((state) => state.auth);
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

            {/* Top bar */}
            <MobileNav onOpen={onOpen} position="sticky" top={0} zIndex={100} />

            {/* Indicador flotante único */}
            <EventAlertBadge />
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
    </>
  );
};

export default SidebarWithHeader;
