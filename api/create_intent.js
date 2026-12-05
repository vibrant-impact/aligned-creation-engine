import databasePool, { enableCors } from './_db.js';
import { verifyAuthenticationToken } from './_authenticationHelper.js';

export default async function handler(request, response) {
  if (enableCors(request, response)) return;

  if (request.method !== 'POST') {
    return response.status(405).json({ status: 'error', message: 'Method not allowed.' });
  }

  const authenticatedUser = verifyAuthenticationToken(request);
  if (!authenticatedUser) {
    return response.status(401).json({
      status: 'error',
      message: 'Authentication required. Please sign in.'
    });
  }

  const title = (request.body?.title || '').trim();
  const category = (request.body?.category || '').trim();

  if (!title || !category) {
    return response.status(400).json({
      status: 'error',
      message: 'Both title and category are required.'
    });
  }

  const databaseConnection = await databasePool.getConnection();

  try {
    await databaseConnection.beginTransaction();

    const [intentResult] = await databaseConnection.execute(
      "INSERT INTO intentions (title, category, status, userId) VALUES (?, ?, 'active', ?)",
      [title, category, authenticatedUser.userId]
    );

    const newIntentionId = intentResult.insertId;

    const chakraNames = [
      'crown',
      'third_eye',
      'throat',
      'heart',
      'solar_plexus',
      'sacral',
      'root'
    ];

    for (const chakraName of chakraNames) {
      await databaseConnection.execute(
        'INSERT INTO chakra_nodes (intention_id, chakra_name, diagnostic_score, is_aligned) VALUES (?, ?, 1, 0)',
        [newIntentionId, chakraName]
      );
    }

    await databaseConnection.commit();

    return response.status(201).json({
      status: 'success',
      message: 'Intention created and 7 chakra nodes initialized.',
      data: {
        id: newIntentionId,
        title,
        category,
        status: 'active',
        totalNodes: 7,
        alignedNodes: 0,
        progressPercentage: 0
      }
    });
  } catch (databaseError) {
    await databaseConnection.rollback();
    console.error('Create intention error:', databaseError);
    return response.status(500).json({
      status: 'error',
      message: 'Failed to save intention.'
    });
  } finally {
    databaseConnection.release();
  }
}