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
    const { t } = useTranslation();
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
          <MenuList bg="gray.600"  zIndex={9999}>
            <MenuItem 
              bg="gray.600" 
              _hover={{ bg: 'teal.50' }}
              onClick={() => changeLanguage('es')}
            >
              {t('Spanish')}
            </MenuItem>
            <MenuItem 
              bg="gray.600" 
              _hover={{ bg: 'teal.50' }}
              onClick={() => changeLanguage('en')}
            >
              {t('English')}
            </MenuItem>
            <MenuItem 
              bg="gray.600" 
              _hover={{ bg: 'teal.50' }}
              onClick={() => changeLanguage('de')}
            >
              {t('German')}
            </MenuItem>
            <MenuItem 
              bg="gray.600" 
              _hover={{ bg: 'teal.50' }}
              onClick={() => changeLanguage('fr')}
            >
              {t('French')}
            </MenuItem>
            <MenuItem 
              bg="gray.600" 
              _hover={{ bg: 'teal.50' }}
              onClick={() => changeLanguage('ru')}
            >
              {t('Russian')}
            </MenuItem>
            <MenuItem 
              bg="gray.600" 
              _hover={{ bg: 'teal.50' }}
              onClick={() => changeLanguage('it')}
            >
              {t('Italian')}
            </MenuItem>
            <MenuItem 
              bg="gray.600" 
              _hover={{ bg: 'teal.50' }}
              onClick={() => changeLanguage('ar')}
            >
              {t('Arab')}
            </MenuItem>
            <MenuItem 
              bg="gray.600" 
              _hover={{ bg: 'teal.50' }}
              onClick={() => changeLanguage('pt')}
            >
              {t('Portuguese')}
            </MenuItem>
          </MenuList>
          </Portal>
        </Menu>
      </Box>
    );
  };
  
  export default LanguageSwitcher;