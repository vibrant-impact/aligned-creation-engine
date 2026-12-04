import pool, { enableCors } from './_db.js';

export default async function handler(req, res) {
  if (enableCors(req, res)) return;
  const intentionId = Number(req.body?.id || req.query?.id || 0);
  if (!intentionId) {
    return res.status(400).json({ status: 'error', message: 'Missing intention ID in request payload.' });
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await connection.execute('DELETE FROM action_steps WHERE intention_id = ?', [intentionId]);
    await connection.execute('DELETE FROM belief_transformations WHERE intention_id = ?', [intentionId]);
    await connection.execute('DELETE FROM chakra_nodes WHERE intention_id = ?', [intentionId]);
    await connection.execute('DELETE FROM intentions WHERE id = ?', [intentionId]);
    await connection.commit();
    res.status(200).json({ status: 'success', message: 'Intention dissolved successfully.', deletedId: intentionId });
  } catch (error) {
    await connection.rollback();
    res.status(500).json({ status: 'error', message: error.message });
  } finally {
    connection.release();
  }
}