import pool, { enableCors } from './_db.js';

export default async function handler(req, res) {
  if (enableCors(req, res)) return;
  const { title = '', category = '' } = req.body || {};
  if (!title.trim() || !category.trim()) {
    return res.status(400).json({ status: 'error', message: 'Both title and category are required.' });
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [result] = await connection.execute(
      "INSERT INTO intentions (title, category, status) VALUES (?, ?, 'active')",
      [title.trim(), category.trim()]
    );
    const newIntentId = result.insertId;
    const chakraNames = ['crown', 'third_eye', 'throat', 'heart', 'solar_plexus', 'sacral', 'root'];
    for (const chakraName of chakraNames) {
      await connection.execute(
        'INSERT INTO chakra_nodes (intention_id, chakra_name, diagnostic_score, is_aligned) VALUES (?, ?, 1, 0)',
        [newIntentId, chakraName]
      );
    }
    await connection.commit();
    res.status(201).json({
      status: 'success',
      message: 'Intention created and 7 chakra nodes initialized.',
      data: {
        id: newIntentId,
        title: title.trim(),
        category: category.trim(),
        status: 'active',
        totalNodes: 7,
        alignedNodes: 0,
        progressPercentage: 0
      }
    });
  } catch (error) {
    await connection.rollback();
    res.status(500).json({ status: 'error', message: error.message });
  } finally {
    connection.release();
  }
}