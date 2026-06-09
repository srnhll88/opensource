import { logger } from '../../../shared/logger';

const log = logger.child('TaskService');

import { powerSync, uuid } from '../../../database';
import type { Task } from '../types/task.types';

export class TaskService {
  /**
   * Get a single task by ID from the local database.
   */
  static async getTaskById(taskId: string): Promise<Task | null> {
    try {
      const result = await powerSync.getOptional<any>('SELECT * FROM tasks WHERE id = ?', [taskId]);
      return result || null;
    } catch (error) {
      log.error(`[TaskService] Error fetching task ${taskId}:`, error);
      throw error;
    }
  }

  /**
   * Create a new task in the local SQLite database.
   * It will be automatically uploaded to Supabase by PowerSync connector.
   */
  static async createTask(
    userId: string,
    task: Omit<Task, 'id' | 'user_id' | 'created_at' | 'updated_at' | 'status'>
  ): Promise<Task> {
    const id = uuid();
    const now = new Date().toISOString();
    const newTask: Task = {
      id,
      user_id: userId,
      name: task.name,
      description: task.description || '',
      due_date: task.due_date || '',
      priority: task.priority || 'medium',
      status: 'pending',
      image_url: task.image_url || '',
      created_at: now,
      updated_at: now,
    };

    try {
      await powerSync.execute(
        `INSERT INTO tasks (id, user_id, name, description, due_date, priority, status, image_url, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          newTask.id,
          newTask.user_id,
          newTask.name,
          newTask.description,
          newTask.due_date,
          newTask.priority,
          newTask.status,
          newTask.image_url,
          newTask.created_at,
          newTask.updated_at,
        ]
      );
      return newTask;
    } catch (error) {
      log.error('[TaskService] Error creating task:', error);
      throw error;
    }
  }

  /**
   * Update an existing task in the local database.
   */
  static async updateTask(
    taskId: string,
    patch: Partial<Omit<Task, 'id' | 'user_id' | 'created_at' | 'updated_at'>>
  ): Promise<void> {
    const now = new Date().toISOString();
    const fields = Object.keys(patch);
    if (fields.length === 0) return;

    const setClauses = fields.map((field) => `${field} = ?`).join(', ');
    const params = fields.map((field) => (patch as any)[field]);
    params.push(now, taskId);

    try {
      await powerSync.execute(
        `UPDATE tasks SET ${setClauses}, updated_at = ? WHERE id = ?`,
        params
      );
    } catch (error) {
      log.error(`[TaskService] Error updating task ${taskId}:`, error);
      throw error;
    }
  }

  /**
   * Delete a task from the local database.
   */
  static async deleteTask(taskId: string): Promise<void> {
    try {
      await powerSync.execute('DELETE FROM tasks WHERE id = ?', [taskId]);
    } catch (error) {
      log.error(`[TaskService] Error deleting task ${taskId}:`, error);
      throw error;
    }
  }

  /**
   * Toggle status of a task.
   */
  static async toggleTaskStatus(taskId: string): Promise<void> {
    try {
      const task = await this.getTaskById(taskId);
      if (!task) throw new Error(`Task with ID ${taskId} not found`);

      const newStatus = task.status === 'completed' ? 'pending' : 'completed';
      await this.updateTask(taskId, { status: newStatus });
    } catch (error) {
      log.error(`[TaskService] Error toggling status for task ${taskId}:`, error);
      throw error;
    }
  }
}
