export class AppError extends Error {
  constructor(
    message: string,
    public readonly statusCode = 500,
    public readonly code = "INTERNAL_ERROR",
    public readonly details?: unknown
  ) {
    super(message);
  }
}

export const unauthorized = () => new AppError("Unauthorized", 401, "UNAUTHORIZED");
export const forbidden = () => new AppError("Forbidden", 403, "FORBIDDEN");
export const notFound = (entity: string) => new AppError(`${entity} not found`, 404, "NOT_FOUND");
