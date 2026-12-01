const TRANSITIONS = {
  'Новый': ['В работе'],
  'В работе': ['Ожидает материалы', 'Завершён'],
  'Ожидает материалы': ['В работе'],
  'Завершён': [],
};

function canTransition(from, to) {
  return (TRANSITIONS[from] || []).includes(to);
}

module.exports = { canTransition };
