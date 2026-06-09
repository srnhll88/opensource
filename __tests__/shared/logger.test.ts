import { logger, LogRecord } from '../../shared/logger';

describe('Logger', () => {
  let emittedRecords: LogRecord[] = [];
  const testTransport = (record: LogRecord) => {
    emittedRecords.push(record);
  };

  beforeAll(() => {
    logger.addTransport(testTransport);
  });

  beforeEach(() => {
    emittedRecords = [];
    logger.setLevel('debug'); // Reset level to debug for tests
  });

  it('should format message with namespace', () => {
    const log = logger.child('TestNamespace');
    log.info('Hello World');
    expect(emittedRecords.length).toBe(1);
    expect(emittedRecords[0].message).toBe('Hello World');
    expect(emittedRecords[0].namespace).toBe('TestNamespace');
    expect(emittedRecords[0].level).toBe('info');
  });

  it('should gate logs based on level weights', () => {
    logger.setLevel('warn');
    logger.debug('Should not log debug');
    logger.info('Should not log info');
    logger.warn('Should log warn');
    logger.error('Should log error');

    expect(emittedRecords.length).toBe(2);
    expect(emittedRecords[0].level).toBe('warn');
    expect(emittedRecords[1].level).toBe('error');
  });

  it('should redact sensitive keys recursively in context', () => {
    const log = logger.child('AuthTest');
    log.info('Logging credentials', {
      user: {
        username: 'alice',
        password: 'supersecretpassword123',
        nested: {
          token: 'jwt-token-xyz',
          secret_key: 'private-secret',
        },
      },
      apiKey: 'my-api-key',
      nonSensitive: 'normal value',
    });

    expect(emittedRecords.length).toBe(1);
    const context = emittedRecords[0].context;
    expect(context).toBeDefined();
    expect(context?.nonSensitive).toBe('normal value');
    expect((context?.user as any).username).toBe('alice');
    expect((context?.user as any).password).toBe('[REDACTED]');
    expect((context?.user as any).nested.token).toBe('[REDACTED]');
    expect((context?.user as any).nested.secret_key).toBe('[REDACTED]');
    expect(context?.apiKey).toBe('[REDACTED]');
  });

  it('should handle circular references in context redaction safely', () => {
    const log = logger.child('CircularTest');
    const circularObj: any = { a: 1 };
    circularObj.self = circularObj;

    log.info('Circular reference logging', circularObj);
    expect(emittedRecords.length).toBe(1);
    expect(emittedRecords[0].context?.self).toBe('[Circular]');
  });
});
