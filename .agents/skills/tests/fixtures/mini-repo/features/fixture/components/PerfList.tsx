export function PerfList({ items }) {
  return (
    <FlatList
      data={items}
      renderItem={({ item }) => <Row item={item} />}
    />
  );
}
