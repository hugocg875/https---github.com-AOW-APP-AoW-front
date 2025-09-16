import {
  Box,
  FormControl,
  FormLabel,
  Input,
  HStack,
  InputGroup,
  InputLeftAddon,
  Avatar,
  Button,
  Select,
  VStack,
  Stack,
  useToast,
  Tabs,
  TabList,
  TabPanels,
  Tab,
  TabPanel,
  Text,
} from '@chakra-ui/react';
import { useEffect, useState } from 'react';
import { getCountries } from '../../../../services/getCountries';
import { getProvincies, getProvinceById } from '../../../../services/getProvincies';
import { getCities, getCityById } from '../../../../services/getCities';
import { errorToast } from '../../../../utils/toast';
import { useTranslation } from 'react-i18next';
import { useSelector } from 'react-redux';
import axios from 'axios';
import { UpdateModalBuild } from '../../modal/UpdateModalBuild';

export const FormCenterData = ({
  inputCreateCenter,
  setCreateCenter,
  isUpdateData,
  dataCenterUpdate,
  clickOnSubmit,
}) => {
  const toast = useToast();
  const { user } = useSelector(state => state.auth);
  const { t } = useTranslation();

  const [countries, setCountries] = useState([]);
  const [provincies, setProvincies] = useState([]);
  const [cities, setCities] = useState([]);

  const [selectedImage, setSelectedImage] = useState(() => {
    if (isUpdateData && dataCenterUpdate?.logoUrl) {
      return `https://aow-bucket.s3.eu-west-3.amazonaws.com/centers/${dataCenterUpdate.logoUrl}`;
    }
    return 'https://aow-bucket.s3.eu-west-3.amazonaws.com/centers/default.png';
  });

  // Inicializa userId / isAdmin
  useEffect(() => {
    setCreateCenter(prev => ({
      ...prev,
      userId: user.userId,
      isAdmin: user.isAdmin,
    }));
  }, [user.userId, user.isAdmin, setCreateCenter]);

  // Si edita, carga el objeto completo
  // useEffect(() => {
  //   if (isUpdateData) {
  //     setCreateCenter({
  //       ...dataCenterUpdate,
  //       countryId: String(dataCenterUpdate.countryId ?? ''),
  //       provinceId: String(dataCenterUpdate.provinceId ?? ''),
  //       cityId: String(dataCenterUpdate.cityId ?? ''),
  //     });
  //   }
  // }, [dataCenterUpdate, isUpdateData, setCreateCenter]);

  // Carga países cuando NO se está editando
  useEffect(() => {
    if (!isUpdateData) {
      const loadCountries = async () => {
        const loadedCountries = await getCountries();
        setCountries(loadedCountries);
      };
      loadCountries();
    }
  }, [isUpdateData]);

  // Si está editando, precarga país/provincia/ciudad e IDs
useEffect(() => {
const initializeData = async () => {
if (!isUpdateData || !dataCenterUpdate?.cityId) return;


const loadedCountries = await getCountries();
setCountries(loadedCountries);


const initialCity = await getCityById(Number(dataCenterUpdate.cityId));
if (!initialCity?.[0]) return;


const initialProvince = await getProvinceById(Number(initialCity[0].provinceId));
if (!initialProvince?.[0]) return;


const initialCountry = loadedCountries.find(c => c.id === Number(initialProvince[0].countryId));
if (!initialCountry) return;


const [loadedProvincies, loadedCities] = await Promise.all([
getProvincies(initialCountry.id),
getCities(initialProvince[0].id),
]);


setProvincies(loadedProvincies.sort((a, b) => a.name.localeCompare(b.name)));
setCities(loadedCities);


setCreateCenter({
...dataCenterUpdate,
countryId: String(initialCountry.id),
country: initialCountry.name,
provinceId: String(initialProvince[0].id),
province: initialProvince[0].name,
cityId: String(initialCity[0].id),
city: initialCity[0].name,
});
};
initializeData();
}, [isUpdateData, dataCenterUpdate, setCreateCenter]);

  // Refresca imagen cuando cambie el registro editado
  useEffect(() => {
    if (isUpdateData && dataCenterUpdate?.logoUrl) {
      setSelectedImage(`https://aow-bucket.s3.eu-west-3.amazonaws.com/centers/${dataCenterUpdate.logoUrl}`);
    } else {
      setSelectedImage('https://aow-bucket.s3.eu-west-3.amazonaws.com/centers/default.png');
    }
  }, [isUpdateData, dataCenterUpdate?.logoUrl]);

  // FIX: función rearmada; antes tenía paréntesis/llaves desbalanceados que rompían la compilación
  const handleChange = e => {
    // Country
    if (e.target.name === 'countryId') {
      const countryIdNum = Number(e.target.value);
      const selectedCountry = countries.find(c => c.id === countryIdNum);

      setProvincies([]);
      setCities([]);

      setCreateCenter({
        ...inputCreateCenter,
        countryId: String(countryIdNum),
        country: selectedCountry?.name || '',
        provinceId: '',
        province: '',
        cityId: '',
        city: '',
      });

      (async () => {
        const list = await getProvincies(countryIdNum);
        if (Array.isArray(list)) {
          const sorted = list.sort((a, b) => a.name.localeCompare(b.name));
          setProvincies(sorted);
        }
      })();

      return;
    }

    // Province
    if (e.target.name === 'provinceId') {
      const provinceIdNum = Number(e.target.value);
      const selectedProvince = provincies.find(p => p.id === provinceIdNum);
      setCities([]);

      setCreateCenter({
        ...inputCreateCenter,
        provinceId: String(provinceIdNum),
        province: selectedProvince?.name || '',
        cityId: '',
        city: '',
      });

      (async () => {
        const list = await getCities(provinceIdNum);
        if (Array.isArray(list)) setCities(list);
      })();

      return;
    }

    // City
    if (e.target.name === 'cityId') {
      const cityIdNum = Number(e.target.value);
      const selectedCity = cities.find(c => c.id === cityIdNum);
      setCreateCenter({
        ...inputCreateCenter,
        cityId: String(selectedCity?.id ?? cityIdNum),
        city: String(selectedCity?.name ?? ''),
      });
      return;
    }

    // Logo (file)
    if (e.target.type === 'file') {
      const file = e.target.files?.[0];
      if (!file) return;
      const fileName = file.name.toLowerCase();
      if (!fileName.endsWith('.jpg') && !fileName.endsWith('.png') && !fileName.endsWith('.jpeg')) {
        return errorToast(toast, t('Png jpg'));
      }
      const reader = new FileReader();
      reader.onload = ev => setSelectedImage(ev.target.result);
      reader.readAsDataURL(file);
      setCreateCenter({ ...inputCreateCenter, logoUrl: file });
      return;
    }

    // Default (text/others)
    const { name, value } = e.target;
    setCreateCenter({ ...inputCreateCenter, [name]: value });
  };

  const checkValue = (value, isOptional = true) => {
    if (isOptional) return clickOnSubmit && !value;
    return clickOnSubmit && (!value || value.trim() === '');
  };

  // -------- Edificar (builds) ----------
  const [structures, setStructures] = useState([]);
  const [selectedBuildToEdit, setSelectedBuildToEdit] = useState(null);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (isUpdateData && dataCenterUpdate?.name) {
      axios
        .get(`/api/builds/all/${dataCenterUpdate.name}`)
        .then(res => setStructures(res.data))
        .catch(err => console.error('Error loading builds:', err));
    }
  }, [isUpdateData, dataCenterUpdate?.name]);

  const reloadBuilds = () => {
    if (isUpdateData && dataCenterUpdate?.name) {
      axios
        .get(`/api/builds/all/${dataCenterUpdate.name}`)
        .then(res => setStructures(res.data))
        .catch(err => console.error('Error reloading builds:', err));
    }
  };

  return (
    <Tabs isFitted variant="enclosed" w="100%">
      <TabList mb="1em">
        <Tab>{t('Center data')}</Tab>
        <Tab>{t('Build')}</Tab>
      </TabList>

      <TabPanels>
        {/* Panel 1 - Datos del Centro */}
        <TabPanel>
          <Stack direction={{ base: 'column', xl: 'row' }} alignItems="center" gap={{ base: 5, xl: 0 }}>
            <FormControl id="userName" w="30%">
              <VStack direction={['column', 'row']} justify="center" alignItems="center" spacing={1}>
                <Box>
                  <Avatar size="2xl" src={selectedImage} bgSize="cover" />
                </Box>
                <Stack w={{ base: '100%', xl: '50%' }} direction="column" justify="center" alignItems="center">
                  <Input type="file" accept="image/*" onChange={handleChange} style={{ display: 'none' }} id="logoUrl" />
                  <FormLabel htmlFor="logoUrl">
                    <Button
                      as="span"
                      w="150px"
                      cursor="pointer"
                      bg="teal300"
                      transition="0.5s"
                      color="white"
                      _hover={{ bg: 'gray.600' }}
                    >
                      {t('Load logo')}
                    </Button>
                  </FormLabel>
                </Stack>
              </VStack>
            </FormControl>

            <VStack w="90%">
              <VStack>
                <Stack w="100%">
                  <HStack>
                    <Box w="100%">
                      <FormControl id="name" isRequired isInvalid={checkValue(inputCreateCenter.name, false)}>
                        <FormLabel>{t('Center name')}</FormLabel>
                        <Input
                          name="name"
                          type="text"
                          errorBorderColor="crimson"
                          value={inputCreateCenter.name || ''}
                          onChange={handleChange}
                        />
                      </FormControl>
                    </Box>
                    <Box>
                      <FormControl
                        id="cifDni"
                        isRequired
                        isInvalid={clickOnSubmit && !inputCreateCenter.cifDni}
                      >
                        <FormLabel>CIF/NIF</FormLabel>
                        <Input
                          name="cifDni"
                          type="text"
                          maxLength={9}
                          errorBorderColor="crimson"
                          value={inputCreateCenter?.cifDni ?? ''}
                          onChange={handleChange}
                        />
                      </FormControl>
                    </Box>
                  </HStack>

                  <HStack>
                    <Box w="100%">
                      <FormControl
                        id="phoneNumber"
                        isRequired
                        isInvalid={checkValue(inputCreateCenter.phoneNumber, false)}
                      >
                        <FormLabel>{t('Phone')}</FormLabel>
                        <Input
                          name="phoneNumber"
                          type="text"
                          errorBorderColor="crimson"
                          value={inputCreateCenter.phoneNumber || ''}
                          onChange={handleChange}
                        />
                      </FormControl>
                    </Box>
                    <Box w="100%">
                      <FormControl id="email" isRequired isInvalid={clickOnSubmit && !inputCreateCenter.email}>
                        <FormLabel>{t('Email')}</FormLabel>
                        <Input
                          name="email"
                          type="email"
                          errorBorderColor="crimson"
                          value={inputCreateCenter.email || ''}
                          onChange={handleChange}
                        />
                      </FormControl>
                    </Box>
                  </HStack>
                </Stack>

                <Stack w="100%">
                  <HStack>
                    <Box w="100%">
                      <FormControl id="address" isRequired isInvalid={checkValue(inputCreateCenter.address, false)}>
                        <FormLabel>{t('Address')}</FormLabel>
                        <Input
                          name="address"
                          type="text"
                          errorBorderColor="crimson"
                          value={inputCreateCenter.address || ''}
                          onChange={handleChange}
                        />
                      </FormControl>
                    </Box>
                  </HStack>

                  <Stack direction={{ base: 'column', sm: 'row' }}>
                    {/* Country */}
                    <FormControl id="country" isRequired isInvalid={clickOnSubmit && !inputCreateCenter.country}>
                      <FormLabel>{t('Country')}</FormLabel>
                      <Select
                        name="countryId"
                        errorBorderColor="crimson"
                        onChange={handleChange}
                        disabled={countries.length === 0}
                        value={String(inputCreateCenter.countryId || '')}
                      >
                        <option value="" disabled>
                          {t('Select country')}
                        </option>
                        {(Array.isArray(countries) ? countries : []).map(country => {
                          if (!country || !country.id || !country.name) return null;
                          return (
                            <option key={country.id} value={country.id}>
                              {country.name}
                            </option>
                          );
                        })}
                      </Select>
                    </FormControl>

                    {/* Province */}
                    <FormControl
                      id="provinceId"
                      isRequired
                      isInvalid={clickOnSubmit && !inputCreateCenter.provinceId}
                    >
                      <FormLabel>{t('Province')}</FormLabel>
                      <Select
                        name="provinceId"
                        errorBorderColor="crimson"
                        isDisabled={!inputCreateCenter.countryId}
                        value={String(inputCreateCenter.provinceId || '')}
                        onChange={handleChange}
                      >
                        <option value="" disabled>
                          {t('Select province')}
                        </option>
                        {(Array.isArray(provincies) ? provincies : []).map(province => {
                          if (!province || !province.id || !province.name) return null;
                          return (
                            <option key={province.id} value={province.id}>
                              {province.name}
                            </option>
                          );
                        })}
                      </Select>
                    </FormControl>

                    {/* City */}
                    <FormControl
                      id="cityId"
                      isRequired
                      isInvalid={clickOnSubmit && !inputCreateCenter.cityId}
                    >
                      <FormLabel>{t('City')}</FormLabel>
                      <Select
                        name="cityId"
                        errorBorderColor="crimson"
                        isDisabled={!inputCreateCenter.provinceId}
                        value={String(inputCreateCenter.cityId || '')}
                        onChange={handleChange}
                      >
                        <option value="" disabled>
                          {t('Select city')}
                        </option>
                        {(Array.isArray(cities) ? cities : []).map(city => {
                          if (!city || !city.id || !city.name) return null;
                          return (
                            <option key={city.id} value={city.id}>
                              {city.name}
                            </option>
                          );
                        })}
                      </Select>
                    </FormControl>

                    {/* Postal code */}
                    <FormControl
                      id="postalCode"
                      isInvalid={checkValue(inputCreateCenter.postalCode, false)}
                    >
                      <FormLabel>{t('Postal code')}</FormLabel>
                      <Input
                        name="postalCode"
                        type="text"
                        errorBorderColor="crimson"
                        value={inputCreateCenter.postalCode || ''}
                        onChange={handleChange}
                      />
                    </FormControl>
                  </Stack>
                </Stack>
              </VStack>

              <Stack w="100%">
                <HStack>
                  <Box w="100%">
                    <FormControl id="websiteUrl">
                      <FormLabel>{t('Website')}</FormLabel>
                      <InputGroup size="md">
                        <InputLeftAddon>https://</InputLeftAddon>
                        <Input
                          type="text"
                          name="websiteUrl"
                          value={inputCreateCenter.websiteUrl || ''}
                          onChange={handleChange}
                        />
                      </InputGroup>
                    </FormControl>
                  </Box>
                </HStack>
              </Stack>
            </VStack>
          </Stack>
        </TabPanel>

        {/* Panel 2 - Edificar */}
        <TabPanel>
          {['zona', 'planta', 'habitacion', 'cama'].map(tipo => {
            const listaFiltrada = structures
              .filter(item => item[tipo])
              .sort((a, b) => a[tipo].localeCompare(b[tipo]));

            if (listaFiltrada.length === 0) return null;

            return (
              <Box key={tipo} mb={6}>
                <Text fontSize="lg" fontWeight="bold" mb={2} textTransform="capitalize">
                  {tipo === 'zona' && t('Zones')}
                  {tipo === 'planta' && t('Floors')}
                  {tipo === 'habitacion' && t('Rooms')}
                  {tipo === 'cama' && t('Beds')}
                </Text>

                <VStack align="start" spacing={2}>
                  {listaFiltrada.map(item => (
                    <HStack key={item.id} w="100%" justify="space-between">
                      <Box>{item[tipo]}</Box>

                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setSelectedBuildToEdit(item);
                          setIsOpen(true);
                        }}
                        _hover={{ transform: 'scale(1.1)', color: 'teal.500' }}
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="20"
                          height="20"
                          viewBox="0 0 24 24"
                          fill="currentColor"
                        >
                          <path d="M19.14,12.94a7.07,7.07,0,0,0,.06-1,7.07,7.07,0,0,0-.06-1l2.11-1.65a.5.5,0,0,0,.12-.63l-2-3.46a.5.5,0,0,0-.6-.22l-2.49,1a6.87,6.87,0,0,0-1.73-1l-.38-2.65A.5.5,0,0,0,13,3H11a.5.5,0,0,0-.49.42L10.13,6.1a6.87,6.87,0,0,0-1.73,1l-2.49-1a.5.5,0,0,0-.6.22l-2,3.46a.5.5,0,0,0,.12.63L4.86,10a7.07,7.07,0,0,0,0,2l-2.11,1.65a.5.5,0,0,0-.12.63l2,3.46a.5.5,0,0,0,.6.22l2.49-1a6.87,6.87,0,0,0,1.73,1l.38,2.65A.5.5,0,0,0,11,21h2a.5.5,0,0,0,.49-.42l.38-2.65a6.87,6.87,0,0,0,1.73-1l2.49,1a.5.5,0,0,0,.6-.22l2-3.46a.5.5,0,0,0-.12-.63ZM12,15.5A3.5,3.5,0,1,1,15.5,12,3.5,3.5,0,0,1,12,15.5Z" />
                        </svg>
                      </Button>
                    </HStack>
                  ))}
                </VStack>
              </Box>
            );
          })}
        </TabPanel>

        <UpdateModalBuild
          isOpen={isOpen}
          onClose={() => setIsOpen(false)}
          buildToEdit={selectedBuildToEdit}
          reloadBuilds={reloadBuilds}
        />
      </TabPanels>
    </Tabs>
  );
};
