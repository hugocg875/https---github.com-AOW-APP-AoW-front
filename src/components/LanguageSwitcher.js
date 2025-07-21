import {
  Menu,
  MenuButton,
  MenuList,
  MenuItem,
  Button,
  Icon,
  Text,
  Box,
  Flex,
  Portal
} from '@chakra-ui/react';
import { BsGlobe, BsChevronDown } from 'react-icons/bs';
import { useTranslation } from 'react-i18next';
import axios from 'axios';
// IMPORTA TU MÉTODO encodeToken desde la ruta correcta
import { encodeToken } from '../utils/TokenUtils';

const LanguageSwitcher = () => {
  const { i18n } = useTranslation();

  const changeLanguage = (language) => {
    i18n.changeLanguage(language);

    // Codifica el token igual que en el resto de servicios
    const token = encodeToken({ language });

    axios.patch('/user/language', { token })
      .then(res => {
      })
      .catch(err => {
        console.error('❌ Error actualizando idioma:', err.response?.data || err);
      });
  };

  return (
    <Box alignSelf="flex-end">
      <Menu>
        <MenuButton
          as={Button}
          rightIcon={<BsChevronDown />}
          colorScheme="teal"
          size="sm"
        >
          <Flex alignItems="center">
            <Icon as={BsGlobe} mr="2" />
            <Text>{i18n.language.toUpperCase()}</Text>
          </Flex>
        </MenuButton>
        <Portal>
          <MenuList bg="gray.600" zIndex={9999}>
            {[
              { code: 'es', label: 'Español' },
              { code: 'en', label: 'English' },
              { code: 'de', label: 'Deutsch' },
              { code: 'fr', label: 'Français' },
              { code: 'ru', label: 'Русский' },
              { code: 'it', label: 'Italiano' },
              { code: 'ar', label: 'العربية' },
              { code: 'pt', label: 'Português' },
            ].map(({ code, label }) => (
              <MenuItem
                key={code}
                bg="gray.600"
                color="teal.50"
                _hover={{ bg: 'teal.50', color: 'gray.600' }}
                onClick={() => changeLanguage(code)}
              >
                {label}
              </MenuItem>
            ))}
          </MenuList>
        </Portal>
      </Menu>
    </Box>
  );
};

export default LanguageSwitcher;
