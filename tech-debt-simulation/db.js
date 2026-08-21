function createUserRepository(seed = [
  { id: 1, name: 'John' },
  { id: 2, name: 'Jane' }
]) {
  const users = new Map(seed.map((user) => [user.id, { ...user }]));
  let nextId = Math.max(0, ...users.keys()) + 1;

  return {
    async getAll() {
      return [...users.values()].map((user) => ({ ...user }));
    },

    async findById(id) {
      const user = users.get(id);
      return user ? { ...user } : null;
    },

    async create({ name }) {
      const user = { id: nextId++, name, createdAt: new Date().toISOString() };
      users.set(user.id, user);
      return { ...user };
    }
  };
}

module.exports = { createUserRepository };
