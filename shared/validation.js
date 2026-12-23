// Entry rules used by both the client (to show the message beside the field) and
// the server (to refuse the request), so the two always agree. The server check
// is the one that counts.

// Nothing on the farm is older than this; an earlier date is a mistyped year ("0202").
export const EARLIEST_DATE = "2000-01-01";

export const isTooOld = (dateKey) => dateKey < EARLIEST_DATE;
export const TOO_OLD_MESSAGE = "Check the year: the date cannot be before 2000.";

// Money is kept to two decimal places; more would be rounded without saying so.
export const hasTwoDecimalsAtMost = (amount) => Number(amount.toFixed(2)) === amount;

export const MIN_PASSWORD_LENGTH = 8;

// Passwords with a letter and a number that are still among the first guessed.
const COMMON_PASSWORDS = new Set([
  "password1", "password12", "password123", "passw0rd", "p@ssw0rd", "qwerty12", "qwerty123", "qwerty1234",
  "abcd1234", "abc12345", "abc123456", "1q2w3e4r", "1qaz2wsx", "q1w2e3r4", "admin123", "admin1234",
  "welcome1", "welcome123", "letmein1", "letmein123", "iloveyou1", "changeme1", "changeme123", "farm1234", "poultry1", "poultry123",
]);

// What is wrong with a new password, or "" when it is fine. Only for setting a
// password: signing in must keep accepting passwords set before these rules.
export function passwordProblem(password) {
  if (password.length < MIN_PASSWORD_LENGTH) return `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
  if (!/\p{L}/u.test(password) || !/\d/.test(password)) return "Use at least one letter and one number.";
  if (COMMON_PASSWORDS.has(password.toLowerCase())) return "This password is too easy to guess. Choose another.";
  return "";
}
