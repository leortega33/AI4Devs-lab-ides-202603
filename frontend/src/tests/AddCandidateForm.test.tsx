import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AddCandidateForm from '../components/candidates/AddCandidateForm';
import * as candidateService from '../services/candidateService';

jest.mock('../services/candidateService');
const mockCreateCandidate = candidateService.createCandidate as jest.MockedFunction<
  typeof candidateService.createCandidate
>;

const mockCandidate = {
  id: 1,
  firstName: 'John',
  lastName: 'Doe',
  email: 'john.doe@example.com',
  phone: null,
  address: null,
  education: null,
  workExperience: null,
  cvFileName: null,
  cvFileType: null,
  createdAt: '2026-05-01T00:00:00.000Z',
  updatedAt: '2026-05-01T00:00:00.000Z',
};

function fillRequiredFields() {
  fireEvent.change(screen.getByLabelText(/first name/i), { target: { value: 'John' } });
  fireEvent.change(screen.getByLabelText(/last name/i), { target: { value: 'Doe' } });
  fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'john.doe@example.com' } });
}

describe('AddCandidateForm - submit', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should show success message when form is submitted with valid data', async () => {
    mockCreateCandidate.mockResolvedValueOnce(mockCandidate);
    render(<AddCandidateForm onSuccess={jest.fn()} />);

    fillRequiredFields();
    fireEvent.click(screen.getByRole('button', { name: /guardar/i }));

    await waitFor(() => {
      expect(screen.getByText('Candidato añadido exitosamente')).toBeInTheDocument();
    });
  });

  it('should show inline validation errors when required fields are empty', async () => {
    render(<AddCandidateForm onSuccess={jest.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: /guardar/i }));

    await waitFor(() => {
      expect(screen.getByText(/first name is required/i)).toBeInTheDocument();
      expect(screen.getByText(/last name is required/i)).toBeInTheDocument();
      expect(screen.getByText(/email is required/i)).toBeInTheDocument();
    });
    expect(mockCreateCandidate).not.toHaveBeenCalled();
  });

  it('should show duplicate email message when server returns 409', async () => {
    const conflictError = {
      response: {
        status: 409,
        data: { success: false, error: { code: 'CONFLICT', message: 'A candidate with this email already exists' } },
      },
    };
    mockCreateCandidate.mockRejectedValueOnce(conflictError);
    render(<AddCandidateForm onSuccess={jest.fn()} />);

    fillRequiredFields();
    fireEvent.click(screen.getByRole('button', { name: /guardar/i }));

    await waitFor(() => {
      expect(screen.getByText('Este email ya está registrado en el sistema.')).toBeInTheDocument();
    });
  });

  it('should show generic error message when server returns 500', async () => {
    mockCreateCandidate.mockRejectedValueOnce({ response: { status: 500 } });
    render(<AddCandidateForm onSuccess={jest.fn()} />);

    fillRequiredFields();
    fireEvent.click(screen.getByRole('button', { name: /guardar/i }));

    await waitFor(() => {
      expect(
        screen.getByText('Ocurrió un error al guardar. Intente nuevamente.')
      ).toBeInTheDocument();
    });
  });

  it('should show error when CV file type is not allowed', async () => {
    render(<AddCandidateForm onSuccess={jest.fn()} />);
    fillRequiredFields();

    const file = new File(['content'], 'photo.jpg', { type: 'image/jpeg' });
    const input = screen.getByLabelText(/cv/i);
    Object.defineProperty(input, 'files', { value: [file], configurable: true });
    fireEvent.change(input);
    fireEvent.click(screen.getByRole('button', { name: /guardar/i }));

    await waitFor(() => {
      expect(screen.getByText(/only pdf and docx files are accepted/i)).toBeInTheDocument();
    });
    expect(mockCreateCandidate).not.toHaveBeenCalled();
  });

  it('should show error when CV file exceeds 5 MB', async () => {
    render(<AddCandidateForm onSuccess={jest.fn()} />);
    fillRequiredFields();

    const largeFile = new File([new ArrayBuffer(6 * 1024 * 1024)], 'large.pdf', {
      type: 'application/pdf',
    });
    const input = screen.getByLabelText(/cv/i);
    Object.defineProperty(input, 'files', { value: [largeFile], configurable: true });
    fireEvent.change(input);
    fireEvent.click(screen.getByRole('button', { name: /guardar/i }));

    await waitFor(() => {
      expect(screen.getByText(/file size must not exceed 5 mb/i)).toBeInTheDocument();
    });
    expect(mockCreateCandidate).not.toHaveBeenCalled();
  });

  it('should accept a valid PDF file and submit successfully', async () => {
    mockCreateCandidate.mockResolvedValueOnce(mockCandidate);
    render(<AddCandidateForm onSuccess={jest.fn()} />);
    fillRequiredFields();

    const validFile = new File(['pdf content'], 'cv.pdf', { type: 'application/pdf' });
    const input = screen.getByLabelText(/cv/i);
    Object.defineProperty(input, 'files', { value: [validFile], configurable: true });
    fireEvent.change(input);
    fireEvent.click(screen.getByRole('button', { name: /guardar/i }));

    await waitFor(() => {
      expect(screen.getByText('Candidato añadido exitosamente')).toBeInTheDocument();
    });
    expect(mockCreateCandidate).toHaveBeenCalledTimes(1);
  });

  it('should disable submit button while submitting', async () => {
    mockCreateCandidate.mockImplementation(
      () => new Promise((resolve) => setTimeout(() => resolve(mockCandidate), 100))
    );
    render(<AddCandidateForm onSuccess={jest.fn()} />);

    fillRequiredFields();
    fireEvent.click(screen.getByRole('button', { name: /guardar/i }));

    await waitFor(() =>
      expect(screen.getByRole('button', { name: /guardando/i })).toBeDisabled()
    );
    await waitFor(() =>
      expect(screen.getByText('Candidato añadido exitosamente')).toBeInTheDocument()
    );
  });
});
