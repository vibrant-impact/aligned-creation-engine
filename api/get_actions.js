import pool, { enableCors } from './_db.js';

export default async function handler(req, res) {
  if (enableCors(req, res)) return;
  const intentionId = Number(req.query?.intention_id || 0);
  const chakraStage = String(req.query?.chakra_stage || 'solar_plexus').trim();
  if (intentionId <= 0) {
    return res.status(400).json({ status: 'error', message: 'Valid intention_id is required.' });
  }

  try {
    const [rows] = await pool.execute(
      `SELECT id, intention_id AS intentionId, chakra_stage AS chakraStage, title,
              is_completed AS isCompleted, created_at AS createdAt
       FROM action_steps
       WHERE intention_id = ? AND chakra_stage = ?
       ORDER BY id ASC`,
      [intentionId, chakraStage]
    );
    const data = rows.map((row) => ({ ...row, isCompleted: Boolean(row.isCompleted) }));
    res.status(200).json({ status: 'success', data });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
}