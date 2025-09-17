import { IconButton, Flex, Box } from '@chakra-ui/react';
import { HeaderAll } from '../../HeaderAll';
import { FiMenu } from 'react-icons/fi';
import { useLocation } from 'react-router-dom';
import { useTranslation } from "react-i18next";

export const MobileNav = ({ onOpen, ...rest }) => {
  const location = useLocation();
  const { t } = useTranslation();
  const pathname = location.pathname;

  // Diccionario de rutas a títulos traducibles
  const pathTitles = {
    "/home": "Inicio",
    "/patients": "Pacientes",
    "/users": "Usuarios",
    "/centers": "Centros",
    "/smartwatches": "Smartwatches",
    "/cameras": "Cámaras",
    "/emergencybuttons": "Botones",
    "/events": "Eventos",
    "/events/smartwatch": "Eventos SW",
    "/events/emergency-button": "Eventos EB",
    "/meeting": "Meeting",
    "/graphs": t("Graphs"),
  };

  const currentPage = pathTitles[pathname] || "Angels on Watch";

  return (
    <Flex
      as="header"
      position="sticky"
      top="0"
      zIndex="docked"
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
        type="button"
        display={{ base: 'flex', xl: 'none' }}
        onClick={onOpen}
        bgColor="white"
        aria-label="open menu"
        icon={<FiMenu />}
      />

      {/* Título de pantalla */}
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        flex="1"
        ml={4}
      >
        <HeaderAll title={currentPage} />
      </Box>
    </Flex>
  );
};
