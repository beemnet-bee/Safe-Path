import { api, setToken } from "./api";

export interface AccountInfo {
  role: "org" | "admin";
  id: string;
  name: string;
  email?: string;
  emailVerified?: boolean;
  position?: string;
  organization?: {
    id: string;
    slug: string;
    name: string;
    status: string;
    verifiedAt: string | null;
    rejectionReason?: string | null;
    categorySlug?: string;
    description?: string;
    region?: string;
    city?: string;
    address?: string | null;
    phone?: string | null;
    website?: string | null;
    logoUrl?: string | null;
    coverUrl?: string | null;
  };
}

export const authService = {
  async login(email: string, password: string) {
    const res = await api<{ token: string; account: AccountInfo }>("/auth/login", {
      method: "POST",
      body: { email, password },
    });
    setToken(res.token);
    return res.account;
  },
  async me() {
    const res = await api<{ role: "org" | "admin"; account: AccountInfo }>("/auth/me");
    return res.account;
  },
  async logout() {
    try {
      await api("/auth/logout", { method: "POST" });
    } catch {
      /* ignore */
    }
    setToken(null);
  },
  async registerOrg(payload: unknown) {
    return api<{
      organization: { id: string; slug: string; name: string; status: string };
      message: string;
      emailVerification: { demoVerificationUrl: string; note: string };
    }>("/auth/register", { method: "POST", body: payload });
  },
  async verifyEmail(token: string) {
    return api<{ ok: boolean; message: string }>("/auth/verify-email", {
      method: "POST",
      body: { token },
    });
  },
};
