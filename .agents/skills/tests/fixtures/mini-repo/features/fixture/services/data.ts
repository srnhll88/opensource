export function buildSql(input, id) {
  const parsed = parseInt(input);
  const query = "SELECT * FROM planner_tasks WHERE id = " + id;
  return { parsed, query };
}
