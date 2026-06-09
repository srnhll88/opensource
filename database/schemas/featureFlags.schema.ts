import { column, Table } from '@powersync/common';

export const feature_flags = new Table({
  value: column.text, // JSON stringified representation of the value
  description: column.text,
  updated_at: column.text,
});

export type FeatureFlagRow = {
  id: string; // The flag key/name
  value: string;
  description?: string;
  updated_at: string;
};
