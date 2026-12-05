import bcrypt from 'bcryptjs';
import databasePool, { enableCors } from './_db.js';
import { createAuthenticationToken } from './_authenticationHelper.js';

export default async function handler(request, response) {
  if (enableCors(request, response)) return;

  if (request.method !== 'POST') {
    return response.status(405).json({ status: 'error', message: 'Method not allowed.' });
  }

  const { displayName, email, password } = request.body || {};

  if (!displayName || !email || !password) {
    return response.status(400).json({
      status: 'error',
      message: 'Display name, email, and password are required.'
    });
  }

  const hasMinimumLength = password.length >= 8;
  const hasUppercaseLetter = /[A-Z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSymbol = /[^A-Za-z0-9]/.test(password);

  if (!hasMinimumLength || !hasUppercaseLetter || !hasNumber || !hasSymbol) {
    return response.status(400).json({
      status: 'error',
      message: 'Password must be at least 8 characters and include an uppercase letter, a number, and a symbol.'
    });
  }

  try {
    const normalizedEmail = email.trim().toLowerCase();

    const [existingUsers] = await databasePool.execute(
      'SELECT id FROM users WHERE email = ?',
      [normalizedEmail]
    );

    if (existingUsers.length > 0) {
      return response.status(409).json({
        status: 'error',
        message: 'An account with this email already exists.'
      });
    }

    const saltRounds = 12;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    const [insertResult] = await databasePool.execute(
      'INSERT INTO users (displayName, email, passwordHash) VALUES (?, ?, ?)',
      [displayName.trim(), normalizedEmail, passwordHash]
    );

    const newUser = {
      id: insertResult.insertId,
      displayName: displayName.trim(),
      email: normalizedEmail
    };

    const authenticationToken = createAuthenticationToken(newUser);

    return response.status(201).json({
      status: 'success',
      token: authenticationToken,
      user: newUser
    });
  } catch (error) {
    console.error('Registration error:', error);
    return response.status(500).json({
      status: 'error',
      message: 'Unable to create account right now.'
    });
  }
}