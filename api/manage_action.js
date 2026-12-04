import pool, { enableCors } from './_db.js';

export default async function handler(req, res) {
  if (enableCors(req, res)) return;
  const payload = req.body || {};
  const actionType = payload.actionType || 'create';

  try {
    if (actionType === 'create') {
      const intentionId = Number(payload.intentionId || 0);
      const chakraStage = String(payload.chakraStage || 'solar_plexus').trim();
      const title = String(payload.title || '').trim();
      if (intentionId <= 0 || !title) {
        return res.status(400).json({ status: 'error', message: 'Missing intentionId or title' });
      }
      const [result] = await pool.execute(
        'INSERT INTO action_steps (intention_id, chakra_stage, title, is_completed) VALUES (?, ?, ?, 0)',
        [intentionId, chakraStage, title]
      );
      return res.status(200).json({
        status: 'success',
        data: { id: result.insertId, intentionId, chakraStage, title, isCompleted: false }
      });
    }

    if (actionType === 'toggle') {
      const actionId = Number(payload.actionId || 0);
      const isCompleted = payload.isCompleted ? 1 : 0;
      if (actionId <= 0) {
        return res.status(400).json({ status: 'error', message: 'Invalid actionId' });
      }
      await pool.execute('UPDATE action_steps SET is_completed = ? WHERE id = ?', [isCompleted, actionId]);
      return res.status(200).json({ status: 'success', message: 'Action updated successfully' });
    }

    res.status(400).json({ status: 'error', message: 'Unrecognized actionType' });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
}