import fs from 'fs';
import { PrismaClient } from '@prisma/client';
import { ValidationError, ConflictError } from '../errors/AppError';

const prisma = new PrismaClient();

export interface CreateCandidateInput {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  address?: string;
  education?: string;
  workExperience?: string;
  cvFileName?: string;
  cvFileType?: string;
}

function validateInput(input: CreateCandidateInput): void {
  const errors: Array<{ field: string; message: string }> = [];
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!input.firstName?.trim()) {
    errors.push({ field: 'firstName', message: 'First name is required' });
  }
  if (!input.lastName?.trim()) {
    errors.push({ field: 'lastName', message: 'Last name is required' });
  }
  if (!input.email?.trim()) {
    errors.push({ field: 'email', message: 'Email is required' });
  } else if (!emailRegex.test(input.email.trim())) {
    errors.push({ field: 'email', message: 'Invalid email format' });
  }

  if (errors.length > 0) {
    throw new ValidationError(errors);
  }
}

function deleteFile(filePath: string): void {
  fs.unlink(filePath, (err) => {
    if (err) {
      console.error(`Failed to delete orphan file: ${filePath}`, err.message);
    }
  });
}

export async function createCandidate(
  input: CreateCandidateInput,
  uploadedFilePath?: string
): Promise<any> {
  validateInput(input);

  try {
    const candidate = await prisma.candidate.create({
      data: {
        firstName: input.firstName.trim(),
        lastName: input.lastName.trim(),
        email: input.email.trim().toLowerCase(),
        phone: input.phone?.trim() ?? null,
        address: input.address?.trim() ?? null,
        education: input.education?.trim() ?? null,
        workExperience: input.workExperience?.trim() ?? null,
        cvFileName: input.cvFileName ?? null,
        cvFileType: input.cvFileType ?? null,
      },
    });
    return candidate;
  } catch (error: any) {
    if (uploadedFilePath) {
      deleteFile(uploadedFilePath);
    }
    if (error?.code === 'P2002') {
      throw new ConflictError('A candidate with this email already exists');
    }
    throw error;
  }
}
