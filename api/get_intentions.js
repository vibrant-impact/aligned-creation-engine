import databasePool, { enableCors } from './_db.js';
import { verifyAuthenticationToken } from './_authenticationHelper.js';

export default async function handler(request, response) {
  if (enableCors(request, response)) return;

  if (request.method !== 'GET') {
    return response.status(405).json({ status: 'error', message: 'Method not allowed.' });
  }

  const authenticatedUser = verifyAuthenticationToken(request);
  if (!authenticatedUser) {
    return response.status(401).json({
      status: 'error',
      message: 'Authentication required. Please sign in.'
    });
  }

  try {
    const [intentionRows] = await databasePool.execute(
      `
        SELECT
          intention.id,
          intention.title,
          intention.category,
          intention.status,
          COUNT(chakraNode.id) AS totalNodes,
          SUM(CASE WHEN chakraNode.is_aligned = 1 THEN 1 ELSE 0 END) AS alignedNodes
        FROM intentions intention
        LEFT JOIN chakra_nodes chakraNode ON intention.id = chakraNode.intention_id
        WHERE intention.userId = ?
        GROUP BY intention.id
        ORDER BY intention.created_at DESC
      `,
      [authenticatedUser.userId]
    );

    const intentionsWithProgress = intentionRows.map((intention) => {
      const totalNodes = Number(intention.totalNodes) || 7;
      const alignedNodes = Number(intention.alignedNodes) || 0;
      return {
        ...intention,
        totalNodes,
        alignedNodes,
        progressPercentage: Math.round((alignedNodes / totalNodes) * 100)
      };
    });

    return response.status(200).json({
      status: 'success',
      data: intentionsWithProgress
    });
  } catch (databaseError) {
    console.error('Get intentions error:', databaseError);
    return response.status(500).json({
      status: 'error',
      message: 'Failed to load intentions.'
    });
  }
}