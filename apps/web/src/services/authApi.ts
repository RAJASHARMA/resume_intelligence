type RegisterDto = { name: string; email: string; password: string };
type LoginDto = { email: string; password: string };
type AuthErrorResponseDto = {
  message?: string;
  errors?: Array<{ field: string; message: string }>;
};
type RegisterResponseDto = { message?: string };
type LoginResponseDto = { message?: string; data?: { token?: string } };

type AuthResponse =
  RegisterResponseDto | LoginResponseDto | AuthErrorResponseDto;

const apiUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:5000';

export const getAuthTokenExpiry = (): number | null => {
  const token = localStorage.getItem('authToken');
  if (!token) return null;

  try {
    const payload = token.split('.')[1];
    if (!payload) return 0;
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const decoded = JSON.parse(atob(base64)) as { exp?: unknown };
    return typeof decoded.exp === 'number' ? decoded.exp * 1000 : 0;
  } catch {
    return 0;
  }
};

export const hasValidAuthToken = () => {
  const expiry = getAuthTokenExpiry();
  if (expiry === null) return false;
  if (expiry <= Date.now()) {
    localStorage.removeItem('authToken');
    return false;
  }
  return true;
};

export const expireAuthSession = () => {
  localStorage.removeItem('authToken');
  window.dispatchEvent(new Event('auth:expired'));
};

const postAuthRequest = async <
  T extends RegisterResponseDto | LoginResponseDto,
>(
  path: string,
  body: RegisterDto | LoginDto,
): Promise<T> => {
  const response = await fetch(`${apiUrl}/api/auth/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const result = (await response.json()) as AuthResponse;
  if (!response.ok) {
    const errorResponse = result as AuthErrorResponseDto;
    const validationDetails = errorResponse.errors
      ?.map((error) => error.message)
      .join(' ');
    throw new Error(
      validationDetails ||
        errorResponse.message ||
        (path === 'register' ? 'Registration failed.' : 'Could not sign in.'),
    );
  }

  return result as T;
};

export const registerAccount = async (input: RegisterDto) => {
  const result = await postAuthRequest<RegisterResponseDto>('register', input);
  return { message: result.message || 'Your account has been created.' };
};

export const signIn = async (input: LoginDto) => {
  const result = await postAuthRequest<LoginResponseDto>('login', input);
  if (result.data?.token) {
    localStorage.setItem('authToken', result.data.token);
    window.dispatchEvent(new Event('auth:updated'));
  }

  return { message: result.message || 'You are signed in.' };
};
