import { useEffect, useState } from 'react';
import type { Href } from 'expo-router';
import restoreSession from '@/utils/restoreSession';
import { getHomeRoute } from '@/utils/permissions';

/** Restores a saved session and decides the first route: role home or login. */
const useInitialRouting = () => {
  const [targetPath, setTargetPath] = useState<Href | null>(null);

  useEffect(() => {
    restoreSession().then((user) => {
      setTargetPath(user ? getHomeRoute(user) : '/(auth)/login');
    });
  }, []);

  return { targetPath };
};

export default useInitialRouting;
