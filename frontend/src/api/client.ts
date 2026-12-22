import axios, { AxiosError } from "axios";
import type {
  ChannelStatus,
  DeliveryMethod,
  MediaItem,
  PublicWishData,
  Recipient,
  RecipientPayload,
  ScheduledWish,
  ScheduledWishPayload,
  Template,
  TemplatePayload,
  TokenResponse,
  UpcomingBirthdayItem,
  User,
  UserRole,
  WishStatus,
} from "../types";

const TOKEN_STORAGE_KEY = "wish_master_token";

export const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:8000"
).replace(/\/+$/, "");

export function resolveMediaUrl(url: string): string {
  if (!url) return "";
  if (
    url.startsWith("https://") ||
    url.startsWith("http://") ||
    url.startsWith("data:") ||
    url.startsWith("blob:")
  ) {
    return url;
  }
  const normalizedPath = url.startsWith("/") ? url : `/${url}`;
  return `${API_BASE_URL}${normalizedPath}`;
}

export const apiClient = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  headers: {
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function extractApiError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const axiosErr = error as AxiosError<{ detail?: string | Array<{ msg: string }> }>;
    const detail = axiosErr.response?.data?.detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail) && detail.length > 0) {
      return detail.map((d) => d.msg).join(", ");
    }
    return axiosErr.message || "Request failed";
  }
  return error instanceof Error ? error.message : "An unexpected error occurred";
}

// Auth
export const authApi = {
  register: async (email: string, password: string): Promise<TokenResponse> => {
    const { data } = await apiClient.post<TokenResponse>("/auth/register", { email, password });
    return data;
  },
  login: async (email: string, password: string): Promise<TokenResponse> => {
    const { data } = await apiClient.post<TokenResponse>("/auth/login", { email, password });
    return data;
  },
  me: async (): Promise<User> => {
    const { data } = await apiClient.get<User>("/auth/me");
    return data;
  },
};

// Recipients
export const recipientsApi = {
  list: async (): Promise<Recipient[]> => {
    const { data } = await apiClient.get<Recipient[]>("/recipients");
    return data;
  },
  create: async (payload: RecipientPayload): Promise<Recipient> => {
    const { data } = await apiClient.post<Recipient>("/recipients", payload);
    return data;
  },
  update: async (id: number, payload: Partial<RecipientPayload>): Promise<Recipient> => {
    const { data } = await apiClient.put<Recipient>(`/recipients/${id}`, payload);
    return data;
  },
  remove: async (id: number): Promise<void> => {
    await apiClient.delete(`/recipients/${id}`);
  },
};

// Templates
export const templatesApi = {
  list: async (category?: string): Promise<Template[]> => {
    const { data } = await apiClient.get<Template[]>("/templates", {
      params: category ? { category } : undefined,
    });
    return data;
  },
  create: async (payload: TemplatePayload): Promise<Template> => {
    const { data } = await apiClient.post<Template>("/templates", payload);
    return data;
  },
  update: async (id: number, payload: Partial<TemplatePayload>): Promise<Template> => {
    const { data } = await apiClient.put<Template>(`/templates/${id}`, payload);
    return data;
  },
  remove: async (id: number): Promise<void> => {
    await apiClient.delete(`/templates/${id}`);
  },
};

// Wishes
export const wishesApi = {
  list: async (): Promise<ScheduledWish[]> => {
    const { data } = await apiClient.get<ScheduledWish[]>("/wishes");
    return data;
  },
  upcoming: async (): Promise<UpcomingBirthdayItem[]> => {
    const { data } = await apiClient.get<UpcomingBirthdayItem[]>("/wishes/upcoming");
    return data;
  },
  create: async (payload: ScheduledWishPayload): Promise<ScheduledWish> => {
    const { data } = await apiClient.post<ScheduledWish>("/wishes", payload);
    return data;
  },
  remove: async (id: number): Promise<void> => {
    await apiClient.delete(`/wishes/${id}`);
  },
  getPublic: async (slug: string): Promise<PublicWishData> => {
    const { data } = await apiClient.get<PublicWishData>(`/wishes/public/${encodeURIComponent(slug)}`);
    return data;
  },
  sendTestEmail: async (toEmail: string): Promise<{ success: boolean; message: string }> => {
    const { data } = await apiClient.post<{ success: boolean; message: string }>("/wishes/test-email", {
      to_email: toEmail,
    });
    return data;
  },
  sendNow: async (
    wishId: number,
    channel?: DeliveryMethod
  ): Promise<{
    success: boolean;
    status: WishStatus;
    email_status: ChannelStatus;
    sms_status: ChannelStatus;
    email_error?: string | null;
    sms_error?: string | null;
    message: string;
    wish: ScheduledWish;
  }> => {
    const { data } = await apiClient.post<{
      success: boolean;
      status: WishStatus;
      email_status: ChannelStatus;
      sms_status: ChannelStatus;
      email_error?: string | null;
      sms_error?: string | null;
      message: string;
      wish: ScheduledWish;
    }>(`/wishes/${wishId}/send-now`, channel ? { channel } : {});
    return data;
  },
};

// Media Uploads
export const mediaApi = {
  upload: async (file: File): Promise<MediaItem> => {
    const formData = new FormData();
    formData.append("file", file);
    const { data } = await apiClient.post<{ type: "image" | "video"; url: string }>("/media/upload", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return { type: data.type, url: data.url, caption: "" };
  },
};

// Superadmin
export const adminApi = {
  listUsers: async (): Promise<User[]> => {
    const { data } = await apiClient.get<User[]>("/admin/users");
    return data;
  },
  updateUserRole: async (userId: number, role: UserRole): Promise<User> => {
    const { data } = await apiClient.patch<User>(`/admin/users/${userId}/role`, null, {
      params: { role },
    });
    return data;
  },
  listFailedWishes: async (): Promise<ScheduledWish[]> => {
    const { data } = await apiClient.get<ScheduledWish[]>("/admin/failed-wishes");
    return data;
  },
  retryWish: async (wishId: number): Promise<ScheduledWish> => {
    const { data } = await apiClient.post<ScheduledWish>(`/admin/wishes/${wishId}/retry`);
    return data;
  },
};
