/**
 * PowerSync Provider Component
 * Handles database initialization AND connection to sync service
 */

import React, { useState, useEffect, useRef } from 'react';
import { View, Text, ActivityIndicator } from 'react-native';
import { PowerSyncContext } from '@powersync/react';
import { PowerSyncDatabase } from '@powersync/react-native';
import { OPSqliteOpenFactory } from '@powersync/op-sqlite';
import { AppSchema } from './schema';
import { SupabaseConnector } from './connector';
import { setConnectorInstance, setPowerSyncInstance } from './powersync';
import { supabase } from '../config/supabase';
import { clearRemovedTableTransactions } from './resetPowerSync';
import { logger } from '../shared/logger';

const log = logger.child('PowerSyncProvider');

interface PowerSyncProviderProps {
  children: React.ReactNode;
}

let dbInstance: PowerSyncDatabase | null = null;

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  return String(error);
}

export function PowerSyncProvider({ children }: PowerSyncProviderProps) {
  const [powerSync, setPowerSync] = useState<PowerSyncDatabase | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const connectorRef = useRef<SupabaseConnector | null>(null);
  const isConnectedRef = useRef(false);
  const syncOperationRef = useRef<Promise<void>>(Promise.resolve());

  // Initialize database
  useEffect(() => {
    let mounted = true;

    async function initialize() {
      try {
        if (!dbInstance) {
          const factory = new OPSqliteOpenFactory({
            dbFilename: 'powersync.db',
          });

          dbInstance = new PowerSyncDatabase({
            schema: AppSchema,
            database: factory,
          });
        }

        if (mounted) {
          setPowerSync(dbInstance);
          setPowerSyncInstance(dbInstance);

          // Clear stale transactions for removed tables (non-critical)
          try {
            await clearRemovedTableTransactions();
          } catch {
            // Silently ignore - non-critical cleanup
          }

          setIsInitializing(false);
        }
      } catch (err: unknown) {
        log.error('Init error', { error: getErrorMessage(err) });
        if (mounted) {
          setError(err instanceof Error ? err : new Error(getErrorMessage(err)));
          setIsInitializing(false);
        }
      }
    }

    initialize();

    return () => {
      mounted = false;
    };
  }, []);

  // Connect to sync service when authenticated
  useEffect(() => {
    if (!powerSync || isInitializing) return;
    const db = powerSync;

    let mounted = true;

    const enqueueSyncOperation = (operation: () => Promise<void>) => {
      syncOperationRef.current = syncOperationRef.current
        .catch(() => undefined)
        .then(async () => {
          if (!mounted) {
            return;
          }

          await operation();
        });

      return syncOperationRef.current;
    };

    const disconnectFromSyncInternal = async () => {
      if (!isConnectedRef.current && !db.connected) {
        connectorRef.current = null;
        setConnectorInstance(null);
        return;
      }

      try {
        await db.disconnectAndClear();
      } catch (err: unknown) {
        log.error('Disconnect error', { error: getErrorMessage(err) });
      } finally {
        isConnectedRef.current = false;
        connectorRef.current = null;
        setConnectorInstance(null);
      }
    };

    const connectToSyncInternal = async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!mounted) {
          return;
        }

        if (!session?.user) {
          await disconnectFromSyncInternal();
          return;
        }

        if (isConnectedRef.current && db.connected) {
          return;
        }

        if (!connectorRef.current) {
          connectorRef.current = new SupabaseConnector();
          setConnectorInstance(connectorRef.current);
        }

        await db.connect(connectorRef.current);
        isConnectedRef.current = true;

        log.info('Connected to sync service');
      } catch (err: unknown) {
        log.error('Connect error', { error: getErrorMessage(err) });
        // Don't set error state - app can still work offline
      }
    };

    const connectToSync = () => enqueueSyncOperation(connectToSyncInternal);
    const disconnectFromSync = () => enqueueSyncOperation(disconnectFromSyncInternal);

    void connectToSync();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' && session) {
        void connectToSync();
      } else if (event === 'SIGNED_OUT') {
        void disconnectFromSync();
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [powerSync, isInitializing]);

  if (isInitializing) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (error) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 }}>
        <Text style={{ fontSize: 16, fontWeight: '600', color: '#EF4444' }}>Database Error</Text>
        <Text style={{ marginTop: 8, textAlign: 'center', opacity: 0.7 }}>{error.message}</Text>
      </View>
    );
  }

  if (!powerSync) {
    return null;
  }

  return <PowerSyncContext.Provider value={powerSync}>{children}</PowerSyncContext.Provider>;
}
