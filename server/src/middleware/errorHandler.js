export function errorHandler(err, req, res, next) {
  console.error('API Error:', err.message, err.stack);

  if (err.status) {
    return res.status(err.status).json({ error: err.message });
  }

  if (err.code === '23503') { // Foreign key violation
    return res.status(400).json({ error: 'Referenced resource not found' });
  }

  if (err.code === '23505') { // Unique violation
    return res.status(409).json({ error: 'Resource already exists' });
  }

  res.status(500).json({ error: 'Internal server error' });
}
