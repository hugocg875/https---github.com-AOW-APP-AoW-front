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
import { loginUser, reset } from '../redux/reducers/AuthReducer';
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

  // ⛏️ Eliminado useState mal declarado (causaba “setNeedReload is not a function”)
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

  // [AoW][LOGIN][BOOT]
  try {
    console.groupCollapsed('[AoW][LOGIN][BOOT]');
    console.log('path    =', window.location?.pathname);
    console.log('token   =', (() => { try { const t = localStorage.getItem('token'); return t ? '***' + t.slice(-6) : '(none)'; } catch { return '(err)'; } })());
    console.groupEnd();
  } catch {}

  // Limpia el estado global al cargar
  useEffect(() => {
    dispatch(reset());
  }, [dispatch]);

  // Redirección y cambio de idioma al loguear
  useEffect(() => {
    // [AoW][LOGIN][EFFECT] — cambios en user/isSuccess
    try {
      console.log('[AoW][LOGIN][EFFECT] user?', !!user, 'isSuccess=', isSuccess, 'isLoading=', isLoading);
    } catch {}

    if (user) {
      if (user.language) {
        import('../i18n').then(({ default: i18n }) => {
          i18n.changeLanguage(user.language);
        });
      }
      navigate('/home');
    }
  }, [user, isSuccess, isLoading, navigate]);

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

    // [AoW][LOGIN][SUBMIT] entrada
    try {
      const maskedEmail = typeof email === 'string' ? email.replace(/(^.).+(@.+$)/, '$1***$2') : '(n/a)';
      console.groupCollapsed('[AoW][LOGIN][SUBMIT] start');
      console.log('email     =', maskedEmail);
      console.log('pwd.len   =', typeof password === 'string' ? password.length : '(n/a)');
      console.log('token(pre)=', (() => { try { const t = localStorage.getItem('token'); return t ? '***' + t.slice(-6) : '(none)'; } catch { return '(err)'; } })());
      console.groupEnd();
    } catch {}

    if (!email || !password) {
      setClickOnLogin(true);
      return errorToast(toast, t('required fields'));
    }

    const checkingEmail = checkEmail(email);
    if (!checkingEmail)
      return errorToast(toast, t('Incorrect email'), t('valid email'));

    // ⬇️ IMPORTANTE: esperar a que termine el thunk
    const result = await dispatch(loginUser({ email, password }));

    // [AoW][LOGIN][SUBMIT] salida
    try {
      const hasUser = !!(result?.user || result?.data?.user);
      const tNow = (() => { try { const t = localStorage.getItem('token'); return t ? '***' + t.slice(-6) : '(none)'; } catch { return '(err)'; } })();
      console.log('[AoW][LOGIN][SUBMIT] done → user?', hasUser, 'token(now)=', tNow);
    } catch {}
  };

  // Manejo de error de login
  useEffect(() => {
    const noSessionLocal = !user && !isLoading;

    if (noSesion && isError) {
      const msg = (typeof message === 'string' && message.trim().length > 0)
        ? message
        : t('Incorrect email or password');

      errorToast(toast, msg);
      dispatch(reset());
      setInputLogin(prev => ({ ...prev, password: '' }));
    }

    if (user && isSuccess) {
      navigate('/home');
    }
  }, [user, isLoading, isError, isSuccess, message, navigate, toast, dispatch, t]);

  return (
    <>
      {isLoading && !isSuccess ? (
        <Center h={'100vh'}>
          <Spinner
            thickness='4px'
            speed='0.65s'
            emptyColor='gray.200'
            color='teal.300'
            size='xl'
          />
        </Center>
      ) : (
        <Flex h="100vh" w="100vw">
          <Box
            as="section"
            w="100%"
            h="100%"
            m={0}
            p={{ base: 6, md: 10 }}
            bg="white"
            borderRadius="0"
            boxShadow="none"
            display="flex"
            alignItems="center"
            justifyContent="center"
            overflowY="auto"
          >
            <form noValidate onSubmit={onSubmitLogin} style={{ width: '100%' }}>
              {/* Contenedor del formulario con ancho máximo cómodo */}
              <Stack spacing={6} w="100%" maxW="320px" mx="auto">
                <Center>
                  <Image
                    src='/images/animated_logo.gif'
                    alt='Animated logo'
                    w={'250px'}
                    objectFit='contain'
                  />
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
                        type="button"
                        variant={'ghost'}
                        onClick={() => setShowPassword(prev => !prev)}
                        aria-label={showPassword ? t('Hide password') : t('Show password')}
                      >
                        {showPassword ? <ViewIcon /> : <ViewOffIcon />}
                      </Button>
                    </InputRightElement>
                  </InputGroup>
                </FormControl>

                <Stack spacing='2' pt={2}>
                  <Button
                    type='submit'
                    fontSize={'xl'}
                    bg={'#329C8D'}
                    color={'white'}
                    ref={buttonRef}
                    w="100%"
                  >
                    {t('Login')}
                  </Button>
                  <Button
                    type='button'
                    variant='text'
                    color={'#329C8D'}
                    size='md'
                    transition={'0.5s'}
                    _hover={{ transform: 'scale(105%)' }}
                    onClick={onOpen}
                    w="100%"
                  >
                    {t('Forgotten password?')}
                  </Button>
                </Stack>
              </Stack>
            </form>
          </Box>
        </Flex>
      )}
      <ForgotPasswordModal isOpen={isOpen} onClose={handleCloseModal} />
    </>
  );
};
