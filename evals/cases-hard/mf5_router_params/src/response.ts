export interface JsonResponse {
  status: number;
  body: string;
}

export function json(data: unknown, status = 200): JsonResponse {
  return { status, body: JSON.stringify(data) };
}
