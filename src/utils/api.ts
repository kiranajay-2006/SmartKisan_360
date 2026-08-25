/**
 * Safely parses response JSON or throws a friendly, descriptive Error
 * if the server returns HTML (e.g. 404, 500 Vercel error pages) or invalid JSON.
 */
export async function safeFetchJson<T = any>(response: Response): Promise<T> {
  const contentType = response.headers.get('content-type') || '';
  
  if (contentType.includes('application/json')) {
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || data.message || `Request failed with status ${response.status}`);
    }
    return data as T;
  }

  // Handle non-JSON responses (e.g. HTML 404/500 error pages from Vercel or proxies)
  const text = await response.text();
  if (!response.ok) {
    if (response.status === 404) {
      throw new Error('API route not found (404). Please ensure the backend server/serverless function is running.');
    }
    if (response.status === 500) {
      throw new Error('Internal Server Error (500). Please check backend server logs.');
    }
    throw new Error(`Server error (${response.status}): ${text.substring(0, 100)}`);
  }

  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error('Received unexpected non-JSON response from server.');
  }
}
