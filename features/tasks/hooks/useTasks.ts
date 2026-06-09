import { useQuery } from '@powersync/react';
import { useMemo } from 'react';
import { useSupabaseAuth } from '../../../auth';
import type { Task, TaskFilterType, TaskSortType } from '../types/task.types';

interface UseTasksProps {
  filter?: TaskFilterType;
  priority?: 'all' | 'low' | 'medium' | 'high';
  sortBy?: TaskSortType;
  searchQuery?: string;
}

export function useTasks({
  filter = 'all',
  priority = 'all',
  sortBy = 'created_at',
  searchQuery = '',
}: UseTasksProps = {}) {
  const { user } = useSupabaseAuth();

  const queryDetails = useMemo(() => {
    if (!user?.id) {
      return { sql: 'SELECT * FROM tasks WHERE 1 = 0', params: [] };
    }

    let sql = 'SELECT * FROM tasks WHERE user_id = ?';
    const params: any[] = [user.id];

    if (filter === 'pending') {
      sql += " AND status = 'pending'";
    } else if (filter === 'completed') {
      sql += " AND status = 'completed'";
    }

    if (priority !== 'all') {
      sql += ' AND priority = ?';
      params.push(priority);
    }

    if (searchQuery.trim().length > 0) {
      sql += ' AND (name LIKE ? OR description LIKE ?)';
      const likeParam = `%${searchQuery.trim()}%`;
      params.push(likeParam, likeParam);
    }

    // Sorting
    if (sortBy === 'due_date') {
      // Sort tasks with dates first, and empty/null dates at the end
      sql +=
        " ORDER BY CASE WHEN due_date IS NULL OR due_date = '' THEN 1 ELSE 0 END, due_date ASC";
    } else if (sortBy === 'priority') {
      // Custom mapping for priority sorting
      sql += ` ORDER BY 
        CASE priority 
          WHEN 'high' THEN 1 
          WHEN 'medium' THEN 2 
          WHEN 'low' THEN 3 
          ELSE 4 
        END ASC, created_at DESC`;
    } else {
      sql += ' ORDER BY created_at DESC';
    }

    return { sql, params };
  }, [user?.id, filter, priority, sortBy, searchQuery]);

  const { data: tasks, isLoading, error } = useQuery<Task>(queryDetails.sql, queryDetails.params);

  return {
    tasks: tasks || [],
    isLoading,
    error,
  };
}
