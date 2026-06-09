import { renderHook } from '@testing-library/react-native';
import { useQuery } from '@powersync/react';
import { useFlag, useFlagOverridesStore, DEFAULT_FLAGS } from '../../flags';

// Mock @powersync/react
jest.mock('@powersync/react', () => ({
  useQuery: jest.fn(),
}));

describe('Feature Flags & Config System', () => {
  beforeEach(() => {
    // Clear all local dev overrides before each test
    useFlagOverridesStore.getState().clearAllOverrides();
    jest.clearAllMocks();
  });

  it('should resolve to the default value when no DB value or override exists', () => {
    // Mock useQuery to return empty array (no DB flag set)
    (useQuery as jest.Mock).mockReturnValue({ data: [], isLoading: false });

    const { result } = renderHook(() => useFlag('enableBetaFeature'));
    expect(result.current).toBe(DEFAULT_FLAGS.enableBetaFeature.defaultValue); // false
  });

  it('should resolve to the SQLite DB value when it exists and there is no override', () => {
    // Mock useQuery to return a DB value for welcomeMessage
    (useQuery as jest.Mock).mockReturnValue({
      data: [{ id: 'welcomeMessage', value: '"Hello from SQLite!"' }],
      isLoading: false,
    });

    const { result } = renderHook(() => useFlag('welcomeMessage'));
    expect(result.current).toBe('Hello from SQLite!');
  });

  it('should resolve to the local MMKV override, overriding both DB and defaults', () => {
    // Mock useQuery to return a DB value for enableBetaFeature
    (useQuery as jest.Mock).mockReturnValue({
      data: [{ id: 'enableBetaFeature', value: 'false' }],
      isLoading: false,
    });

    // Set local MMKV override
    useFlagOverridesStore.getState().setOverride('enableBetaFeature', true);

    const { result } = renderHook(() => useFlag('enableBetaFeature'));
    expect(result.current).toBe(true); // Override wins
  });

  it('should support numeric feature flags', () => {
    (useQuery as jest.Mock).mockReturnValue({ data: [], isLoading: false });

    // Verify default value
    let hook = renderHook(() => useFlag('syncIntervalMs'));
    expect(hook.result.current).toBe(5000);

    // Verify override
    useFlagOverridesStore.getState().setOverride('syncIntervalMs', 1000);
    hook = renderHook(() => useFlag('syncIntervalMs'));
    expect(hook.result.current).toBe(1000);
  });

  it('should support string feature flags', () => {
    (useQuery as jest.Mock).mockReturnValue({ data: [], isLoading: false });

    // Verify default value
    let hook = renderHook(() => useFlag('welcomeMessage'));
    expect(hook.result.current).toBe('Welcome to the local-first starter!');

    // Verify override
    useFlagOverridesStore.getState().setOverride('welcomeMessage', 'Dev Welcome!');
    hook = renderHook(() => useFlag('welcomeMessage'));
    expect(hook.result.current).toBe('Dev Welcome!');
  });
});
