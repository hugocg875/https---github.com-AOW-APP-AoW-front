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

const LanguageSwitcher = () => {
  const { i18n } = useTranslation();

  const changeLanguage = (language) => {
    i18n.changeLanguage(language);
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
            <MenuItem bg="gray.600" color="teal.50" _hover={{ bg: 'teal.50', color: 'gray.600' }} onClick={() => changeLanguage('es')}>
              Español
            </MenuItem>
            <MenuItem bg="gray.600" color="teal.50" _hover={{ bg: 'teal.50', color: 'gray.600' }} onClick={() => changeLanguage('en')}>
              English
            </MenuItem>
            <MenuItem bg="gray.600" color="teal.50" _hover={{ bg: 'teal.50', color: 'gray.600' }} onClick={() => changeLanguage('de')}>
              Deutsch
            </MenuItem>
            <MenuItem bg="gray.600" color="teal.50" _hover={{ bg: 'teal.50', color: 'gray.600' }} onClick={() => changeLanguage('fr')}>
              Français
            </MenuItem>
            <MenuItem bg="gray.600" color="teal.50" _hover={{ bg: 'teal.50', color: 'gray.600' }} onClick={() => changeLanguage('ru')}>
              Русский
            </MenuItem>
            <MenuItem bg="gray.600" color="teal.50" _hover={{ bg: 'teal.50', color: 'gray.600' }} onClick={() => changeLanguage('it')}>
              Italiano
            </MenuItem>
            <MenuItem bg="gray.600" color="teal.50" _hover={{ bg: 'teal.50', color: 'gray.600' }} onClick={() => changeLanguage('ar')}>
              العربية
            </MenuItem>
            <MenuItem bg="gray.600" color="teal.50" _hover={{ bg: 'teal.50', color: 'gray.600' }} onClick={() => changeLanguage('pt')}>
              Português
            </MenuItem>
          </MenuList>
        </Portal>
      </Menu>
    </Box>
  );
};

export default LanguageSwitcher;
