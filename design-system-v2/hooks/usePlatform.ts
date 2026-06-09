/**
 * usePlatform - Platform Detection and Information Hook
 */

import { Platform } from 'react-native';

export const usePlatform = () => {
  const platform = Platform.OS;
  const isIOS = platform === 'ios';
  const isAndroid = platform === 'android';
  const isWeb = platform === 'web';

  return {
    platform,
    OS: platform,
    isIOS,
    isAndroid,
    isWeb,
    isNative: !isWeb,
    isPad: isIOS ? Boolean((Platform as typeof Platform & { isPad?: boolean }).isPad) : false,
    isTV: Platform.isTV,
    select: Platform.select,
  };
};

export default usePlatform;
