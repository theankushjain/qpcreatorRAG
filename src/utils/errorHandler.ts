import { APIError } from '../types';

export function handleAPIError(response: Response): Promise<never> {
  return response.json().then((error: APIError) => {
    throw new Error(error.message || `API request failed with status ${response.status}`);
  });
}

