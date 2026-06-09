/**
 * @fileoverview Network Status Hook
 * @module hooks/useNetwork
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import NetInfo, { NetInfoStateType, type NetInfoState } from '@react-native-community/netinfo';

export function useNetwork() {
  const [networkState, setNetworkState] = useState<NetInfoState | null>(null);

  const refresh = useCallback(async () => {
    const nextState = await NetInfo.fetch();
    setNetworkState(nextState);
    return nextState;
  }, []);

  useEffect(() => {
    void refresh();

    const unsubscribe = NetInfo.addEventListener((state) => {
      setNetworkState(state);
    });

    return () => unsubscribe();
  }, [refresh]);

  const isConnectionExpensive = useMemo(() => {
    const details = networkState?.details;

    if (!details || typeof details !== 'object') {
      return false;
    }

    return 'isConnectionExpensive' in details ? Boolean(details.isConnectionExpensive) : false;
  }, [networkState?.details]);

  const connectionType: NetInfoStateType = networkState?.type ?? NetInfoStateType.unknown;
  const isConnected = networkState?.isConnected ?? null;
  const isInternetReachable = networkState?.isInternetReachable ?? null;
  const isOnline = isConnected === true && isInternetReachable !== false;
  const isOffline = isConnected === false || isInternetReachable === false;

  return useMemo(
    () => ({
      state: networkState,
      connectionType,
      isConnected,
      isInternetReachable,
      isConnectionExpensive,
      isOnline,
      isOffline,
      refresh,
    }),
    [
      connectionType,
      isConnected,
      isConnectionExpensive,
      isInternetReachable,
      isOffline,
      isOnline,
      networkState,
      refresh,
    ]
  );
}

export default useNetwork;
