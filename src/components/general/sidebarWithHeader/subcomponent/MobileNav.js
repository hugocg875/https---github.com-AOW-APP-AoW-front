import { IconButton, Flex, Box } from '@chakra-ui/react';
import { HeaderAll } from '../../HeaderAll';
import { FiMenu } from 'react-icons/fi';
import { useSelector } from 'react-redux';

export const MobileNav = ({ onOpen, ...rest }) => {
  // Selección fina: solo el string del título (evita re-renders por cambios en el objeto slice)
  const currentPage = useSelector(state => state.currentPage?.currentPage);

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
    </Flex>
  );
};
