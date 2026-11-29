export type DomainErrorCode =
  | "VALIDATION_ERROR"
  | "ROUTE_NOT_FOUND"
  | "ROUTING_UNAVAILABLE"
  | "ELEVATION_UNAVAILABLE"
  | "NUTRITION_UNAVAILABLE"
  | "TRAILS_UNAVAILABLE"
  | "EMAIL_TAKEN"
  | "INVALID_CREDENTIALS"
  | "FORBIDDEN"
  | "WALK_PLAN_NOT_FOUND"
  | "WALK_PLAN_ALREADY_COMPLETED"
  | "PROFILE_INCOMPLETE"
  | "DATABASE_UNAVAILABLE"
  | "AUTH_UNAVAILABLE";

export class DomainError extends Error {
  constructor(
    public code: DomainErrorCode,
    message: string,
    public details?: { field: string; message: string }[],
  ) {
    super(message);
  }
}
