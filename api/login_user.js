import bcrypt from 'bcryptjs';
import databasePool, { enableCors } from './_db.js';
import { createAuthenticationToken } from './_authenticationHelper.js';

export default async function handler(request, response) {
  if (enableCors(request, response)) return;

  if (request.method !== 'POST') {
    return response.status(405).json({ status: 'error', message: 'Method not allowed.' });
  }

  const { email, password } = request.body || {};

  if (!email || !password) {
    return response.status(400).json({
      status: 'error',
      message: 'Email and password are required.'
    });
  }

  try {
    const normalizedEmail = email.trim().toLowerCase();

    const [matchingUsers] = await databasePool.execute(
      'SELECT id, displayName, email, passwordHash, personalMantra FROM users WHERE email = ?',
      [normalizedEmail]
    );

    if (matchingUsers.length === 0) {
      return response.status(401).json({
        status: 'error',
        message: 'Invalid email or password.'
      });
    }

    const userRecord = matchingUsers[0];
    const passwordMatches = await bcrypt.compare(password, userRecord.passwordHash);

    if (!passwordMatches) {
      return response.status(401).json({
        status: 'error',
        message: 'Invalid email or password.'
      });
    }

    const authenticationToken = createAuthenticationToken(userRecord);

    return response.status(200).json({
      status: 'success',
      token: authenticationToken,
      user: {
        id: userRecord.id,
        displayName: userRecord.displayName,
        email: userRecord.email,
        personalMantra: userRecord.personalMantra
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    return response.status(500).json({
      status: 'error',
      message: 'Unable to log in right now.'
    });
  }
}