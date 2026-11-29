export type Scene = {
  id: string;
  project_id: string;
  position: number;
  title: string;
  narration: string;
  visual_prompt: string;
  duration_seconds: number;
};

export type Project = {
  id: string;
  title: string;
  topic: string;
  audience: string;
  status: string;
  created_at: string;
  updated_at: string;
  scenes: Scene[];
};

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
    cache: "no-store",
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.detail ?? `Request failed (${response.status})`);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export const api = {
  projects: () => request<Project[]>("/projects"),
  createProject: (data: { title: string; topic: string; audience: string }) => request<Project>("/projects", { method: "POST", body: JSON.stringify(data) }),
  deleteProject: (id: string) => request<void>(`/projects/${id}`, { method: "DELETE" }),
  generate: (id: string, data: { topic: string; audience: string; scene_count: number }) => request<Project>(`/projects/${id}/generate`, { method: "POST", body: JSON.stringify(data) }),
  updateScene: (projectId: string, scene: Scene) => request<Scene>(`/projects/${projectId}/scenes/${scene.id}`, { method: "PATCH", body: JSON.stringify(scene) }),
  createExport: (id: string) => request<{ id: string; status: string }>(`/projects/${id}/exports`, { method: "POST", body: JSON.stringify({ format: "mp4" }) }),
};
