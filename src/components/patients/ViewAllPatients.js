import {
  Box,
  Center,
  Spinner,
  Stack,
  Text,
  useDisclosure,
  Input,
  Button,
  HStack,
} from '@chakra-ui/react';
import { useEffect, useState, useRef, useCallback } from 'react';
import { getAllPacients } from '../../services/PatientServices';
import { CardPatient } from './subcomponents/CardPatient';
import { FormModalPatient } from './modal/FormModalPatient';
import { useSelector } from 'react-redux';
import { initiateDataPacient } from '../../data/initData';
import { Pagination } from '../general/Pagination';
import { useTranslation } from 'react-i18next';

export const ViewAllPatients = () => {
  const [inputUser, setInputUser] = useState(initiateDataPacient);
  const { user } = useSelector(state => state.auth);
  const { selectCenter } = useSelector(state => state.selectedCenter);

  const [patients, setPatients] = useState([]);
  const [filteredPatients, setFilteredPatients] = useState([]);
  const [isReload, setIsReload] = useState(false);
  const [isFinishGetAllPatients, setIsFinishGetAllPatients] = useState(false);
  const [isUpdate, setIsUpdate] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchType, setSearchType] = useState('all');
  const patientsPerPage = 5; // constante (no usar estado)
  const { t } = useTranslation();

  const [showActive, setShowActive] = useState(true);
  const [recentSearches, setRecentSearches] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const {
    isOpen: isOpenModalCreatePatient,
    onOpen: onOpenModalCreatePatient,
    onClose: onCloseModalCreatePatient,
  } = useDisclosure();

  const searchInputRef = useRef(null);

  // === Cargar pacientes (memoizado) ===
  const AllPatients = useCallback(async () => {
    const data = await getAllPacients();

    if (!data || data.length === 0) {
      setPatients([]);
      setFilteredPatients([]);
      setIsFinishGetAllPatients(true);
      return;
    }

    let filtered = data;

    // Restringe por centro si no es admin / corporación
    if (
      user &&
      selectCenter &&
      !user.isAdmin &&
      user.role !== 'corporacion' &&
      selectCenter.centerId
    ) {
      filtered = data.filter(p => p.centerId === selectCenter.centerId);
    }

    setPatients(filtered);
    setFilteredPatients(filtered);
    setIsFinishGetAllPatients(true);
  }, [user, selectCenter]);

  // Ejecutar carga en montado + cuando cambie centro / usuario o pidamos reload
  useEffect(() => {
    AllPatients();
  }, [AllPatients, isReload]);

  // Guardar últimas búsquedas cuando aplican
  useEffect(() => {
    if (!searchQuery.trim() || searchType === 'all') return;

    const timer = setTimeout(() => {
      const query = searchQuery.trim().toLowerCase();

      const matchFound = patients.some(p => {
        const field = {
          name: p.name,
          apellido: p.lastname,
          dni: p.dni?.toString(),
          inss: p.inss?.toString(),
          privado: p.privateInsurance?.toString(),
        }[searchType];

        return field?.toLowerCase().includes(query);
      });

      if (!matchFound) return;

      setRecentSearches(prev => {
        const updated = [query, ...prev.filter(item => item !== query)];
        return updated.slice(0, 4);
      });
    }, 1000);

    return () => clearTimeout(timer);
  }, [searchQuery, searchType, patients]);

  // Filtrado reactivo
  useEffect(() => {
    const filterPatients = () => {
      let filtered = patients;
      filtered = filtered.filter(p => (showActive ? !p.deletedAt : true));

      if (searchType !== 'all') {
        const q = searchQuery.toLowerCase();
        filtered = filtered.filter(patient => {
          if (searchType === 'name') return patient.name?.toLowerCase().includes(q);
          if (searchType === 'apellido') return patient.lastname?.toLowerCase().includes(q);
          if (searchType === 'dni') return patient.dni?.toString().includes(searchQuery);
          if (searchType === 'inss') return patient.inss?.toString().includes(searchQuery);
          if (searchType === 'privado') return patient.privateInsurance?.toString().includes(searchQuery);
          return false;
        });
      }

      setFilteredPatients(filtered);
    };

    filterPatients();
  }, [searchQuery, searchType, patients, showActive]);

  // Paginación
  const [currentPatients, setCurrentPatients] = useState([]);

  const handlePageChange = (startIndex, endIndex) => {
    const newPatients = filteredPatients.slice(startIndex, endIndex);
    if (JSON.stringify(currentPatients) !== JSON.stringify(newPatients)) {
      setCurrentPatients(newPatients);
    }
  };

  // Iniciar en la primera página cuando cambian los resultados
  useEffect(() => {
    handlePageChange(0, patientsPerPage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filteredPatients, patientsPerPage]);

  // Debounce estable para la búsqueda
  const searchDebounceRef = useRef(null);
  const handleSearch = useCallback((value) => {
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    searchDebounceRef.current = setTimeout(() => setSearchQuery(value), 150);
  }, []);
  useEffect(() => {
    return () => {
      if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    };
  }, []);

  return (
    <>
      <Stack m={{ base: 5, lg: 10 }}>
        <Stack>
          {/* Filtros y búsqueda */}
          <Stack
            direction={{ base: 'column', md: 'row' }}
            spacing={4}
            align="center"
            w="100%"
            position="sticky"
            top="20"
            zIndex="10"
            bg="white"
            p={4}
            boxShadow="0px 2px 5px 5px lightgrey"
          >
            <Box w={{ base: '100%', md: '25%' }}>
              <select
                value={searchType ?? ''}
                onChange={e => {
                  setSearchType(e.target.value);
                  setShowSuggestions(false);
                  setRecentSearches([]);
                  searchInputRef.current?.focus();
                }}
                style={{
                  width: '100%',
                  padding: '8px',
                  borderRadius: '6px',
                  border: '1px solid #ccc',
                }}
              >
                <option value="all">{t('Choose filter')}</option>
                <option value="name">{t('Name')}</option>
                <option value="apellido">{t('Surnames')}</option>
                <option value="dni">{t('ID')}</option>
                <option value="inss">{t('SSN')}</option>
                <option value="privado">{t('Private')}</option>
              </select>
            </Box>

            {/* Buscador + sugerencias */}
            <Box position="relative" w={{ base: '100%', md: '50%' }}>
              <Input
                ref={searchInputRef}
                placeholder={t('Search patients')}
                value={searchQuery ?? ''}
                onChange={e => handleSearch(e.target.value)}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                w="100%"
              />

              {showSuggestions && recentSearches.length > 0 && (
                <Box
                  position="absolute"
                  top="100%"
                  mt="2px"
                  left={0}
                  right={0}
                  bg="white"
                  border="1px solid #ccc"
                  borderRadius="md"
                  boxShadow="md"
                  zIndex={20}
                  maxH="160px"
                  overflowY="auto"
                >
                  {recentSearches.slice(0, 4).map((item, index) => (
                    <Box
                      key={index}
                      px={4}
                      py={2}
                      cursor="pointer"
                      borderBottom={
                        index !== Math.min(recentSearches.length, 4) - 1 ? '1px solid #eee' : 'none'
                      }
                      _hover={{ bg: 'gray.100' }}
                      onClick={() => {
                        setSearchQuery(item);
                        setShowSuggestions(false);
                      }}
                    >
                      {item}
                    </Box>
                  ))}
                </Box>
              )}
            </Box>

            <HStack spacing={2} ml="auto" flexWrap="wrap" justifyContent="flex-end" w="100%">
              <Button
                type="button"
                bg={showActive ? 'gray' : 'green'}
                color="white"
                _hover={{ bg: '#4A5568', color: 'white' }}
                size={{ base: 'xs', md: 'lg' }}
                fontSize={{ base: 'xs', md: 'md' }}
                px={{ base: 3, md: 6 }}
                onClick={() => setShowActive(true)}
              >
                {t('Actives')}
              </Button>
              <Button
                type="button"
                bg={!showActive ? 'gray' : 'red'}
                color="white"
                _hover={{ bg: '#4A5568', color: 'white' }}
                size={{ base: 'xs', md: 'lg' }}
                fontSize={{ base: 'xs', md: 'md' }}
                px={{ base: 3, md: 6 }}
                onClick={() => setShowActive(false)}
              >
                {t('Historical')}
              </Button>

              {!['cuidadora', 'auxiliar', 'enfermera', 'medico'].includes(user?.role) && (
                <Button
                  type="button"
                  size={{ base: 'xs', md: 'lg' }}
                  fontSize={{ base: 'xs', md: 'md' }}
                  px={{ base: 3, md: 6 }}
                  bg="#4FD1C5"
                  color="white"
                  _hover={{ bg: '#4A5568', color: 'white' }}
                  onClick={onOpenModalCreatePatient}
                >
                  {t('Add')}
                </Button>
              )}
            </HStack>
          </Stack>

          {/* Lista/Paginación */}
          {!isFinishGetAllPatients ? (
            <Center p={5}>
              <Spinner thickness="4px" speed="0.65s" emptyColor="gray.200" color="teal300" size="xl" />
            </Center>
          ) : (
            <>
              {filteredPatients.length === 0 ? (
                <Center minW="100%" py={4}>
                  <Text fontSize="2xl">{t('No patient assigned')}</Text>
                </Center>
              ) : (
                <>
                  {currentPatients.map(patient => (
                    <Box key={patient.patientId}>
                      <CardPatient
                        patient={patient}
                        isReload={isReload}
                        setIsReload={setIsReload}
                        setIsUpdate={setIsUpdate}
                        onOpen={onOpenModalCreatePatient}
                        setInputUser={setInputUser}
                      />
                    </Box>
                  ))}
                  <Pagination
                    totalItems={filteredPatients.length}
                    itemsPerPage={patientsPerPage}
                    onPageChange={handlePageChange}
                  />
                </>
              )}
            </>
          )}
        </Stack>
      </Stack>

      <FormModalPatient
        isOpen={isOpenModalCreatePatient}
        onClose={onCloseModalCreatePatient}
        setInputUser={setInputUser}
        inputUser={inputUser}
        isUpdate={isUpdate}
        setIsUpdate={setIsUpdate}
        setIsReload={setIsReload}
        isReload={isReload}
        updatePatients={AllPatients}
      />
    </>
  );
};
