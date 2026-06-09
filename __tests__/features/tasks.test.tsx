import React from 'react';
import { render, fireEvent, renderHook } from '@testing-library/react-native';
import { useQuery } from '@powersync/react';
import { powerSync } from '../../database';
import { TaskService } from '../../features/tasks/services/TaskService';
import { useTasks } from '../../features/tasks/hooks/useTasks';
import { TaskCard } from '../../features/tasks/components/TaskCard';
import { TaskFilters } from '../../features/tasks/components/TaskFilters';
import { TaskForm } from '../../features/tasks/components/TaskForm';
import { ThemeProvider } from '../../design-system-v2/theme';
import type { Task } from '../../features/tasks/types/task.types';

// Mock @powersync/react hooks
jest.mock('@powersync/react', () => ({
  useQuery: jest.fn(),
}));

// Mock auth context hook
jest.mock('../../auth', () => ({
  useSupabaseAuth: () => ({
    user: { id: 'test-user-id', email: 'test@example.com' },
  }),
}));

// Mock localization
jest.mock('../../localization', () => ({
  useTranslation: () => ({
    t: (key: string, options?: any) => options?.defaultValue || key,
  }),
  formatDate: (date: any) => '2026-06-04',
  formatDateTime: (date: any) => '2026-06-04 12:00',
  toUTCString: (date: any) => date?.toISOString() || '',
  fromUTCString: (str: any) => (str ? new Date(str) : null),
  getDeviceLocale: () => 'en-US',
}));

describe('Tasks Feature', () => {
  const mockUserId = 'test-user-id';
  const mockTask: Task = {
    id: 'task-1',
    user_id: mockUserId,
    name: 'Test Task',
    description: 'Test Description',
    due_date: '2026-06-04T12:00:00.000Z',
    priority: 'high',
    status: 'pending',
    created_at: '2026-06-04T10:00:00.000Z',
    updated_at: '2026-06-04T10:00:00.000Z',
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ===========================================================================
  // 1. TaskService Tests
  // ===========================================================================
  describe('TaskService', () => {
    it('should fetch a task by ID using powerSync.getOptional', async () => {
      const getOptionalSpy = jest.spyOn(powerSync, 'getOptional').mockResolvedValue(mockTask);

      const result = await TaskService.getTaskById('task-1');

      expect(getOptionalSpy).toHaveBeenCalledWith('SELECT * FROM tasks WHERE id = ?', ['task-1']);
      expect(result).toEqual(mockTask);
    });

    it('should create a task using powerSync.execute', async () => {
      const executeSpy = jest.spyOn(powerSync, 'execute').mockResolvedValue({} as any);

      const result = await TaskService.createTask(mockUserId, {
        name: 'New Task',
        description: 'New Description',
        due_date: '2026-06-05T00:00:00.000Z',
        priority: 'medium',
      });

      expect(executeSpy).toHaveBeenCalled();
      expect(result.user_id).toBe(mockUserId);
      expect(result.name).toBe('New Task');
      expect(result.status).toBe('pending');
    });

    it('should update a task using powerSync.execute', async () => {
      const executeSpy = jest.spyOn(powerSync, 'execute').mockResolvedValue({} as any);

      await TaskService.updateTask('task-1', {
        name: 'Updated Task',
        status: 'completed',
      });

      expect(executeSpy).toHaveBeenCalledWith(
        expect.stringContaining('UPDATE tasks SET name = ?, status = ?'),
        expect.arrayContaining(['Updated Task', 'completed', 'task-1'])
      );
    });

    it('should delete a task using powerSync.execute', async () => {
      const executeSpy = jest.spyOn(powerSync, 'execute').mockResolvedValue({} as any);

      await TaskService.deleteTask('task-1');

      expect(executeSpy).toHaveBeenCalledWith('DELETE FROM tasks WHERE id = ?', ['task-1']);
    });
  });

  // ===========================================================================
  // 2. useTasks Hook Tests
  // ===========================================================================
  describe('useTasks Hook', () => {
    it('should query local DB and return task list', () => {
      const mockTasksList = [mockTask];
      (useQuery as jest.Mock).mockReturnValue({
        data: mockTasksList,
        isLoading: false,
        error: null,
      });

      const { result } = renderHook(() =>
        useTasks({
          filter: 'all',
          sortBy: 'created_at',
        })
      );

      expect(useQuery).toHaveBeenCalledWith(
        expect.stringContaining('SELECT * FROM tasks WHERE user_id = ?'),
        expect.arrayContaining([mockUserId])
      );
      expect(result.current.tasks).toEqual(mockTasksList);
      expect(result.current.isLoading).toBe(false);
    });

    it('should append status filter correctly', () => {
      renderHook(() => useTasks({ filter: 'pending' }));

      expect(useQuery).toHaveBeenCalledWith(
        expect.stringContaining("status = 'pending'"),
        expect.any(Array)
      );
    });
  });

  // ===========================================================================
  // 3. Component Tests: TaskCard
  // ===========================================================================
  describe('TaskCard Component', () => {
    it('renders task details correctly', () => {
      const onPressMock = jest.fn();
      const onToggleMock = jest.fn();

      const { getByText } = render(
        <ThemeProvider>
          <TaskCard task={mockTask} onPress={onPressMock} onToggleStatus={onToggleMock} />
        </ThemeProvider>
      );

      expect(getByText('Test Task')).toBeTruthy();
      expect(getByText('Test Description')).toBeTruthy();
      expect(getByText('high')).toBeTruthy();
    });

    it('triggers onPress when clicked', () => {
      const onPressMock = jest.fn();
      const onToggleMock = jest.fn();

      const { getByTestId } = render(
        <ThemeProvider>
          <TaskCard task={mockTask} onPress={onPressMock} onToggleStatus={onToggleMock} />
        </ThemeProvider>
      );

      fireEvent.press(getByTestId(`qa.component.task-card.${mockTask.id}`));
      expect(onPressMock).toHaveBeenCalled();
    });
  });

  // ===========================================================================
  // 4. Component Tests: TaskFilters
  // ===========================================================================
  describe('TaskFilters Component', () => {
    it('renders all filter/sort pills and handles status changes', () => {
      const onChangeFilterMock = jest.fn();
      const onChangeSortMock = jest.fn();

      const { getByTestId } = render(
        <ThemeProvider>
          <TaskFilters
            activeFilter="all"
            onChangeFilter={onChangeFilterMock}
            activeSort="created_at"
            onChangeSort={onChangeSortMock}
          />
        </ThemeProvider>
      );

      fireEvent.press(getByTestId('qa.filter.status.completed'));
      expect(onChangeFilterMock).toHaveBeenCalledWith('completed');
    });
  });

  // ===========================================================================
  // 5. Component Tests: TaskForm
  // ===========================================================================
  describe('TaskForm Component', () => {
    it('validates required fields and submits form data', () => {
      const onSubmitMock = jest.fn();
      const onCancelMock = jest.fn();

      const { getByTestId } = render(
        <ThemeProvider>
          <TaskForm onSubmit={onSubmitMock} onCancel={onCancelMock} submitLabel="Save" />
        </ThemeProvider>
      );

      // Submit empty form should display error
      fireEvent.press(getByTestId('task.save'));
      expect(onSubmitMock).not.toHaveBeenCalled();

      // Enter task title
      fireEvent.changeText(getByTestId('task.title.input'), 'Form Task');
      fireEvent.changeText(getByTestId('qa.form.task-desc-input'), 'Form Desc');

      // Select High Priority
      fireEvent.press(getByTestId('qa.form.priority.high'));

      // Submit again
      fireEvent.press(getByTestId('task.save'));
      expect(onSubmitMock).toHaveBeenCalledWith({
        name: 'Form Task',
        description: 'Form Desc',
        due_date: '',
        priority: 'high',
        image_url: '',
      });
    });
  });
});
