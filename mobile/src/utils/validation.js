const EMAIL_REGEX = /^\S+@\S+\.\S+$/;

export function validateEmail(email) {
  const value = String(email || '').trim();
  if (!value) return 'Email address is required.';
  if (!EMAIL_REGEX.test(value)) return 'Please enter a valid email address.';
  return null;
}

export function validateLoginForm({ email, password }) {
  const errors = {};
  const emailErr = validateEmail(email);
  if (emailErr) errors.email = emailErr;
  if (!String(password || '')) {
    errors.password = 'Password is required.';
  }
  return errors;
}

export function validateRegisterForm({ name, email, password, confirmPassword }) {
  const errors = {};
  const trimmedName = String(name || '').trim();
  if (!trimmedName) {
    errors.name = 'Full name is required.';
  } else if (trimmedName.length > 100) {
    errors.name = 'Name must be 100 characters or fewer.';
  }

  const emailErr = validateEmail(email);
  if (emailErr) errors.email = emailErr;

  if (!password) {
    errors.password = 'Password is required.';
  } else if (password.length < 8) {
    errors.password = 'Password must be at least 8 characters long.';
  }

  if (confirmPassword !== undefined && confirmPassword !== password) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  return errors;
}

export function validateFeedbackForm({ type, subject, message }) {
  const errors = {};
  if (!type) errors.type = 'Please select a feedback category.';
  const trimmedSubject = String(subject || '').trim();
  if (!trimmedSubject) {
    errors.subject = 'Subject is required.';
  } else if (trimmedSubject.length > 120) {
    errors.subject = 'Subject must be 120 characters or fewer.';
  }

  const trimmedMessage = String(message || '').trim();
  if (!trimmedMessage) {
    errors.message = 'Message is required.';
  } else if (trimmedMessage.length > 2000) {
    errors.message = 'Message must be 2000 characters or fewer.';
  }

  return errors;
}
