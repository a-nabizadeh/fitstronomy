// Both forms use the same Web3Forms JSON contract. Keep answers until delivery is confirmed.
async function sendCoachingForm(endpoint, formData) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      body: formData,
      headers: { Accept: 'application/json' },
      credentials: 'omit',
      redirect: 'error',
      referrerPolicy: 'strict-origin-when-cross-origin',
      signal: controller.signal,
    });
    if (!response.ok || (await response.json())?.success !== true) {
      throw new Error('Delivery was not confirmed.');
    }
  } finally {
    clearTimeout(timeout);
  }
}
