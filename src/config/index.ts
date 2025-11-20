export default () => ({
  port: Number(process.env.PORT || 3000),
  database: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 3306),
    username: process.env.DB_USERNAME || 'root',
    password: process.env.DB_PASSWORD || '',
    name: process.env.DB_NAME || 'health_orbit',
  },
  otp: {
    enabled: String(process.env.OTP_ENABLE || 'false').toLowerCase() === 'true',
  },
});


