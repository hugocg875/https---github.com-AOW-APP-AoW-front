// src/hooks/PwaInstallContext.js
import React, { createContext, useContext } from 'react';
import { usePwaInstall as usePwaInstallOriginal } from './usePwaInstall';

const PwaInstallContext = createContext(null);

export const PwaInstallProvider = ({ children }) => {
  const pwaState = usePwaInstallOriginal();
  return (
    <PwaInstallContext.Provider value={pwaState}>
      {children}
    </PwaInstallContext.Provider>
  );
};

export const usePwaInstall = () => useContext(PwaInstallContext);
