export type Role = 'employee' | 'agent' | 'admin';
export type Status = 'open' | 'in_progress' | 'resolved' | 'closed';
export type Priority = 'low' | 'medium' | 'high';
export interface User { id: string; name: string; email: string; role: Role; createdAt: string }
export interface Person { _id: string; name: string; email: string; role: Role }
export interface Comment { _id: string; text: string; author: Person; createdAt: string }
export interface Ticket { id: string; _id: string; title: string; description: string; priority: Priority; status: Status; createdBy: Person; assignedTo: Person | null; comments: Comment[]; createdAt: string; updatedAt: string }
export interface Page<T> { items: T[]; total: number; page: number; limit: number; totalPages: number }
export interface TicketStats { total: number; byStatus: Record<Status, number>; byPriority: Record<Priority, number>; recent: Pick<Ticket, 'id' | 'title' | 'status' | 'priority' | 'createdAt'>[] }
export interface UserStats { total: number; byRole: Record<Role, number> }
export interface ApiResponse<T> { success: true; message: string; data: T }
export interface ApiError { success: false; message: string; code: string }
