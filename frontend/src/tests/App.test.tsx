import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import App from '../App';

jest.mock('../services/candidateService', () => ({
  createCandidate: jest.fn(),
}));

describe('App', () => {
  it('should render the ATS dashboard header', () => {
    render(<App />);
    expect(screen.getByText(/LTI/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /add candidate/i })).toBeInTheDocument();
  });

  it('should show the candidate form when Add candidate button is clicked', () => {
    render(<App />);
    expect(screen.queryByRole('heading', { name: /add candidate/i })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /add candidate/i }));

    expect(screen.getByRole('heading', { name: /add candidate/i })).toBeInTheDocument();
  });

  it('should hide the form when Cancel is clicked', async () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /add candidate/i }));
    expect(screen.getByRole('heading', { name: /add candidate/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /cancelar/i }));

    await waitFor(() => {
      expect(screen.queryByRole('heading', { name: /add candidate/i })).not.toBeInTheDocument();
    });
  });

  it('should hide the form after a successful submission', async () => {
    const { createCandidate } = await import('../services/candidateService');
    (createCandidate as jest.Mock).mockResolvedValueOnce({
      id: 1, firstName: 'Jane', lastName: 'Smith', email: 'jane@example.com',
      phone: null, address: null, education: null, workExperience: null,
      cvFileName: null, cvFileType: null,
      createdAt: '2026-05-01T00:00:00.000Z', updatedAt: '2026-05-01T00:00:00.000Z',
    });

    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /add candidate/i }));

    fireEvent.change(screen.getByLabelText(/first name/i), { target: { value: 'Jane' } });
    fireEvent.change(screen.getByLabelText(/last name/i), { target: { value: 'Smith' } });
    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'jane@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: /guardar/i }));

    await waitFor(() => {
      expect(screen.queryByRole('heading', { name: /add candidate/i })).not.toBeInTheDocument();
    });
  });
});
