require('dotenv').config();
const request = require('supertest');
const app = require('../src/app');
const pool = require('../src/db');

describe('API заказов', () => {
  let token;

  beforeAll(async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'manager@test.ru', password: '123456' });
    token = res.body.token;
  });

  afterAll(async () => {
    await pool.end();
  });

  test('без токена возвращает 401', async () => {
    const res = await request(app).get('/api/orders');
    expect(res.statusCode).toBe(401);
  });

  test('менеджер получает список заказов', async () => {
    const res = await request(app)
      .get('/api/orders?page=1&limit=5')
      .set('Authorization', `Bearer ${token}`);
    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body.items)).toBe(true);
  });
});
