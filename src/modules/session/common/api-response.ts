export interface ApiResponseShape<T = any> {
  message: string;
  status: number;
  data?: T;
  token?: string;
  meta?: any;
}

export function successResponse<T = any>(
  data: T,
  message: string,
  includeData = true,
  token = '',
  paginate = false,
  code = 200,
): ApiResponseShape<T> {
  const response: ApiResponseShape<T> = { message, status: code };
  if (includeData && token) {
    response.data = data;
    response.token = token;
  } else if (includeData) {
    response.data = (data as any) ?? [];
    if (paginate && (data as any)?.total) {
      response.meta = {
        total: (data as any).total?.(),
        per_page: (data as any).perPage?.(),
        current_page: (data as any).currentPage?.(),
        last_page: (data as any).lastPage?.(),
      };
    }
  }
  return response;
}

export function errorResponse(message: string, code = 404) {
  return { error: message, status: code } as const;
}

export async function tryCatch<T>(cb: () => Promise<T> | T, errorMessage = 'An unexpected error occurred') {
  try {
    return await cb();
  } catch (e: any) {
    return errorResponse(`${errorMessage}: ${e?.message ?? 'Unknown error'}`, 500);
  }
}
