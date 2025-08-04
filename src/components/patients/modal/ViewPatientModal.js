import { useState } from 'react';
import {
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalOverlay,
  Box,
  Tag,
  TagLabel,
} from '@chakra-ui/react';
import { ProfilePatient } from './viewPatients/ProfilePatient';
import { useTranslation } from 'react-i18next';

/* ------------------------------------------------------------------ */
/*  Util: imagen de fondo del modal                                    */
/* ------------------------------------------------------------------ */
/**
 * ⚠️  Pon la imagen donde quieras (public/assets, S3, etc.) y cambia la ruta
 *     Ejemplo: '/images/health-bg.jpg'  ó  'https://…/smartwatch-bg.png'
 */
const MODAL_BG_IMG = '/images/modal-bg.jpg';

/* ------------------------------------------------------------------ */
/*  Modal principal                                                   */
/* ------------------------------------------------------------------ */
export const ViewPatientModal = ({
  onClose,
  isOpen,
  patient,
  isReload,
  setIsReload,
  initialTab,
}) => {
  const { t } = useTranslation();

  /* ---------------------------------------------------------------- */
  /*  Estados locales                                                 */
  /* ---------------------------------------------------------------- */
  // ¿Está en la pestaña Smart-watch?
  const [isSmartwatchTab, setIsSmartwatchTab] = useState(false);
  // ¿Está en la pestaña Botón de Emergencia?
  const [isEmergencyButtonTab, setIsEmergencyButtonTab] = useState(false);
  // Datos de conexión del botón de emergencia
  const [dataPatientEmergencyButton, setDataPatientEmergencyButton] = useState(
    {},
  );

  /* ---------------------------------------------------------------- */
  /*  Helpers centralizados para el estado de conexión                */
  /* ---------------------------------------------------------------- */
  // Calcula color y texto según la pestaña activa y el estado real de conexión
  const getStatusProps = () => {
    if (isSmartwatchTab)
      return {
        color: patient?.connectionStatus ? 'green' : 'red',
        text: patient?.connectionStatus ? t('Active') : t('Inactive'),
      };
    if (isEmergencyButtonTab)
      return {
        color: dataPatientEmergencyButton?.connectionStatus ? 'green' : 'red',
        text: dataPatientEmergencyButton?.connectionStatus ? t('Active') : t('Inactive'),
      };
    return { color: 'gray', text: '' };
  };

  const statusProps = getStatusProps();

  /* ---------------------------------------------------------------- */
  /*  Render                                                          */
  /* ---------------------------------------------------------------- */
  return (
    <Modal
      size={{ base: 'full', lg: '6xl' }}
      closeOnOverlayClick={false}
      onClose={onClose}
      isOpen={isOpen}
      isCentered
    >
      {/* Overlay más “oscuro” para que resalte la tarjeta */}
      <ModalOverlay bg="blackAlpha.700" />

      {/* Contenedor con imagen + efecto glass */}
      <ModalContent
        h="90%"
        /* Imagen + glass-blur */
        bgImage="url(/bg.jpg)"
        bgSize="cover"
        bgPos="center"
        /* El blur y el color base se consiguen con un pseudo-fondo */
        _before={{
          content: '""',
          position: 'absolute',
          inset: 0,
          bg: 'rgba(0,0,0,0)',
          backdropFilter: 'blur(12px)',
        }}
        /* Todo el contenido encima del pseudo-fondo */
        position="relative"
        overflow="hidden"
        borderRadius="lg"
        boxShadow="2xl"
      >
        {/* Barra superior con estado y botón cerrar */}
        <Box
          w="98%"
          h="50px"
          display="flex"
          alignItems="center"
          borderTopRadius="md"
          mx="auto"
          position="relative"
          px={2}
          gap={2}
        >
          {/* Solo muestra el estado si hay una pestaña de conexión activa */}
          {(isSmartwatchTab || isEmergencyButtonTab) && (
            <Tag
              size="md"
              variant="solid"
              borderRadius="full"
              bgColor={statusProps.color}
            >
              <TagLabel>
                {statusProps.text}
              </TagLabel>
            </Tag>
          )}

          <ModalCloseButton
            position="absolute"
            top="10px"
            right="10px"
            zIndex="20"
            bg="white"
            borderRadius="full"
            _hover={{ bg: 'gray.200' }}
          />
        </Box>

        {/* Contenido scrollable */}
        <ModalBody h="100%" overflowY="auto" p={0} position="relative" zIndex={1}>
          <ProfilePatient
            patient={patient}
            isReload={isReload}
            setIsReload={setIsReload}
            initialTab={initialTab}
            setIsSmartwatchTab={setIsSmartwatchTab}
            setIsEmergencyButtonTab={setIsEmergencyButtonTab}
            setDataPatientEmergencyButton={setDataPatientEmergencyButton}
          />
        </ModalBody>
      </ModalContent>
    </Modal>
  );
};
