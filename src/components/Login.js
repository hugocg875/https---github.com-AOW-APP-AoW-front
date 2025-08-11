import {
  Box,
  Button,
  Center,
  Flex,
  FormControl,
  FormLabel,
  Image,
  Input,
  Spinner,
  Stack,
  useToast,
  useDisclosure,
  InputGroup,
  InputRightElement,
} from '@chakra-ui/react';
import { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { getMe, loginUser, reset } from '../redux/reducers/AuthReducer';
import { errorToast } from '../utils/toast';
import { checkEmail } from '../utils/CheckingData';
import { useNavigate } from 'react-router-dom';
import { ForgotPasswordModal } from './password/ForgotPasswordModal';
import { useTranslation } from 'react-i18next';
import { ViewIcon, ViewOffIcon } from '@chakra-ui/icons';

const initialLogin = {
  email: '',
  password: '',
};

export const Login = () => {
  const { user, isError, message, isSuccess, isLoading } = useSelector(
    state => state.auth,
  );

  const [needReload, setNeedReload] = useState(true);
  const { t } = useTranslation();
  const noSesion = isError && (user === null || user === undefined);
  const [inputLogin, setInputLogin] = useState(initialLogin);
  const [clickOnLogin, setClickOnLogin] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { isOpen, onOpen, onClose: onCloseModal } = useDisclosure();
  const buttonRef = useRef(null);
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const toast = useToast();

  // Limpia el estado global al cargar
  useEffect(() => {
    dispatch(reset());
  }, [dispatch]);

  // Intenta recuperar sesión si no hay éxito/error todavía
  useEffect(() => {
    if (needReload && !isSuccess && !isError) {
      setNeedReload(false);
      dispatch(getMe());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needReload, isLoading, isSuccess]);

  // Redirección y cambio de idioma al loguear
  useEffect(() => {
    if (isSuccess && user) {
      if (user.language) {
        import('../i18n').then(({ default: i18n }) => {
          i18n.changeLanguage(user.language);
        });
      }
      navigate('/home');
    }
  }, [isSuccess, user, navigate]);

  const handleCloseModal = () => {
    setInputLogin(prevState => ({
      ...prevState,
      password: '',
    }));
    onCloseModal();
  };

  const handleChangeLogin = e => {
    const { name, value } = e.target;
    setInputLogin({ ...inputLogin, [name]: value });
  };

  const onSubmitLogin = async (e) => {
    e?.preventDefault?.();
    const { email, password } = inputLogin;

    if (!email || !password) {
      setClickOnLogin(true);
      return errorToast(toast, t('required fields'));
    }

    const checkingEmail = checkEmail(email);
    if (!checkingEmail)
      return errorToast(toast, t('Incorrect email'), t('valid email'));

    dispatch(loginUser({ email, password }));
  };

  // Manejo de error de login
  useEffect(() => {
    if (noSesion && isError) {
      if (message !== 'Need to be logged in.') {
        errorToast(toast, t('Incorrect email or password'));
        dispatch(reset());
        setInputLogin(prevState => ({
          ...prevState,
          password: '',
        }));
      }
    }
  }, [isError, message, toast, noSesion, t, dispatch]);

  return (
    <>
      {isLoading && !isSuccess ? (
        <Center h={'100vh'}>
          <Spinner
            thickness='4px'
            speed='0.65s'
            emptyColor='gray.200'
            color='teal300'
            size='xl'
          />
        </Center>
      ) : (
        <Flex align={'center'} justify={'center'} h={'100vh'}>
          <Stack spacing='8'>
            <Box
              py={'8'}
              px={'10'}
              bg={{ base: 'transparent', sm: 'bg.surface' }}
              boxShadow={{ base: 'none', sm: 'md' }}
              borderRadius={'xl'}
              bgColor={'white'}
            >
              <form noValidate onSubmit={onSubmitLogin}>
                <Stack spacing='6'>
                  <Stack gap={5}>
                    <Center>
                      <Image src='/logoBlack.png' w={'250px'} />
                    </Center>

                    <FormControl
                      isRequired
                      isInvalid={clickOnLogin && inputLogin.email === ''}
                    >
                      <FormLabel htmlFor='email'>Email</FormLabel>
                      <Input
                        id='email'
                        type='email'
                        name='email'
                        autoComplete='username'
                        errorBorderColor='crimson'
                        value={inputLogin.email ?? ''}
                        onChange={handleChangeLogin}
                      />
                    </FormControl>

                    <FormControl
                      isRequired
                      isInvalid={clickOnLogin && inputLogin.password === ''}
                    >
                      <FormLabel htmlFor='password'>{t('Password')}</FormLabel>
                      <InputGroup>
                        <Input
                          id='password'
                          type={showPassword ? 'text' : 'password'}
                          name='password'
                          autoComplete='current-password'
                          errorBorderColor='crimson'
                          value={inputLogin.password ?? ''}
                          onChange={handleChangeLogin}
                        />
                        <InputRightElement h={'full'}>
                          <Button
                            variant={'ghost'}
                            onClick={() => setShowPassword(prev => !prev)}
                            aria-label={showPassword ? t('Hide password') : t('Show password')}
                          >
                            {showPassword ? <ViewIcon /> : <ViewOffIcon />}
                          </Button>
                        </InputRightElement>
                      </InputGroup>
                    </FormControl>
                  </Stack>

                  <Stack spacing='2'>
                    <Button
                      type='submit'
                      fontSize={'xl'}
                      bg={'#4FD1C5'}
                      color={'white'}
                      ref={buttonRef}
                    >
                      {t('Login')}
                    </Button>
                    <Button
                      variant='text'
                      color={'#4FD1C5'}
                      size='mg'
                      transition={'0.5s'}
                      _hover={{ transform: 'scale(105%)' }}
                      onClick={onOpen}
                    >
                      {t('Forgotten password?')}
                    </Button>
                  </Stack>
                </Stack>
              </form>
            </Box>
          </Stack>
        </Flex>
      )}
      <ForgotPasswordModal isOpen={isOpen} onClose={handleCloseModal} />
    </>
  );
};
