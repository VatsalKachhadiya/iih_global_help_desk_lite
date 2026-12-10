import { createApi, fetchBaseQuery, type BaseQueryFn, type FetchArgs, type FetchBaseQueryError } from '@reduxjs/toolkit/query/react';
import type { ApiResponse, Page, Priority, Role, Status, Ticket, TicketStats, User, UserStats } from '../types';

const rawBase = fetchBaseQuery({ baseUrl: '/api/v1', credentials: 'include' });
let csrf: string | undefined;
async function getCsrf(): Promise<string> {
  if (csrf) return csrf;
  const response = await fetch('/api/v1/auth/csrf', { credentials: 'include' });
  if (!response.ok) throw new Error('Unable to initialize security token');
  const body = await response.json() as ApiResponse<{ token: string }>;
  csrf = body.data.token;
  return csrf;
}
const baseQuery: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (args, api, options) => {
  const request: FetchArgs = typeof args === 'string' ? { url: args } : { ...args };
  const method = request.method?.toUpperCase() ?? 'GET';
  if (!['GET', 'HEAD'].includes(method)) {
    try { request.headers = { ...request.headers as Record<string, string>, 'x-csrf-token': await getCsrf() }; }
    catch { return { error: { status: 'FETCH_ERROR', error: 'Security token unavailable' } }; }
  }
  let result = await rawBase(request, api, options);
  if (result.error?.status === 403 && (result.error.data as { code?: string } | undefined)?.code === 'CSRF_DENIED') {
    csrf = undefined;
    request.headers = { ...request.headers as Record<string, string>, 'x-csrf-token': await getCsrf() };
    result = await rawBase(request, api, options);
  }
  return result;
};
export interface TicketFilters { search?: string; status?: Status | ''; priority?: Priority | ''; page: number; limit?: number }
export interface UserFilters { search?: string; role?: Role | ''; page: number; limit?: number }
export const api = createApi({
  reducerPath: 'api', baseQuery, tagTypes: ['Me', 'Tickets', 'Ticket', 'Users', 'TicketStats', 'UserStats'],
  endpoints: builder => ({
    getMe: builder.query<ApiResponse<User>, void>({ query: () => '/auth/me', providesTags: ['Me'] }),
    signup: builder.mutation<ApiResponse<User>, { name: string; email: string; password: string }>({ query: body => ({ url: '/auth/signup', method: 'POST', body }), invalidatesTags: ['Me'] }),
    login: builder.mutation<ApiResponse<User>, { email: string; password: string }>({ query: body => ({ url: '/auth/login', method: 'POST', body }), invalidatesTags: ['Me'] }),
    logout: builder.mutation<ApiResponse<null>, void>({ query: () => ({ url: '/auth/logout', method: 'POST' }), invalidatesTags: ['Me', 'Tickets', 'Users', 'TicketStats', 'UserStats'] }),
    getTickets: builder.query<ApiResponse<Page<Ticket>>, TicketFilters>({ query: params => ({ url: '/tickets', params: Object.fromEntries(Object.entries(params).filter(([, value]) => value !== '' && value !== undefined)) }), providesTags: ['Tickets'] }),
    getTicketStats: builder.query<ApiResponse<TicketStats>, void>({ query: () => '/tickets/stats', providesTags: ['TicketStats'] }),
    getTicket: builder.query<ApiResponse<Ticket>, string>({ query: id => `/tickets/${id}`, providesTags: (_result, _error, id) => [{ type: 'Ticket', id }] }),
    createTicket: builder.mutation<ApiResponse<Ticket>, { title: string; description: string; priority: Priority }>({ query: body => ({ url: '/tickets', method: 'POST', body }), invalidatesTags: ['Tickets', 'TicketStats'] }),
    updateStatus: builder.mutation<ApiResponse<Ticket>, { id: string; status: Status }>({ query: ({ id, status }) => ({ url: `/tickets/${id}/status`, method: 'PATCH', body: { status } }), invalidatesTags: (_r, _e, arg) => ['Tickets', 'TicketStats', { type: 'Ticket', id: arg.id }] }),
    assignToMe: builder.mutation<ApiResponse<Ticket>, string>({ query: id => ({ url: `/tickets/${id}/assign`, method: 'PATCH' }), invalidatesTags: (_r, _e, id) => ['Tickets', { type: 'Ticket', id }] }),
    addComment: builder.mutation<ApiResponse<Ticket>, { id: string; text: string }>({ query: ({ id, text }) => ({ url: `/tickets/${id}/comments`, method: 'POST', body: { text } }), invalidatesTags: (_r, _e, arg) => [{ type: 'Ticket', id: arg.id }] }),
    deleteTicket: builder.mutation<ApiResponse<null>, string>({ query: id => ({ url: `/tickets/${id}`, method: 'DELETE' }), invalidatesTags: (_r, _e, id) => ['Tickets', 'TicketStats', { type: 'Ticket', id }] }),
    getUsers: builder.query<ApiResponse<Page<User>>, UserFilters>({ query: params => ({ url: '/users', params: Object.fromEntries(Object.entries(params).filter(([, value]) => value !== '' && value !== undefined)) }), providesTags: ['Users'] }),
    getUserStats: builder.query<ApiResponse<UserStats>, void>({ query: () => '/users/stats', providesTags: ['UserStats'] }),
    updateRole: builder.mutation<ApiResponse<User>, { id: string; role: Role }>({ query: ({ id, role }) => ({ url: `/users/${id}/role`, method: 'PATCH', body: { role } }), invalidatesTags: ['Users', 'UserStats', 'Me'] }),
  }),
});
export const { useGetMeQuery, useSignupMutation, useLoginMutation, useLogoutMutation, useGetTicketsQuery, useGetTicketStatsQuery, useGetTicketQuery, useCreateTicketMutation, useUpdateStatusMutation, useAssignToMeMutation, useAddCommentMutation, useDeleteTicketMutation, useGetUsersQuery, useGetUserStatsQuery, useUpdateRoleMutation } = api;
export function errorMessage(error: unknown): string {
  if (typeof error === 'object' && error !== null) {
    if ('data' in error && typeof error.data === 'object' && error.data !== null && 'message' in error.data) return String(error.data.message);
    if ('error' in error) return String(error.error);
  }
  return 'Something went wrong. Please try again.';
}
