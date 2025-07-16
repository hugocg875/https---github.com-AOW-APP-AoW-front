import {
  IconButton,
  Flex,
  HStack,
  Text,
  Box,
  Button,
  Icon,
} from '@chakra-ui/react';
import { HeaderAll } from '../../HeaderAll';
import { FiMenu } from 'react-icons/fi';
import { BsPhoneVibrate } from 'react-icons/bs';
import { MdComputer } from 'react-icons/md';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getCountEvent } from '../../../../services/EventServices';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { usePwaInstall } from '../../../../hooks/PwaInstallContext'; // ← nuevo hook

export const MobileNav = ({ onOpen, ...rest }) => {
  /* ─────────── Redux & eventos ─────────── */
  const { t } = useTranslation();
  const { user } = useSelector(state => state.auth);
  const { selectCenter } = useSelector(state => state.selectedCenter);
  const { currentPage } = useSelector(state => state.currentPage);
  const [numerEvent, setNumerEvent] = useState(0);
  const navigate = useNavigate();

  const countEvent = async () => {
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
  };

  useEffect(() => {
    if (!user || user.isAdmin || selectCenter?.role !== 'user' || !selectCenter?.patientId) {
      setNumerEvent(0);
      return;
    }
    countEvent();
    const id = setInterval(countEvent, 10000);
    return () => clearInterval(id);
  }, [user, selectCenter?.patientId]);

  /* ─────────── Hook PWA compartido ─────────── */
  const {
    deferredPrompt,
    isInstalled,
    isInBrowser,
    setDeferredPrompt,
  } = usePwaInstall();

  const handlePwaClick = async () => {
    try {
      if (deferredPrompt) {
        await deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        if (outcome === 'accepted') {
          setDeferredPrompt(null);
        }
      } else if (isInstalled) {
        window.location.href = '/';
      }
    } catch (err) {
      console.error('[PWA] error:', err);
    }
  };

  /* ─────────── Render ─────────── */
  return (
    <Flex
      ml={{ base: 0, xl: 60 }}
      px={{ base: 4, xl: 4 }}
      height="80px"
      alignItems="center"
      bg="teal300"
      borderBottomWidth="1px"
      borderBottomColor="gray.200"
      justifyContent="space-between"
      {...rest}
    >
      <IconButton
        display={{ base: 'flex', xl: 'none' }}
        onClick={onOpen}
        bgColor="white"
        aria-label="open menu"
        icon={<FiMenu />}
      />

      {/* Campana eventos
      <HStack>
        {user && !user.isAdmin && selectCenter?.role === 'user' && (
          <HStack
            bg="gray.600"
            p={3}
            borderRadius={10}
            justifyContent="center"
            cursor={numerEvent <= 0 ? 'arrow' : 'pointer'}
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
        )}
      </HStack> */}

      {/* Título pantalla */}
      {currentPage && (
        <Box
          display="flex"
          justifyContent="center"
          alignItems="center"
          flex="1"
          ml={4}
        >
          <HeaderAll title={currentPage} />
        </Box>
      )}

      {/* Botón PWA (solo en navegador) */}
      {/* {isInBrowser && (
        <Button
          ml={2}
          size="sm"
          leftIcon={<Icon as={MdComputer} />}
          colorScheme="teal"
          variant="outline"
          onClick={handlePwaClick}
        >
          {deferredPrompt ? t('Install app') : t('Open app')}
        </Button>
      )} */}
    </Flex>
  );
};
