import { 
  Box, 
  Button, 
  Icon, 
  Select, 
  VStack,
  Menu, 
  MenuButton, 
  MenuList, 
  MenuItem,
  Flex, 
  Spacer,
} from '@chakra-ui/react';
import {
  BsBell,
  BsBuildings,
  BsHouse,
  BsPeople,
  BsPerson,
  BsChevronDown,
} from 'react-icons/bs';
import { IoWatch } from 'react-icons/io5';
import { BiSolidCameraHome } from 'react-icons/bi';
import { IoMdWatch } from "react-icons/io";
import { FaExclamationTriangle } from 'react-icons/fa';
import { MdOutlineDevicesOther } from "react-icons/md";
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { getCenter } from '../../../../redux/reducers/SelectCenterReducer';
import { setCurrentPage } from '../../../../redux/reducers/CurrentPage'; 
import { useEffect, useState } from 'react';
import LanguageSwitcher from '../../../LanguageSwitcher';
import { getAllEventsNotRead } from '../../../../services/EventServices';
import { useTranslation } from 'react-i18next';

export const NavItemSup = ({ onClose }) => {
  const { user } = useSelector(state => state.auth);
  const { selectCenter } = useSelector(state => state.selectedCenter);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { t } = useTranslation();

  // Nuevo: usar estado local para los eventos no leídos
  const [unreadEvents, setUnreadEvents] = useState([]);

  useEffect(() => {
    let disposed = false;
    const ctrl = new AbortController();

    const load = async () => {
      const events = await getAllEventsNotRead({ signal: ctrl.signal, silent: true });
      if (!disposed) setUnreadEvents(Array.isArray(events) ? events : []);
    };

    load();
    const id = setInterval(load, 5000);

    return () => {
      disposed = true;
      clearInterval(id);
      ctrl.abort(); // evita “Network Error” por abort
    };
  }, []);

  const hasUnreadEvents = unreadEvents?.some(ev => !ev.read);

  const hadlerNavigate = (path, pageName) => {
    dispatch(setCurrentPage(pageName)); 
    navigate(path);
    onClose();
  };

  const onChangeSelectCenter = e => {
    dispatch(getCenter({ userId: user.userId, centerId: e.target.value }));
    navigate('/home');
  };

  useEffect(() => {
    if (user?.centers?.length === 1) {
      dispatch(
        getCenter({
          userId: user.userId,
          centerId: user.centers[0].centerId,
        }),
      );
    }
  }, [user, dispatch]);

  return (
    <VStack px={5}>
      {user?.isAdmin === false && (
        <Select
          variant="flushed"
          value={selectCenter?.centerId || ''}
          placeholder={t('Select center')}
          onChange={onChangeSelectCenter}
          color={'teal300'}
        >
          {user?.centers?.length === 0 ? (
            <option value="">{t('No centers')}</option>
          ) : (
            user?.centers?.map(center => {
              return (
                <option
                  key={center.centerId}
                  value={center.centerId ?? ""}
                  style={{
                    color: 'black',
                  }}
                >
                  {center.name}
                </option>
              );
            })
          )}
        </Select>
      )}
      <LanguageSwitcher />
      <Spacer></Spacer>
      <Button
        variant={'aowSidebar'}
        onClick={() => hadlerNavigate('/home', t('Home'))}
        w="full"
        px={3}
      >
        <Flex align="center" w="full">
          <Icon mr="4" fontSize="16" as={BsHouse} />
          <Box as="span" flex="1" textAlign="left">
            {t('Home')}
          </Box>
          <Spacer />
          {hasUnreadEvents && (
            <Icon
              as={FaExclamationTriangle}
              color="#E53E3E"
              boxSize={4}
              ml={2}
              title={t('You have unread critical events')}
            />
          )}
        </Flex>
      </Button>

      {(user?.isAdmin || user?.role === 'corporacion') && (
        <Button
          variant="aowSidebar"
          onClick={() => hadlerNavigate('/centers', t('Centers'))} // Actualiza currentPage a 'Centers'
        >
          <Icon mr="4" fontSize="16" as={BsBuildings} />
          <Box as="span" flex="1" textAlign="left">
            {t('Centers')}
          </Box>
        </Button>
      )}

      {(user?.isAdmin || selectCenter) && (
        <>
          {(selectCenter?.role === 'admin' || user?.isAdmin) && (
            <Button
              variant="aowSidebar"
              onClick={() => hadlerNavigate('/users', t('Users'))} // Actualiza currentPage a 'Users'
            >
              <Icon mr="4" fontSize="16" as={BsPerson} />
              <Box as="span" flex="1" textAlign="left">
                {t('Users')}
              </Box>
            </Button>
          )}

          <Button
            variant="aowSidebar"
            onClick={() => hadlerNavigate('/events', t('Events'))} // Actualiza currentPage a 'Events'
          >
            <Icon mr="4" fontSize="16" as={BsBell} />
            <Box as="span" flex="1" textAlign="left">
              {t('Events')}
            </Box>
          </Button>
          <Button
            variant="aowSidebar"
            onClick={() => hadlerNavigate('/patients', t('Patients'))} // Actualiza currentPage a 'Patients'
          >
            <Icon mr="4" fontSize="16" as={BsPeople} />
            <Box as="span" flex="1" textAlign="left">
              {t('Patients')}
            </Box>
          </Button>
          {(user?.isAdmin || selectCenter?.role !== 'user') && (
            <>
            <Menu>
              <MenuButton 
                as={Button} 
                variant="aowSidebar"
                rightIcon={<BsChevronDown />}
                sx={{
                  justifyContent: 'flex-start',
                  width: 'full'
                }}
              >
                <Flex align="center">
                  <Icon mr="4" fontSize="16" as={MdOutlineDevicesOther} />
                    <Box as="span" flex="1" textAlign="left">
                      {t('Devices')}
                    </Box>
                </Flex>
              </MenuButton>    

              <MenuList color={'teal300'} bg={'gray.600'}>
                <MenuItem
                  bg={'gray.600'}
                  _hover={{ bg: 'teal.50' }}
                  onClick={() => hadlerNavigate('/smartwatches', t('Smartwatches'))}
                  icon={<Icon as={IoWatch} boxSize={5} />}
                >
                  {t('Smartwatches')}
                </MenuItem>

                <MenuItem
                  bg={'gray.600'}
                  _hover={{ bg: 'teal.50' }}
                  onClick={() => hadlerNavigate('/cameras', t('Cameras'))}
                  icon={<Icon as={BiSolidCameraHome} boxSize={5} />}
                >
                  {t('Cameras')}
                </MenuItem>

                <MenuItem
                  bg={'gray.600'}
                  _hover={{ bg: 'teal.50' }}
                  onClick={() => hadlerNavigate('/emergencybuttons', t('Emergency Buttons'))}
                  icon={<Icon as={IoMdWatch} boxSize={5} />}
                >
                  {t('Emergency Buttons')} 
                </MenuItem>
              </MenuList>
          </Menu>              
            </>
          )}
        </>
      )}
    </VStack>
  );
};
