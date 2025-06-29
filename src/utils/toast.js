import { createStandaloneToast } from '@chakra-ui/react';

const { toast: standaloneToast } = createStandaloneToast();

const buildArgs = (maybeToast, title, message, duration) => {
        const isFn = typeof maybeToast === 'function';
        return {
                toast: isFn ? maybeToast : standaloneToast,
                title: isFn ? title : maybeToast,
                message: isFn ? message : title,
                duration: isFn ? duration : message,
        };
};

export const okToast = (maybeToast, title, message, duration = 3000) => {
        const { toast, title: t, message: m, duration: d } = buildArgs(
                maybeToast,
                title,
                message,
                duration,
        );
        toast({
                title: t,
                description: m,
                status: 'success',
                duration: d ?? 3000,
                isClosable: true,
                position: 'top-right',
        });
};

export const errorToast = (maybeToast, title, message, duration = 3000) => {
        const { toast, title: t, message: m, duration: d } = buildArgs(
                maybeToast,
                title,
                message,
                duration,
        );
        toast({
                title: t,
                description: m,
                status: 'error',
                duration: d ?? 3000,
                isClosable: true,
                position: 'top-right',
        });
};