import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

describe('Candidate schema migration', () => {
  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('should have Candidate table with all required columns', async () => {
    const result = await prisma.$queryRaw<Array<{ column_name: string }>>`
      SELECT column_name
      FROM information_schema.columns
      WHERE table_name = 'Candidate'
      ORDER BY column_name
    `;
    const columns = result.map((r) => r.column_name);
    expect(columns).toEqual(
      expect.arrayContaining([
        'id',
        'firstName',
        'lastName',
        'email',
        'phone',
        'address',
        'education',
        'workExperience',
        'cvFileName',
        'cvFileType',
        'createdAt',
        'updatedAt',
      ])
    );
  });

  it('should enforce email uniqueness constraint', async () => {
    const email = `unique-test-${Date.now()}@example.com`;
    await prisma.candidate.create({ data: { firstName: 'A', lastName: 'B', email } });
    await expect(
      prisma.candidate.create({ data: { firstName: 'C', lastName: 'D', email } })
    ).rejects.toThrow();
    await prisma.candidate.deleteMany({ where: { email } });
  });
});
