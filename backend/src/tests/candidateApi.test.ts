import request from 'supertest';
import path from 'path';
import { app } from '../index';

jest.mock('../services/candidateService', () => ({
  createCandidate: jest.fn(),
}));

import { createCandidate } from '../services/candidateService';

const mockCreateCandidate = createCandidate as jest.MockedFunction<typeof createCandidate>;

const FIXTURES_DIR = path.join(__dirname, 'fixtures');

const validBody = {
  firstName: 'Jane',
  lastName: 'Smith',
  email: 'jane.smith@example.com',
};

const createdCandidate = {
  id: 1,
  ...validBody,
  phone: null,
  address: null,
  education: null,
  workExperience: null,
  cvFileName: null,
  cvFileType: null,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

describe('POST /candidates', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('should return 201 when candidate is created successfully', () => {
    it('without CV file', async () => {
      mockCreateCandidate.mockResolvedValueOnce(createdCandidate);

      const response = await request(app)
        .post('/candidates')
        .field('firstName', validBody.firstName)
        .field('lastName', validBody.lastName)
        .field('email', validBody.email);

      expect(response.statusCode).toBe(201);
      expect(response.body).toMatchObject({ email: validBody.email });
    });

    it('with a valid PDF file', async () => {
      const candidateWithCv = {
        ...createdCandidate,
        cvFileName: 'test.pdf',
        cvFileType: 'application/pdf',
      };
      mockCreateCandidate.mockResolvedValueOnce(candidateWithCv);

      const response = await request(app)
        .post('/candidates')
        .field('firstName', validBody.firstName)
        .field('lastName', validBody.lastName)
        .field('email', validBody.email)
        .attach('cv', Buffer.from('%PDF-1.4 test content'), {
          filename: 'cv.pdf',
          contentType: 'application/pdf',
        });

      expect(response.statusCode).toBe(201);
      expect(response.body.cvFileName).toBe('test.pdf');
    });
  });

  describe('should return 400 when validation fails', () => {
    it('when service throws ValidationError', async () => {
      const { ValidationError } = await import('../errors/AppError');
      mockCreateCandidate.mockRejectedValueOnce(
        new ValidationError([{ field: 'firstName', message: 'First name is required' }])
      );

      const response = await request(app)
        .post('/candidates')
        .field('firstName', '')
        .field('lastName', validBody.lastName)
        .field('email', validBody.email);

      expect(response.statusCode).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
      expect(response.body.error.details).toBeDefined();
    });

    it('when uploaded file type is not allowed', async () => {
      const response = await request(app)
        .post('/candidates')
        .field('firstName', validBody.firstName)
        .field('lastName', validBody.lastName)
        .field('email', validBody.email)
        .attach('cv', Buffer.from('plain text content'), {
          filename: 'cv.txt',
          contentType: 'text/plain',
        });

      expect(response.statusCode).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
      expect(response.body.error.details[0].field).toBe('cv');
    });
  });

  describe('should return 409 when email already exists', () => {
    it('when service throws ConflictError', async () => {
      const { ConflictError } = await import('../errors/AppError');
      mockCreateCandidate.mockRejectedValueOnce(
        new ConflictError('A candidate with this email already exists')
      );

      const response = await request(app)
        .post('/candidates')
        .field('firstName', validBody.firstName)
        .field('lastName', validBody.lastName)
        .field('email', validBody.email);

      expect(response.statusCode).toBe(409);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('CONFLICT');
    });
  });

  describe('should return 500 when an unexpected error occurs', () => {
    it('when service throws a generic Error', async () => {
      mockCreateCandidate.mockRejectedValueOnce(new Error('Unexpected DB failure'));

      const response = await request(app)
        .post('/candidates')
        .field('firstName', validBody.firstName)
        .field('lastName', validBody.lastName)
        .field('email', validBody.email);

      expect(response.statusCode).toBe(500);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('INTERNAL_ERROR');
    });
  });
});
