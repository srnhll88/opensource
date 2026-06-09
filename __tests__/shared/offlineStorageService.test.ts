import { offlineStorageService } from '../../shared/offlineStorageService';

// Mock FileSystem
const mockCopyAsync = jest.fn();
const mockReadAsStringAsync = jest.fn();
const mockGetInfoAsync = jest.fn();
const mockDeleteAsync = jest.fn();
const mockMakeDirectoryAsync = jest.fn();

jest.mock('expo-file-system', () => ({
  documentDirectory: 'file:///mock/document/',
  copyAsync: (...args: any[]) => mockCopyAsync(...args),
  readAsStringAsync: (...args: any[]) => mockReadAsStringAsync(...args),
  getInfoAsync: (...args: any[]) => mockGetInfoAsync(...args),
  deleteAsync: (...args: any[]) => mockDeleteAsync(...args),
  makeDirectoryAsync: (...args: any[]) => mockMakeDirectoryAsync(...args),
  EncodingType: { Base64: 'base64' },
}));

// Mock NetInfo
const mockAddEventListener = jest.fn();
jest.mock('@react-native-community/netinfo', () => ({
  addEventListener: (cb: any) => {
    mockAddEventListener(cb);
    return () => {};
  },
}));

// Mock Supabase
const mockUpload = jest.fn();
const mockGetPublicUrl = jest.fn();
jest.mock('../../config/supabase', () => ({
  supabase: {
    storage: {
      from: () => ({
        upload: (...args: any[]) => mockUpload(...args),
        getPublicUrl: (...args: any[]) => mockGetPublicUrl(...args),
      }),
    },
  },
}));

// Mock PowerSync
const mockGetAll = jest.fn();
const mockExecute = jest.fn();
jest.mock('../../database/powersync', () => ({
  getPowerSync: () => ({
    getAll: (...args: any[]) => mockGetAll(...args),
    execute: (...args: any[]) => mockExecute(...args),
  }),
}));

// Mock global atob for Node environment
if (typeof global.atob === 'undefined') {
  global.atob = (str: string) => Buffer.from(str, 'base64').toString('binary');
}

describe('OfflineStorageService Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('saveFileLocally', () => {
    it('should copy file to attachments directory and return destination URI', async () => {
      mockGetInfoAsync.mockResolvedValue({ exists: true });
      mockCopyAsync.mockResolvedValue(undefined);

      const tempUri = 'file:///tmp/image.jpg';
      const result = await offlineStorageService.saveFileLocally(tempUri);

      expect(mockCopyAsync).toHaveBeenCalledWith({
        from: tempUri,
        to: expect.stringContaining('file:///mock/document/attachments/'),
      });
      expect(result).toContain('file:///mock/document/attachments/');
    });

    it('should create directory if it does not exist', async () => {
      mockGetInfoAsync.mockResolvedValue({ exists: false });
      mockMakeDirectoryAsync.mockResolvedValue(undefined);
      mockCopyAsync.mockResolvedValue(undefined);

      const tempUri = 'file:///tmp/image.jpg';
      await offlineStorageService.saveFileLocally(tempUri);

      expect(mockMakeDirectoryAsync).toHaveBeenCalledWith('file:///mock/document/attachments/', {
        intermediates: true,
      });
    });
  });

  describe('uploadPendingAttachments', () => {
    it('should return if no pending attachments found in SQLite', async () => {
      mockGetAll.mockResolvedValue([]);

      await offlineStorageService.uploadPendingAttachments();

      expect(mockGetAll).toHaveBeenCalledWith(
        "SELECT id, image_url, user_id FROM tasks WHERE image_url LIKE 'file://%'"
      );
      expect(mockUpload).not.toHaveBeenCalled();
    });

    it('should process pending files, upload to Supabase, and update SQLite', async () => {
      const task = { id: 'task-1', image_url: 'file:///mock/123.jpg', user_id: 'user-123' };
      mockGetAll.mockResolvedValue([task]);
      mockGetInfoAsync.mockResolvedValue({ exists: true });
      mockReadAsStringAsync.mockResolvedValue('YmFzZTY0'); // "base64" in base64
      mockUpload.mockResolvedValue({ error: null });
      mockGetPublicUrl.mockReturnValue({ data: { publicUrl: 'https://supabase.com/123.jpg' } });
      mockExecute.mockResolvedValue({ rowsAffected: 1 });

      await offlineStorageService.uploadPendingAttachments();

      expect(mockUpload).toHaveBeenCalledWith(
        'user-123/123.jpg',
        expect.any(Uint8Array),
        expect.any(Object)
      );
      expect(mockExecute).toHaveBeenCalledWith(
        'UPDATE tasks SET image_url = ?, updated_at = ? WHERE id = ?',
        ['https://supabase.com/123.jpg', expect.any(String), 'task-1']
      );
    });

    it('should handle missing local files by clearing image_url in SQLite', async () => {
      const task = { id: 'task-1', image_url: 'file:///mock/missing.jpg', user_id: 'user-123' };
      mockGetAll.mockResolvedValue([task]);
      mockGetInfoAsync.mockResolvedValue({ exists: false });

      await offlineStorageService.uploadPendingAttachments();

      expect(mockUpload).not.toHaveBeenCalled();
      expect(mockExecute).toHaveBeenCalledWith(
        'UPDATE tasks SET image_url = NULL, updated_at = ? WHERE id = ?',
        [expect.any(String), 'task-1']
      );
    });
  });

  describe('startSyncListener', () => {
    it('should trigger upload check and register NetInfo listener', () => {
      mockGetAll.mockResolvedValue([]);

      offlineStorageService.startSyncListener();

      expect(mockAddEventListener).toHaveBeenCalled();
    });
  });
});
