/**
 * Jest Setup File — Expo Local-First Starter Kit
 *
 * This file runs AFTER the jest test framework is installed in the environment
 * (i.e. after `setupFilesAfterFramework` in jest.config.js).
 *
 * It mocks native modules that cannot run in a Node.js environment,
 * sets up global utilities, and configures libraries used across all tests.
 */

// ─────────────────────────────────────────────────────────────────────────────
// 1. Silence specific console noise during testing
//    (Remove specific entries here if you need them for debugging)
// ─────────────────────────────────────────────────────────────────────────────
const SUPPRESSED_WARNINGS = [
  'Warning: ReactDOM.render is no longer supported',
  'Warning: An update to',
  'act(...) is not supported in production builds of React',
];

const originalConsoleError = console.error;
console.error = (...args) => {
  if (SUPPRESSED_WARNINGS.some((w) => String(args[0]).includes(w))) return;
  originalConsoleError(...args);
};

// ─────────────────────────────────────────────────────────────────────────────
// 2. React Native core module mocks
// ─────────────────────────────────────────────────────────────────────────────

// AsyncStorage — most common mock needed in RN tests
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

// Animated — use actual Animated library but stub out native driver
jest.mock('react-native/Libraries/Animated/NativeAnimatedHelper', () => ({}), { virtual: true });

// ─────────────────────────────────────────────────────────────────────────────
// 3. Expo module mocks
// ─────────────────────────────────────────────────────────────────────────────

// expo-localization — return predictable locale for tests
jest.mock('expo-localization', () => ({
  getLocales: jest.fn(() => [
    {
      languageCode: 'en',
      countryCode: 'US',
      languageTag: 'en-US',
      isRTL: false,
      digitGroupingSeparator: ',',
      decimalSeparator: '.',
      measurementSystem: 'us',
      textDirection: 'ltr',
    },
  ]),
  locale: 'en-US',
  locales: ['en-US'],
  timezone: 'America/New_York',
  isoCurrencyCodes: ['USD'],
  region: 'US',
  isRTL: false,
}));

// expo-constants
jest.mock('expo-constants', () => ({
  default: {
    expoConfig: {
      name: 'Expo Local-First Starter',
      slug: 'expo-local-first-starter-kit',
      version: '1.0.0',
      extra: {
        supabaseUrl: 'http://localhost:54321',
        supabaseAnonKey: 'test-anon-key',
        powersyncUrl: 'https://test.powersync.journeyapps.com',
      },
    },
    manifest: {},
    sessionId: 'test-session-id',
    statusBarHeight: 0,
  },
  ExecutionEnvironment: {
    Bare: 'bare',
    StoreClient: 'storeClient',
    Standalone: 'standalone',
  },
}));

// expo-notifications — stub notification APIs
jest.mock('expo-notifications', () => ({
  getPermissionsAsync: jest.fn().mockResolvedValue({ status: 'granted' }),
  requestPermissionsAsync: jest.fn().mockResolvedValue({ status: 'granted' }),
  getExpoPushTokenAsync: jest.fn().mockResolvedValue({ data: 'ExponentPushToken[test]' }),
  scheduleNotificationAsync: jest.fn().mockResolvedValue('notification-id'),
  cancelScheduledNotificationAsync: jest.fn().mockResolvedValue(undefined),
  cancelAllScheduledNotificationsAsync: jest.fn().mockResolvedValue(undefined),
  setNotificationHandler: jest.fn(),
  addNotificationReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  addNotificationResponseReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  AndroidImportance: { MAX: 5, HIGH: 4, DEFAULT: 3, LOW: 2, MIN: 1 },
  IosAuthorizationStatus: { AUTHORIZED: 2, DENIED: 1, NOT_DETERMINED: 0 },
}));

// expo-secure-store — in-memory store for tests
const mockSecureStore = new Map();
jest.mock('expo-secure-store', () => ({
  setItemAsync: jest.fn((key, value) => {
    mockSecureStore.set(key, value);
    return Promise.resolve();
  }),
  getItemAsync: jest.fn((key) => Promise.resolve(mockSecureStore.get(key) ?? null)),
  deleteItemAsync: jest.fn((key) => {
    mockSecureStore.delete(key);
    return Promise.resolve();
  }),
}));

// expo-file-system
jest.mock('expo-file-system', () => ({
  documentDirectory: 'file:///test/documents/',
  cacheDirectory: 'file:///test/cache/',
  downloadAsync: jest.fn().mockResolvedValue({ status: 200 }),
  getInfoAsync: jest.fn().mockResolvedValue({ exists: false }),
  readAsStringAsync: jest.fn().mockResolvedValue(''),
  writeAsStringAsync: jest.fn().mockResolvedValue(undefined),
  deleteAsync: jest.fn().mockResolvedValue(undefined),
  makeDirectoryAsync: jest.fn().mockResolvedValue(undefined),
  readDirectoryAsync: jest.fn().mockResolvedValue([]),
}));

// expo-image-picker
jest.mock('expo-image-picker', () => ({
  launchImageLibraryAsync: jest.fn().mockResolvedValue({ canceled: true, assets: [] }),
  launchCameraAsync: jest.fn().mockResolvedValue({ canceled: true, assets: [] }),
  requestMediaLibraryPermissionsAsync: jest.fn().mockResolvedValue({ status: 'granted' }),
  requestCameraPermissionsAsync: jest.fn().mockResolvedValue({ status: 'granted' }),
  MediaTypeOptions: { Images: 'Images', Videos: 'Videos', All: 'All' },
}));

// expo-haptics
jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn().mockResolvedValue(undefined),
  notificationAsync: jest.fn().mockResolvedValue(undefined),
  selectionAsync: jest.fn().mockResolvedValue(undefined),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy' },
  NotificationFeedbackType: { Success: 'success', Warning: 'warning', Error: 'error' },
}));

// expo-av (Audio / Video)
jest.mock(
  'expo-av',
  () => ({
    Audio: {
      requestPermissionsAsync: jest.fn().mockResolvedValue({ status: 'granted' }),
      setAudioModeAsync: jest.fn().mockResolvedValue(undefined),
      Sound: {
        createAsync: jest
          .fn()
          .mockResolvedValue({ sound: { playAsync: jest.fn(), unloadAsync: jest.fn() } }),
      },
    },
    Video: 'Video',
  }),
  { virtual: true }
);

// ─────────────────────────────────────────────────────────────────────────────
// 4. Navigation mocks
// ─────────────────────────────────────────────────────────────────────────────
jest.mock('@react-navigation/native', () => {
  const actual = jest.requireActual('@react-navigation/native');
  return {
    ...actual,
    useNavigation: () => ({
      navigate: jest.fn(),
      goBack: jest.fn(),
      push: jest.fn(),
      replace: jest.fn(),
      reset: jest.fn(),
      setOptions: jest.fn(),
      addListener: jest.fn(() => jest.fn()),
      canGoBack: jest.fn(() => false),
      dispatch: jest.fn(),
    }),
    useRoute: () => ({
      params: {},
      name: 'TestScreen',
      key: 'TestScreen-key',
    }),
    useFocusEffect: jest.fn((cb) => cb()),
    useIsFocused: jest.fn(() => true),
  };
});

// ─────────────────────────────────────────────────────────────────────────────
// 5. i18next / react-i18next mocks
// ─────────────────────────────────────────────────────────────────────────────
jest.mock('react-i18next', () => ({
  useTranslation: (namespace) => ({
    t: (key, opts) => {
      // Return key with namespace prefix so assertions can be specific
      const ns = namespace ?? 'common';
      const fullKey = `${ns}:${key}`;
      if (opts?.defaultValue) return opts.defaultValue;
      return fullKey;
    },
    i18n: {
      language: 'en',
      changeLanguage: jest.fn().mockResolvedValue(undefined),
      exists: jest.fn().mockReturnValue(true),
      t: jest.fn((key) => key),
    },
  }),
  Trans: ({ children }) => children,
  initReactI18next: { type: '3rdParty', init: jest.fn() },
  I18nextProvider: ({ children }) => children,
}));

jest.mock('i18next', () => ({
  use: jest.fn().mockReturnThis(),
  init: jest.fn().mockResolvedValue(undefined),
  t: jest.fn((key) => key),
  language: 'en',
  changeLanguage: jest.fn().mockResolvedValue(undefined),
  exists: jest.fn().mockReturnValue(true),
  on: jest.fn(),
  off: jest.fn(),
  isInitialized: true,
}));

// ─────────────────────────────────────────────────────────────────────────────
// 6. Supabase mock
// ─────────────────────────────────────────────────────────────────────────────
jest.mock('@supabase/supabase-js', () => {
  const mockUser = {
    id: 'test-user-id',
    email: 'test@example.com',
    created_at: '2024-01-01T00:00:00.000Z',
  };

  const mockSession = {
    access_token: 'test-access-token',
    refresh_token: 'test-refresh-token',
    user: mockUser,
    expires_at: Date.now() / 1000 + 3600,
  };

  const mockQueryBuilder = {
    select: jest.fn().mockReturnThis(),
    insert: jest.fn().mockReturnThis(),
    update: jest.fn().mockReturnThis(),
    upsert: jest.fn().mockReturnThis(),
    delete: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    neq: jest.fn().mockReturnThis(),
    gt: jest.fn().mockReturnThis(),
    gte: jest.fn().mockReturnThis(),
    lt: jest.fn().mockReturnThis(),
    lte: jest.fn().mockReturnThis(),
    in: jest.fn().mockReturnThis(),
    is: jest.fn().mockReturnThis(),
    filter: jest.fn().mockReturnThis(),
    order: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    range: jest.fn().mockReturnThis(),
    single: jest.fn().mockResolvedValue({ data: null, error: null }),
    maybeSingle: jest.fn().mockResolvedValue({ data: null, error: null }),
    then: jest.fn().mockResolvedValue({ data: [], error: null }),
  };

  return {
    createClient: jest.fn(() => ({
      auth: {
        getSession: jest.fn().mockResolvedValue({ data: { session: mockSession }, error: null }),
        getUser: jest.fn().mockResolvedValue({ data: { user: mockUser }, error: null }),
        signInWithPassword: jest
          .fn()
          .mockResolvedValue({ data: { session: mockSession, user: mockUser }, error: null }),
        signInWithOAuth: jest.fn().mockResolvedValue({ data: {}, error: null }),
        signOut: jest.fn().mockResolvedValue({ error: null }),
        onAuthStateChange: jest.fn(() => ({ data: { subscription: { unsubscribe: jest.fn() } } })),
        refreshSession: jest
          .fn()
          .mockResolvedValue({ data: { session: mockSession }, error: null }),
      },
      from: jest.fn(() => mockQueryBuilder),
      rpc: jest.fn().mockResolvedValue({ data: null, error: null }),
      storage: {
        from: jest.fn(() => ({
          upload: jest.fn().mockResolvedValue({ data: { path: 'test/path' }, error: null }),
          download: jest.fn().mockResolvedValue({ data: new Blob(), error: null }),
          getPublicUrl: jest.fn(() => ({
            data: { publicUrl: 'https://test.storage.com/test.jpg' },
          })),
          remove: jest.fn().mockResolvedValue({ data: [], error: null }),
          list: jest.fn().mockResolvedValue({ data: [], error: null }),
        })),
      },
      functions: {
        invoke: jest.fn().mockResolvedValue({ data: null, error: null }),
      },
      realtime: {
        channel: jest.fn(() => ({
          on: jest.fn().mockReturnThis(),
          subscribe: jest.fn(),
          unsubscribe: jest.fn(),
        })),
      },
    })),
  };
});

// ─────────────────────────────────────────────────────────────────────────────
// 7. PowerSync mock
// ─────────────────────────────────────────────────────────────────────────────
jest.mock('@powersync/react-native', () => ({
  PowerSyncDatabase: jest.fn().mockImplementation(() => ({
    init: jest.fn().mockResolvedValue(undefined),
    connect: jest.fn().mockResolvedValue(undefined),
    disconnect: jest.fn().mockResolvedValue(undefined),
    execute: jest.fn().mockResolvedValue({ rows: { _array: [], length: 0 } }),
    getAll: jest.fn().mockResolvedValue([]),
    getOptional: jest.fn().mockResolvedValue(null),
    get: jest.fn().mockResolvedValue(null),
    writeTransaction: jest.fn().mockResolvedValue(undefined),
    readTransaction: jest.fn().mockResolvedValue(undefined),
    onChange: jest.fn(() => ({ unsubscribe: jest.fn() })),
    watch: jest.fn().mockReturnValue({ next: jest.fn(), return: jest.fn() }),
    status: { connected: false, lastSyncedAt: null },
    closed: false,
  })),
  usePowerSync: jest.fn(() => ({
    execute: jest.fn().mockResolvedValue({ rows: { _array: [] } }),
    getAll: jest.fn().mockResolvedValue([]),
    status: { connected: false },
  })),
  PowerSyncContext: {
    Provider: ({ children }) => children,
    Consumer: ({ children }) => children(null),
  },
  Schema: jest.fn(),
  Table: jest.fn(),
  column: {
    text: jest.fn(),
    integer: jest.fn(),
    real: jest.fn(),
  },
}));

// ─────────────────────────────────────────────────────────────────────────────
// 8. React Native Reanimated
// ─────────────────────────────────────────────────────────────────────────────
jest.mock('react-native-reanimated', () => require('react-native-reanimated/mock'));

// ─────────────────────────────────────────────────────────────────────────────
// 9. Gesture Handler
// ─────────────────────────────────────────────────────────────────────────────
jest.mock('react-native-gesture-handler', () => {
  const View = require('react-native').View;
  const TouchableOpacity = require('react-native').TouchableOpacity;
  return {
    Swipeable: View,
    DrawerLayout: View,
    State: {},
    ScrollView: require('react-native').ScrollView,
    Slider: View,
    Switch: require('react-native').Switch,
    TextInput: require('react-native').TextInput,
    ToolbarAndroid: View,
    ViewPagerAndroid: View,
    DrawerLayoutAndroid: View,
    WebView: View,
    NativeViewGestureHandler: View,
    TapGestureHandler: View,
    FlingGestureHandler: View,
    ForceTouchGestureHandler: View,
    LongPressGestureHandler: View,
    PanGestureHandler: View,
    PinchGestureHandler: View,
    RotationGestureHandler: View,
    RawButton: View,
    BaseButton: View,
    RectButton: View,
    BorderlessButton: View,
    FlatList: require('react-native').FlatList,
    gestureHandlerRootHOC: jest.fn((component) => component),
    GestureHandlerRootView: View,
    TouchableOpacity,
    TouchableHighlight: TouchableOpacity,
    TouchableNativeFeedback: TouchableOpacity,
    TouchableWithoutFeedback: View,
    Direction: {},
    Directions: {},
    GestureDetector: ({ children }) => children,
    Gesture: new Proxy(
      {},
      {
        get: (target, name) => {
          if (name === 'then') return undefined;
          return jest.fn().mockReturnValue(
            new Proxy(
              {},
              {
                get: (target2, name2) => {
                  if (name2 === 'then') return undefined;
                  return jest.fn().mockReturnThis();
                },
              }
            )
          );
        },
      }
    ),
  };
});

// ─────────────────────────────────────────────────────────────────────────────
// 10. Bottom Sheet mock
// ─────────────────────────────────────────────────────────────────────────────
jest.mock(
  '@gorhom/bottom-sheet',
  () => {
    const View = require('react-native').View;
    const BottomSheet = jest.fn(({ children }) => children);
    BottomSheet.displayName = 'BottomSheet';
    return {
      __esModule: true,
      default: BottomSheet,
      BottomSheetModal: BottomSheet,
      BottomSheetView: View,
      BottomSheetScrollView: require('react-native').ScrollView,
      BottomSheetFlatList: require('react-native').FlatList,
      BottomSheetTextInput: require('react-native').TextInput,
      BottomSheetModalProvider: ({ children }) => children,
      useBottomSheet: jest.fn(() => ({
        expand: jest.fn(),
        collapse: jest.fn(),
        close: jest.fn(),
        snapToIndex: jest.fn(),
        snapToPosition: jest.fn(),
        forceClose: jest.fn(),
        animatedIndex: { value: -1 },
        animatedPosition: { value: 0 },
      })),
      useBottomSheetModal: jest.fn(() => ({
        present: jest.fn(),
        dismiss: jest.fn(),
        dismissAll: jest.fn(),
      })),
    };
  },
  { virtual: true }
);

// expo-vector-icons
function mockCreateVectorIcon() {
  const React = require('react');
  const View = require('react-native').View;
  const mockIcon = React.forwardRef((props, ref) => React.createElement(View, { ...props, ref }));
  const glyphMapProxy = new Proxy(
    {},
    {
      get: () => 1,
      has: () => true,
      getOwnPropertyDescriptor: () => ({
        configurable: true,
        enumerable: true,
        value: 1,
        writable: true,
      }),
    }
  );
  mockIcon.glyphMap = glyphMapProxy;
  return mockIcon;
}
jest.mock('@expo/vector-icons', () => {
  const mockIcon = mockCreateVectorIcon();
  return {
    Feather: mockIcon,
    Ionicons: mockIcon,
    FontAwesome: mockIcon,
    MaterialIcons: mockIcon,
    MaterialCommunityIcons: mockIcon,
    AntDesign: mockIcon,
  };
});
// Per-family subpath imports (used for bundle-size optimization) resolve to a
// default export, so mock them individually too.
jest.mock('@expo/vector-icons/Feather', () => {
  const mockIcon = mockCreateVectorIcon();
  return { __esModule: true, default: mockIcon };
});

// ─────────────────────────────────────────────────────────────────────────────
// 11. PowerSync OP-SQLite mocks
// ─────────────────────────────────────────────────────────────────────────────
jest.mock(
  '@powersync/op-sqlite',
  () => ({
    OPSqliteOpenFactory: jest.fn().mockImplementation(() => ({
      open: jest.fn(),
    })),
  }),
  { virtual: true }
);

jest.mock('@op-engineering/op-sqlite', () => ({}), { virtual: true });

// ─────────────────────────────────────────────────────────────────────────────
// 12. Environment variables for tests
// ─────────────────────────────────────────────────────────────────────────────
process.env.EXPO_PUBLIC_SUPABASE_URL = 'http://localhost:54321';
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'test-anon-key';
process.env.EXPO_PUBLIC_POWERSYNC_URL = 'https://test.powersync.journeyapps.com';
process.env.EXPO_PUBLIC_APP_NAME = 'MobileAMM-Test';
process.env.EXPO_PUBLIC_APP_VARIANT = 'test';
