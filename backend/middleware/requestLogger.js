/**
 * Logs every HTTP request after the response finishes:
 * [METHOD] [PATH] [STATUS] [RESPONSE-TIME ms]
 */
const requestLogger = (req, res, next) => {
  const startTime = process.hrtime.bigint();

  res.on('finish', () => {
    const elapsedNs = process.hrtime.bigint() - startTime;
    const responseTimeMs = (Number(elapsedNs) / 1e6).toFixed(2);
    console.log(`[${req.method}] [${req.originalUrl}] [${res.statusCode}] [${responseTimeMs} ms]`);
  });

  next();
};

module.exports = requestLogger;
