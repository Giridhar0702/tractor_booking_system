const BASE_URL = process.env.API_URL || 'http://localhost:5000/api';

async function run() {
  try {
    const healthRes = await fetch(`${BASE_URL}/health`);
    console.log('GET /api/health ->', healthRes.status, await healthRes.json());

    const tractorsRes = await fetch(`${BASE_URL}/tractors`);
    const tractors = await tractorsRes.json();
    console.log('GET /api/tractors ->', tractorsRes.status, `(${Array.isArray(tractors) ? tractors.length : 0} tractors)`);

    const bookingsRes = await fetch(`${BASE_URL}/bookings`);
    const bookings = await bookingsRes.json();
    console.log('GET /api/bookings ->', bookingsRes.status, `(${Array.isArray(bookings) ? bookings.length : 0} bookings)`);
  } catch (e) {
    console.error('API Check Error:', e.message);
    process.exitCode = 1;
  }
}

run();
