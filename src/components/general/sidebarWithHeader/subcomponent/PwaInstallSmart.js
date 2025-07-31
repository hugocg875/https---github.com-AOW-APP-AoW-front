import {
  Box,
  CloseButton,
  Divider,
  Flex,
  Image,
  Spacer,
  useMediaQuery,
} from '@chakra-ui/react';
import { FinalItem } from './FinalItem';
import { NavItemSup } from './NavItemSup';
import { PwaInstallButton } from './PwaInstallButton';
import { HowToInstallAppModal } from './HowToInstallAppModal';
import Bowser from "bowser";

export const SidebarContent = ({ onClose, ...rest }) => {
  const [isLargerThanSm] = useMediaQuery('(max-width: 480px)');
  const [isLargerThanMd] = useMediaQuery('(max-width: 768px)');
  const [isLargerThanXl] = useMediaQuery('(max-width: 1200px)');

  let isOpera = false;
  let isSafari = false;
  let browserName = "";
  if (typeof window !== "undefined") {
    const browser = Bowser.getParser(window.navigator.userAgent);
    browserName = browser.getBrowserName() || "";
    const lowerBrowser = browserName.toLowerCase();
    isOpera = lowerBrowser.includes("opera") || window.navigator.userAgent.includes("OPR/");
    // Mejor detección de Safari
    isSafari =
      (lowerBrowser.includes("safari") && !lowerBrowser.includes("chrome")) ||
      (!!window.navigator.vendor && window.navigator.vendor.includes("Apple")) ||
      /Mobile\/.*Safari/.test(window.navigator.userAgent);
  }

  return (
    <Box
      transition="3s ease"
      bg="gray.600"
      color="white"
      borderRight="1px"
      borderRightColor="gray.200"
      w={{ base: 'xs', xl: 60 }}
      pos="fixed"
      h="full"
      {...rest}
    >
      <Flex flexDirection="column" h="full">
        {(isLargerThanSm || isLargerThanMd || isLargerThanXl) && (
          <Flex alignItems="center" p={5} pb={0} justifyContent="end">
            <CloseButton
              display={{ base: 'flex', xl: 'none' }}
              onClick={onClose}
            />
          </Flex>
        )}

        {/* Logo */}
        <Flex justifyContent="center" p={5}>
          <Image src="/logoWhite.png" alt="Logo" />
        </Flex>

        {/* Navigation items */}
        <NavItemSup onClose={onClose} />

        {/* Dynamic PWA button o ayuda, con separación visual extra */}
        <Box mt={4} mb={2} px={3}>
          {isOpera || isSafari
            ? <HowToInstallAppModal />
            : <PwaInstallButton />}
        </Box>

        <Spacer />
        <Divider />
        <FinalItem />
      </Flex>
    </Box>
  );
};
