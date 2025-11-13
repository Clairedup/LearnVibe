const migrations = [
  require('../migrations/20251113-enable-pgcrypto'),
  require('../migrations/20251113-create-enum-users_role'),
  require('../migrations/20251113-create-enum-payments'),
  require('../migrations/20251113-create-enum-bookings_status'),
  require('../migrations/20251113-create-enum-contents_moderation'),
  require('../migrations/20251113-set-gen-random-uuid-on-ids')
];

describe('Postgres migrations (unit)', () => {
  const calls = [];
  const mockQueryInterface = {
    sequelize: {
      getDialect: () => 'postgres',
      query: async (sql) => {
        calls.push(sql ? sql.toString().slice(0,200) : sql);
        return Promise.resolve([]);
      },
      QueryTypes: { SELECT: 'SELECT' }
    }
  };
  const Sequelize = {};

  test('all migrations export up and down and run without throwing (mocked)', async () => {
    for (const m of migrations){
      expect(typeof m.up).toBe('function');
      expect(typeof m.down).toBe('function');
      // run up and down; should not throw
      await expect(m.up(mockQueryInterface, Sequelize)).resolves.not.toThrow();
      await expect(m.down(mockQueryInterface, Sequelize)).resolves.not.toThrow();
    }
    expect(calls.length).toBeGreaterThan(0);
  });
});
