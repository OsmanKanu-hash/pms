// Turns any thrown error into a JSON response. AppErrors carry their own status
// and a user-safe message; anything else is logged and reported as a 500.
import { sendJson } from "../core/http.js";
import { AppError } from "../utils/AppError.js";

// PostgreSQL error codes that mean the request was wrong, not the server.
const DATABASE_ERRORS = {
  "22P02": [404, "Not found."], // malformed id in the URL
  "23505": [409, "A record with these details already exists."],
  "23503": [409, "This record is linked to other records and cannot be changed this way."],
  "23514": [400, "One of the values is outside what the system allows. Check the numbers and dates, then try again."],
};

export function handleError(error, req, res) {
  if (res.headersSent) {
    res.end();
    return;
  }
  if (error instanceof AppError) {
    sendJson(res, error.status, { error: error.message, details: error.details });
    return;
  }
  const known = DATABASE_ERRORS[error?.code];
  if (known) {
    sendJson(res, known[0], { error: known[1] });
    return;
  }
  console.error(`${req.method} ${req.url} failed:`, error);
  if (/timeout/i.test(error?.message ?? "")) {
    sendJson(res, 504, { error: "The database took too long to respond. Please try again." });
    return;
  }
  sendJson(res, 500, { error: "Something went wrong on the server." });
}
