const app = require('./app');

const port = Number(process.env.PORT) || 3000;
app.listen(port, () => console.log(`Catalogue đang chạy: http://localhost:${port}`))
  .on('error', (err) => {
    console.error(err.code === 'EADDRINUSE' ? `Cổng ${port} đang bận. Thử: PORT=3001 npm start` : err);
    process.exit(1);
  });
