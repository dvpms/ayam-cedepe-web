'use client';

import { createContext, useContext } from 'react';

const IntroLogoFlyingContext = createContext(false);

export const IntroLogoFlyingProvider = IntroLogoFlyingContext.Provider;

export function useIsIntroLogoFlying() {
  return useContext(IntroLogoFlyingContext);
}
