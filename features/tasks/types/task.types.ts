export interface Task {
  id: string;
  user_id: string;
  name: string;
  description?: string;
  due_date?: string;
  priority: 'low' | 'medium' | 'high';
  status: 'pending' | 'completed';
  image_url?: string;
  created_at: string;
  updated_at: string;
}

export type TaskFilterType = 'all' | 'pending' | 'completed';
export type TaskSortType = 'due_date' | 'priority' | 'created_at';
