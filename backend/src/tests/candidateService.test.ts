import fs from 'fs';
import { createCandidate, CreateCandidateInput } from '../services/candidateService';
import { ConflictError, ValidationError } from '../errors/AppError';

jest.mock('@prisma/client', () => {
  const mockCreate = jest.fn();
  return {
    PrismaClient: jest.fn().mockImplementation(() => ({
      candidate: { create: mockCreate },
      $disconnect: jest.fn(),
    })),
    __mockCreate: mockCreate,
  };
});

jest.mock('fs', () => ({
  ...jest.requireActual('fs'),
  unlink: jest.fn((_path: string, cb: (err: null) => void) => cb(null)),
  existsSync: jest.fn().mockReturnValue(true),
}));

const { PrismaClient, __mockCreate } = jest.requireMock('@prisma/client') as {
  PrismaClient: jest.Mock;
  __mockCreate: jest.Mock;
};

const mockCreate: jest.Mock = new PrismaClient().candidate.create;

const validInput: CreateCandidateInput = {
  firstName: 'John',
  lastName: 'Doe',
  email: 'john.doe@example.com',
};

describe('CandidateService - createCandidate', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return created candidate when valid data is provided', async () => {
    const expected = { id: 1, ...validInput, createdAt: new Date(), updatedAt: new Date() };
    mockCreate.mockResolvedValueOnce(expected);

    const result = await createCandidate(validInput);

    expect(result).toEqual(expected);
    expect(mockCreate).toHaveBeenCalledTimes(1);
  });

  it('should throw ValidationError when required fields are missing', async () => {
    await expect(
      createCandidate({ firstName: '', lastName: 'Doe', email: 'john@example.com' })
    ).rejects.toBeInstanceOf(ValidationError);

    await expect(
      createCandidate({ firstName: 'John', lastName: '', email: 'john@example.com' })
    ).rejects.toBeInstanceOf(ValidationError);

    await expect(
      createCandidate({ firstName: 'John', lastName: 'Doe', email: '' })
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it('should throw ValidationError when email format is invalid', async () => {
    await expect(
      createCandidate({ ...validInput, email: 'not-an-email' })
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it('should throw ConflictError when email already exists', async () => {
    const prismaError = Object.assign(new Error('Unique constraint failed'), { code: 'P2002' });
    mockCreate.mockRejectedValueOnce(prismaError);

    await expect(createCandidate(validInput)).rejects.toBeInstanceOf(ConflictError);
  });

  it('should delete uploaded file when DB write fails', async () => {
    const filePath = '/tmp/uploads/test-cv.pdf';
    const dbError = new Error('DB connection lost');
    mockCreate.mockRejectedValueOnce(dbError);

    await expect(createCandidate(validInput, filePath)).rejects.toThrow();
    expect(fs.unlink).toHaveBeenCalledWith(filePath, expect.any(Function));
  });

  it('should persist cvFileName and cvFileType when file is provided', async () => {
    const expected = {
      id: 2,
      ...validInput,
      cvFileName: 'safe-name.pdf',
      cvFileType: 'application/pdf',
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    mockCreate.mockResolvedValueOnce(expected);

    const result = await createCandidate(
      { ...validInput, cvFileName: 'safe-name.pdf', cvFileType: 'application/pdf' },
      '/tmp/uploads/safe-name.pdf'
    );

    expect(result.cvFileName).toBe('safe-name.pdf');
    expect(result.cvFileType).toBe('application/pdf');
  });
});
