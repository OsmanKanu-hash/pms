// An error that is safe to show to the user. Anything that is not an AppError
// is treated as a bug and reported as a generic 500.
export class AppError extends Error {
  constructor(status, message, details) {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.details = details;
  }

  static badRequest(message, details) {
    return new AppError(400, message, details);
  }

  // A problem with one field of a form. The form shows the message beside the
  // field with this name.
  static forField(field, message, status = 400) {
    return new AppError(status, message, [{ field, message }]);
  }

  static unauthorized(message = "Please sign in.") {
    return new AppError(401, message);
  }

  static forbidden(message = "You do not have permission to do this.") {
    return new AppError(403, message);
  }

  static notFound(message = "Not found.") {
    return new AppError(404, message);
  }

  static conflict(message) {
    return new AppError(409, message);
  }
}
