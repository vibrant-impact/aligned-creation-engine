import pool, { enableCors } from './_db.js';

export default async function handler(req, res) {
  if (enableCors(req, res)) return;
  const apiKey = process.env.GEMINI_API_KEY || '';

  if (req.method === 'GET') {
    const intentionId = Number(req.query?.intention_id || 0);
    if (intentionId <= 0) {
      return res.status(400).json({ status: 'error', message: 'Valid intention_id required.' });
    }
    try {
      const [rows] = await pool.execute(
        `SELECT id, intention_id AS intentionId, limiting_belief AS limitingBelief,
                reframed_affirmation AS reframedAffirmation, action_anchor AS actionAnchor,
                created_at AS createdAt
         FROM belief_transformations
         WHERE intention_id = ?
         ORDER BY id DESC`,
        [intentionId]
      );
      return res.status(200).json({ status: 'success', data: rows });
    } catch (error) {
      return res.status(500).json({ status: 'error', message: error.message });
    }
  }

  const intentionId = Number(req.body?.intentionId || 0);
  const intentionTitle = String(req.body?.intentionTitle || 'Current Goal').trim();
  const limitingBelief = String(req.body?.limitingBelief || '').trim();
  if (intentionId <= 0 || !limitingBelief) {
    return res.status(400).json({ status: 'error', message: 'intentionId and limitingBelief are required.' });
  }

  let parsed = {
    affirmation: `I wield the discernment and authority to advance '${intentionTitle}'. My uncertainty dissolves through aligned action.`,
    actionAnchor: 'Dedicate 15 focused minutes today to implement the smallest viable proof-of-work step.'
  };

  if (apiKey) {
    try {
      const prompt = `You are the Solar Plexus alchemical engine for the 'Aligned Creation Engine'. The user is pursuing the intention: '${intentionTitle}'. They hold a disempowering doubt/fear/limiting belief: '${limitingBelief}'. Transmute this belief into an unshakeable, sovereign affirmation and identify one concrete kinetic micro-action anchor. You MUST reply ONLY with a valid JSON object matching this schema: {"affirmation": "...", "actionAnchor": "..."}`;
      const geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: 'application/json', temperature: 0.7 }
          })
        }
      );
      if (geminiRes.ok) {
        const json = await geminiRes.json();
        const text = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        const aiJson = JSON.parse(text);
        if (aiJson.affirmation) parsed = aiJson;
      }
    } catch (_) {}
  }

  try {
    const [result] = await pool.execute(
      'INSERT INTO belief_transformations (intention_id, limiting_belief, reframed_affirmation, action_anchor) VALUES (?, ?, ?, ?)',
      [intentionId, limitingBelief, parsed.affirmation, parsed.actionAnchor]
    );
    res.status(200).json({
      status: 'success',
      data: {
        id: result.insertId,
        intentionId,
        limitingBelief,
        reframedAffirmation: parsed.affirmation,
        actionAnchor: parsed.actionAnchor
      }
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
}