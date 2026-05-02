import axios from 'axios';
import { createCandidate } from '../services/candidateService';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('candidateService - createCandidate', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should post FormData to /candidates and return the created candidate', async () => {
    const mockCandidate = {
      id: 1,
      firstName: 'Jane',
      lastName: 'Smith',
      email: 'jane@example.com',
      phone: null,
      address: null,
      education: null,
      workExperience: null,
      cvFileName: null,
      cvFileType: null,
      createdAt: '2026-05-01T00:00:00.000Z',
      updatedAt: '2026-05-01T00:00:00.000Z',
    };
    mockedAxios.post.mockResolvedValueOnce({ data: mockCandidate });

    const formData = new FormData();
    formData.append('firstName', 'Jane');
    formData.append('lastName', 'Smith');
    formData.append('email', 'jane@example.com');

    const result = await createCandidate(formData);

    expect(mockedAxios.post).toHaveBeenCalledWith(
      expect.stringContaining('/candidates'),
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    );
    expect(result).toEqual(mockCandidate);
  });

  it('should propagate errors thrown by axios', async () => {
    const networkError = new Error('Network Error');
    mockedAxios.post.mockRejectedValueOnce(networkError);

    const formData = new FormData();
    await expect(createCandidate(formData)).rejects.toThrow('Network Error');
  });

});
