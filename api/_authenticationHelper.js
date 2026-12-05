import jwt from 'jsonwebtoken';

const tokenExpiration = '7d';

export function createAuthenticationToken(userRecord) {
  return jwt.sign(
    {
      userId: userRecord.id,
      email: userRecord.email,
      displayName: userRecord.displayName
    },
    process.env.JWT_SECRET,
    { expiresIn: tokenExpiration }
  );
}

export function verifyAuthenticationToken(request) {
  const authorizationHeader = request.headers.authorization;
  if (!authorizationHeader || !authorizationHeader.startsWith('Bearer ')) {
    return null;
  }

  const authenticationToken = authorizationHeader.split(' ')[1];
  try {
    return jwt.verify(authenticationToken, process.env.JWT_SECRET);
  } catch (error) {
    return null;
  }
}