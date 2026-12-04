import { enableCors } from './_db.js';

export default function handler(req, res) {
  if (enableCors(req, res)) return;
  res.status(200).json({
    status: 'success',
    message: 'Aligned Creation Engine API is connected and responding.',
    serverTime: new Date().toISOString(),
    environment: {
      nodeVersion: process.version,
      requestMethod: req.method
    }
  });
}