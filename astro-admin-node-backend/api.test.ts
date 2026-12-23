import request from 'supertest';
import { app, httpServer, prisma } from './server';

describe('AstroConnect JWT Security & End-to-End API Tests', () => {
  let adminToken: string;
  let userToken: string;
  let astroId: number;
  let docId: number;
  let callId: number;

  afterAll(async () => {
    if (callId) {
      await prisma.consultationSummary.deleteMany({ where: { callId } });
      await prisma.callSession.deleteMany({ where: { id: callId } });
    }
    if (astroId) {
      await prisma.document.deleteMany({ where: { astrologerId: astroId } });
      await prisma.auditLog.deleteMany({ where: { astrologerId: astroId } });
      await prisma.astrologer.deleteMany({ where: { id: astroId } });
    }
    await prisma.$disconnect();
    httpServer.close();
  });

  test('1. Block unauthenticated (401) & wrong role (403)', async () => {
    const noToken = await request(app).post('/api/astrologers').send({ name: 'Hacker' });
    expect(noToken.statusCode).toBe(401);

    const userLogin = await request(app).post('/api/auth/login').send({ role: 'USER', id: 1 });
    userToken = userLogin.body.token;

    const wrongRole = await request(app).post('/api/astrologers').set('Authorization', `Bearer ${userToken}`).send({ name: 'User' });
    expect(wrongRole.statusCode).toBe(403);
  });

  test('2. Admin Login & Add Astrologer', async () => {
    const adminLogin = await request(app).post('/api/auth/login').send({ role: 'ADMIN', adminKey: 'admin123' });
    adminToken = adminLogin.body.token;

    const res = await request(app)
      .post('/api/astrologers')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'JWT Pandit', email: 'jwt_' + Date.now() + '@astro.com', phone: '9876543210', level: 'SENIOR', payoutSlab: 60 });
    expect(res.statusCode).toBe(201);
    astroId = res.body.data.id;
    docId = res.body.data.documents[0].id;
  });

  test('3. Admin Verify Doc & Block Duplicate', async () => {
    const res1 = await request(app).put('/api/documents/' + docId + '/verify').set('Authorization', `Bearer ${adminToken}`).send({ status: 'VERIFIED' });
    expect(res1.statusCode).toBe(200);

    const res2 = await request(app).put('/api/documents/' + docId + '/verify').set('Authorization', `Bearer ${adminToken}`).send({ status: 'REJECTED' });
    expect(res2.statusCode).toBe(400);
  });

  test('4. User Live Call & Billing', async () => {
    const reqRes = await request(app).post('/api/call/request').set('Authorization', `Bearer ${userToken}`).send({
      userId: 1, astrologerId: astroId, isNewUser: false, isNewAstro: false, consentTaken: true,
    });
    callId = reqRes.body.session.id;

    await request(app).post('/api/call/' + callId + '/start').set('Authorization', `Bearer ${userToken}`);
    const endRes = await request(app).post('/api/call/' + callId + '/end').set('Authorization', `Bearer ${userToken}`);
    expect(endRes.statusCode).toBe(200);
  });

  test('5. AES-256 Encrypted Summary with User Token', async () => {
    const saveRes = await request(app).post('/api/call/' + callId + '/summary').set('Authorization', `Bearer ${userToken}`).send({
      summaryData: { problem: 'JWT Test', conclusion: 'Success', status: 'SOLVED' },
    });
    expect(saveRes.statusCode).toBe(201);

    const getRes = await request(app).get('/api/user/1/summaries').set('Authorization', `Bearer ${userToken}`);
    expect(getRes.statusCode).toBe(200);
  });
});
