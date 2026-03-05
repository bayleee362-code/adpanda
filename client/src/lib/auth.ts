export function getToken(): string | null {
  return localStorage.getItem("adpanda_token");
}

export function setToken(token: string): void {
  localStorage.setItem("adpanda_token", token);
}

export function removeToken(): void {
  localStorage.removeItem("adpanda_token");
}

export function isAuthenticated(): boolean {
  return !!getToken();
}
