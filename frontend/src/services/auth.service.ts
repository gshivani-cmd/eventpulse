import { apiClient } from './api';
import { User } from '../types';

export interface AuthPayload {
  user: User;
  token: string;
}

export async function registerUser(payload: {
  name: string;
  email: string;
  password: string;
}): Promise<AuthPayload> {
  const res = await apiClient.post<{ success: boolean; data: AuthPayload }>(
    '/auth/register',
    payload,
  );
  return res.data.data;
}

export async function loginUser(payload: {
  email: string;
  password: string;
}): Promise<AuthPayload> {
  const res = await apiClient.post<{ success: boolean; data: AuthPayload }>('/auth/login', payload);
  return res.data.data;
}

export async function fetchCurrentUser(): Promise<User> {
  const res = await apiClient.get<{ success: boolean; data: { user: User } }>('/auth/me');
  return res.data.data.user;
}
