const base = import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api';
export type Ticket = { id:string; customerName:string; customerEmail:string; category:string; priority:'Low'|'Medium'|'High'; status:'Open'|'In Progress'|'Resolved'; description:string; dueDate:string; createdAt:string; updatedAt:string };
export type TicketInput = Omit<Ticket, 'id'|'createdAt'|'updatedAt'>;
let token = localStorage.getItem('support_token');
export const setToken = (value: string | null) => { token = value; value ? localStorage.setItem('support_token', value) : localStorage.removeItem('support_token'); };
export class ApiError extends Error { constructor(message: string, public fields?: Record<string,string>) { super(message); } }
async function request<T>(path: string, options: RequestInit = {}): Promise<T> { const response = await fetch(`${base}${path}`, { ...options, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers } }); const body = response.status === 204 ? null : await response.json(); if (!response.ok) throw new ApiError(body?.error?.message ?? 'Request failed.', body?.error?.fields); return body.data; }
export const api = {
  login: (username:string, password:string) => request<{token:string;user:{id:string;username:string}}>('/auth/login', { method:'POST', body:JSON.stringify({username,password}) }),
  summary: () => request<{total:number;open:number;overdue:number;resolved:number}>('/dashboard/summary'),
  tickets: async (query: URLSearchParams) => { const response = await fetch(`${base}/tickets?${query}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} }); const body = await response.json(); if (!response.ok) throw new ApiError(body?.error?.message ?? 'Request failed.'); return body as {data:Ticket[];meta:{page:number;pageSize:number;total:number;totalPages:number}}; },
  create: (input:TicketInput) => request<Ticket>('/tickets',{method:'POST',body:JSON.stringify(input)}),
  update: (id:string, input:Partial<TicketInput>) => request<Ticket>(`/tickets/${id}`,{method:'PATCH',body:JSON.stringify(input)}),
  remove: (id:string) => request<void>(`/tickets/${id}`,{method:'DELETE'}),
  activity: (id:string) => request<any[]>(`/tickets/${id}/activity`),
  exportCsv: async (query:URLSearchParams) => { const response = await fetch(`${base}/tickets/export.csv?${query}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} }); if(!response.ok) throw new ApiError('Could not export tickets.'); return response.blob(); },
};
