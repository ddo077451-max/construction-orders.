const { canTransition } = require('../src/services/statuses');

describe('canTransition', () => {
  test('разрешает переход Новый → В работе', () => {
    expect(canTransition('Новый', 'В работе')).toBe(true);
  });
  test('запрещает переход Новый → Завершён', () => {
    expect(canTransition('Новый', 'Завершён')).toBe(false);
  });
  test('из статуса Завершён переходов нет', () => {
    expect(canTransition('Завершён', 'В работе')).toBe(false);
  });
});
