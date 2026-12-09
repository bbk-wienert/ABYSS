import { createContext, useContext } from 'react';
import type { ContentRegistry } from '@/shared/content';

/**
 * The validated content registry of the app (`bootstrapContent`, TA 17.8).
 * Provided once by the app shell; screens read class, weapon and ability data
 * from here (display only, never game values computed by the UI).
 */
export const ContentContext = createContext<ContentRegistry | null>(null);

export function useContent(): ContentRegistry {
  const registry = useContext(ContentContext);
  if (registry === null) {
    throw new Error('useContent needs a <ContentContext value={registry}> above it');
  }
  return registry;
}
