export interface Candidate {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  address: string | null;
  education: string | null;
  workExperience: string | null;
  cvFileName: string | null;
  cvFileType: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ApiError {
  success: false;
  error: {
    message: string;
    code: string;
    details?: Array<{ field: string; message: string }>;
  };
}
