import pool, { enableCors } from './_db.js';

export default async function handler(req, res) {
  if (enableCors(req, res)) return;
  try {
    const [rows] = await pool.query(`
      SELECT i.id, i.title, i.category, i.status,
             COUNT(c.id) AS totalNodes,
             SUM(CASE WHEN c.is_aligned = 1 THEN 1 ELSE 0 END) AS alignedNodes
      FROM intentions i
      LEFT JOIN chakra_nodes c ON i.id = c.intention_id
      GROUP BY i.id
      ORDER BY i.created_at DESC
    `);
    const data = rows.map((intent) => {
      const total = Number(intent.totalNodes) || 7;
      const aligned = Number(intent.alignedNodes) || 0;
      return {
        ...intent,
        totalNodes: total,
        alignedNodes: aligned,
        progressPercentage: Math.round((aligned / total) * 100)
      };
    });
    res.status(200).json({ status: 'success', data });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
}