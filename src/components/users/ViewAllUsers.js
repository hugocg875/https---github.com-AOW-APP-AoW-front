import {
  Box,
  Center,
  Spinner,
  Stack,
  Text,
  VStack,
  useDisclosure,
  Input,
  Button,
  Wrap,
  WrapItem,
  useBreakpointValue,
  Select,
  useToast,
} from '@chakra-ui/react';
import { CardsUsers } from './subcomponents/CardsUsers';
import { useEffect, useState, useRef, useCallback } from 'react';
import { getAllUsers } from '../../services/UserServices';
import { FormModalUsers } from './modal/FormModalUsers';
import { FormModalViewCenters } from './modal/FormModalViewCenters';
import { FormModalViewPatients } from './modal/FormModalViewPatients';
import { errorToast } from '../../utils/toast';
import { Pagination } from '../general/Pagination';
import { useTranslation } from 'react-i18next';

export const ViewAllUsers = () => {
  const {
    isOpen: isOpenModalUser,
    onOpen: onOpenModalUser,
    onClose: onCloseModalUser,
  } = useDisclosure();
  const { t } = useTranslation();
  const toast = useToast();

  const [isReload, setIsReload] = useState(false);
  const {
    isOpen: isOpenModalViewCenters,
    onOpen: onOpenModalViewCenters,
    onClose: onCloseModalViewCenters,
  } = useDisclosure();
  const {
    isOpen: isOpenModalViewPatients,
    onOpen: onOpenModalViewPatients,
    onClose: onCloseModalViewPatients,
  } = useDisclosure();

  const [isUpdateData, setIsUpdateData] = useState(false);
  const [isReloadCentersByUser, setIsReloadCentersByUser] = useState(false);
  const [isReloadPatientsByUser, setIsReloadPatientsByUser] = useState(false);

  const [users, setUsers] = useState([]);
  const [allUsers, setAllUsers] = useState([]);

  const [dataUserUpdate, setDataUserUpdate] = useState({});
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [step, setStep] = useState(1);
  const [isFinishGetAllPatients, setIsFinishGetAllPatients] = useState(false);
  const [isFinishGetUsers, setIsFinishGetUsers] = useState(false);
  const [userIdSelect, setUserIdSelect] = useState('');
  const [onCloseStatus, setOnCloseStatus] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchType, setSearchType] = useState('all');
  const searchInputRef = useRef(null);
  const [usersPerPage] = useState(10);
  const [selectedRole, setSelectedRole] = useState('all');
  const isMobile = useBreakpointValue({ base: true, md: false });

  // Cargar usuarios
  useEffect(() => {
    const getUsers = async () => {
      try {
        const allUsersData = await getAllUsers();
        setAllUsers(allUsersData);
        setUsers(allUsersData);
        setIsFinishGetUsers(true);
      } catch (error) {
        errorToast(toast, t('Error get users'));
      }
    };

    getUsers();
  }, [isReload, t, toast]);

  // Filtrado por rol y búsqueda
  useEffect(() => {
    let filtered = allUsers;

    if (selectedRole !== 'all') {
      filtered = filtered.filter((user) => user.role === selectedRole);
    }

    if (searchQuery && searchType !== 'all') {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter((user) => {
        if (searchType === 'name') return (user.name?.toLowerCase() || '').includes(q);
        if (searchType === 'email') return (user.email?.toLowerCase() || '').includes(q);
        if (searchType === 'lastname') return (user.lastname?.toLowerCase() || '').includes(q);
        return false;
      });
    }

    setFilteredUsers(filtered);
  }, [searchQuery, searchType, selectedRole, allUsers]);

  // Paginación
  const [currentUsers, setCurrentUsers] = useState([]);

  const handlePageChange = useCallback(
    (startIndex, endIndex) => {
      const newUsers = filteredUsers.slice(startIndex, endIndex);
      setCurrentUsers((prev) =>
        JSON.stringify(prev) !== JSON.stringify(newUsers) ? newUsers : prev
      );
    },
    [filteredUsers]
  );

  useEffect(() => {
    // reset a la primera página cada vez que cambia el filtro
    handlePageChange(0, usersPerPage);
  }, [filteredUsers, handlePageChange, usersPerPage]);

  return (
    <>
      <Stack m={{ base: 5, lg: 10 }}>
        <Stack>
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
            {/* Selector de tipo de filtro */}
            <Box w={{ base: '100%', md: '25%' }}>
              <select
                value={searchType ?? ''}
                onChange={(e) => {
                  if (e.target.value !== 'role') setSearchType(e.target.value);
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
                <option value="lastname">{t('Surnames')}</option>
                <option value="email">{t('Email')}</option>
              </select>
            </Box>

            {/* Campo de búsqueda */}
            <Box w={{ base: '100%', md: '50%' }}>
              <Input
                ref={searchInputRef}
                placeholder={t('Search users')}
                value={searchQuery ?? ''}
                onChange={(e) => setSearchQuery(e.target.value)}
                w="100%"
              />
            </Box>

            {/* Roles */}
            <Stack direction="row" spacing={4} align="center" w="100%">
              {isMobile ? (
                <Select
                  size="sm"
                  value={selectedRole ?? ''}
                  onChange={(e) => setSelectedRole(e.target.value)}
                >
                  {[
                    'all',
                    'corporacion',
                    'familiar',
                    'fisio',
                    'cuidadora',
                    'administrador',
                    'medico',
                    'enfermera',
                    'auxiliar',
                    'limpiadora',
                  ]
                    .filter((role) => {
                      if (
                        (role === 'corporacion' || role === 'administrador') &&
                        !allUsers.find((u) => u.isAdmin)
                      )
                        return false;
                      return true;
                    })
                    .map((role) => (
                      <option key={role} value={role ?? ''}>
                        {role === 'all' ? t('All') : t(role)}
                      </option>
                    ))}
                </Select>
              ) : (
                <Wrap maxW="100%" spacing={2}>
                  {[
                    'all',
                    'corporacion',
                    'familiar',
                    'fisio',
                    'cuidadora',
                    'administrador',
                    'medico',
                    'enfermera',
                    'auxiliar',
                    'limpiadora',
                  ]
                    .filter((role) => {
                      if (
                        (role === 'corporacion' || role === 'administrador') &&
                        !allUsers.find((u) => u.isAdmin)
                      )
                        return false;
                      return true;
                    })
                    .map((role) => {
                      const isSpecial = role === 'familiar' || role === 'corporacion';
                      const isSelected = selectedRole === role;

                      const bgColor = isSpecial ? (isSelected ? undefined : '#2E81CD') : undefined;
                      const color = isSpecial ? 'white' : undefined;
                      const hoverStyles = isSpecial
                        ? isSelected
                          ? { bg: 'teal.600', color: 'white' }
                          : { bg: '#205080', color: 'white' }
                        : undefined;

                      return (
                        <WrapItem key={role}>
                          <Button
                            size="sm"
                            variant={isSelected ? 'solid' : 'outline'}
                            colorScheme={isSelected ? 'teal' : 'gray'}
                            bg={bgColor}
                            color={color}
                            {...(isSpecial && { _hover: hoverStyles })}
                            onClick={() => setSelectedRole(role)}
                            whiteSpace="nowrap"
                          >
                            {role === 'all' ? t('All') : t(role)}
                          </Button>
                        </WrapItem>
                      );
                    })}
                </Wrap>
              )}
              <Button
                size="lg"
                bg="#4FD1C5"
                color="white"
                _hover={{ bg: '#4A5568', color: 'white' }}
                ml="auto"
                onClick={onOpenModalUser}
              >
                {t('Add')}
              </Button>
            </Stack>
          </Stack>

          <VStack>
            {!isFinishGetUsers ? (
              <Center p={5}>
                <Spinner
                  thickness="4px"
                  speed="0.65s"
                  emptyColor="gray.200"
                  color="teal300"
                  size="xl"
                />
              </Center>
            ) : (
              <>
                {users.length === 0 ? (
                  <Center minW={'100%'}>
                    <Text fontSize="2xl">{t('Not users assigned')}</Text>
                  </Center>
                ) : (
                  <>
                    {currentUsers.map((user) => (
                      <Box minW={'100%'} key={user.userId}>
                        <CardsUsers
                          user2={user}
                          isAdmin={user?.isAdmin}
                          setIsReload={setIsReload}
                          isReload={isReload}
                          onOpenFormModal={onOpenModalUser}
                          onOpenFormModalViewCenters={onOpenModalViewCenters}
                          onOpenFormModalViewPatients={onOpenModalViewPatients}
                          setIsUpdateData={setIsUpdateData}
                          setDataUserUpdate={setDataUserUpdate}
                          setStep={setStep}
                          setUserIdSelect={setUserIdSelect}
                        />
                      </Box>
                    ))}
                    <Pagination
                      totalItems={filteredUsers.length}
                      itemsPerPage={usersPerPage}
                      onPageChange={handlePageChange}
                    />
                  </>
                )}
              </>
            )}
          </VStack>
        </Stack>
      </Stack>

      {isOpenModalUser && (
        <FormModalUsers
          isOpen={isOpenModalUser}
          onClose={onCloseModalUser}
          setIsReload={setIsReload}
          isReload={isReload}
          isUpdateData={isUpdateData}
          setIsUpdateData={setIsUpdateData}
          dataUserUpdate={dataUserUpdate}
          setDataUserUpdate={setDataUserUpdate}
          step={step}
          setStep={setStep}
          userIdSelect={userIdSelect}
          isReloadCentersByUser={isReloadCentersByUser}
          setIsReloadCentersByUser={setIsReloadCentersByUser}
          isReloadPatientsByUser={isReloadPatientsByUser}
          setIsReloadPatientsByUser={setIsReloadPatientsByUser}
          setOnCloseStatus={setOnCloseStatus}
          onCloseStatus={onCloseStatus}
        />
      )}

      {isOpenModalViewCenters && (
        <FormModalViewCenters
          isOpen={isOpenModalViewCenters}
          onClose={onCloseModalViewCenters}
          setUserIdSelect={setUserIdSelect}
          isFinishGetAllPatients={isFinishGetAllPatients}
          setIsFinishGetAllPatients={setIsFinishGetAllPatients}
          onOpenModalUser={onOpenModalUser}
          setStep={setStep}
          userIdSelect={userIdSelect}
          isReloadCentersByUser={isReloadCentersByUser}
          setIsReloadCentersByUser={setIsReloadCentersByUser}
          setOnCloseStatus={setOnCloseStatus}
        />
      )}

      {isOpenModalViewPatients && (
        <FormModalViewPatients
          isOpen={isOpenModalViewPatients}
          onClose={onCloseModalViewPatients}
          setUserIdSelect={setUserIdSelect}
          isFinishGetAllPatients={isFinishGetAllPatients}
          setIsFinishGetAllPatients={setIsFinishGetAllPatients}
          onOpenModalUser={onOpenModalUser}
          setStep={setStep}
          userIdSelect={userIdSelect}
          isReloadPatientsByUser={isReloadPatientsByUser}
          setIsReloadPatientsByUser={setIsReloadPatientsByUser}
          setOnCloseStatus={setOnCloseStatus}
        />
      )}
    </>
  );
};
