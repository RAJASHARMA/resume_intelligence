export type ResumeRecord = {
  id: string;
  originalFileName: string;
  mimeType: string;
  fileSize: number;
  candidateName: string | null;
  email: string | null;
  phone: string | null;
  location: string | null;
  totalExperience: number | null;
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  createdAt: string;
};

import { expireAuthSession } from './authApi';

type ApiError = { message?: string };

const apiUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:5000';

const getToken = () => {
  const token = localStorage.getItem('authToken');
  if (!token) throw new Error('Sign in to manage your resumes.');
  return token;
};

const errorMessage = async (response: Response) => {
  if (response.status === 401) {
    expireAuthSession();
    return 'Your session has expired. Please sign in again.';
  }

  try {
    const result = (await response.json()) as ApiError;
    return result.message || `Request failed (${response.status}).`;
  } catch {
    return `Request failed (${response.status}).`;
  }
};

export const listResumes = async (): Promise<ResumeRecord[]> => {
  const response = await fetch(`${apiUrl}/api/resumes`, {
    headers: { Authorization: `Bearer ${getToken()}` },
  });
  if (!response.ok) throw new Error(await errorMessage(response));

  const result = (await response.json()) as {
    success: true;
    data: ResumeRecord[];
  };
  return result.data;
};

export const uploadResume = async (file: File): Promise<ResumeRecord> => {
  const body = new FormData();
  body.append('resume', file);

  const response = await fetch(`${apiUrl}/api/resumes`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${getToken()}` },
    body,
  });
  if (!response.ok) throw new Error(await errorMessage(response));

  const result = (await response.json()) as {
    success: true;
    data: ResumeRecord;
  };
  return result.data;
};
