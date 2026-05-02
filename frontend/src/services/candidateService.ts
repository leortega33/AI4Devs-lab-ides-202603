import axios from 'axios';
import { Candidate } from '../types/candidate';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3010';

export async function createCandidate(data: FormData): Promise<Candidate> {
  const response = await axios.post<Candidate>(`${API_BASE_URL}/candidates`, data, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
}
