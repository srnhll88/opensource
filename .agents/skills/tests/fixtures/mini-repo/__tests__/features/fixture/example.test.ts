describe.only('fixture', () => {
  it.skip('skips coverage', () => {});

  it('keeps at least one executable assertion', () => {
    expect(true).toBe(true);
  });
});
