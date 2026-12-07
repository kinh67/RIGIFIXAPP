import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, '');
const TOKEN_KEY = 'rigifix_api_token';
const LOGIN_EMAIL_KEY = 'rigifix_login_email';
let apiToken = null;

export const apiConfigured = Boolean(API_URL);

export function getApiSetupMessage() {
  return 'Set EXPO_PUBLIC_API_URL in the project .env file to your XAMPP API address, then restart Expo.';
}

export async function getStoredToken() {
  return AsyncStorage.getItem(TOKEN_KEY);
}

export async function getSavedLoginEmail() {
  return AsyncStorage.getItem(LOGIN_EMAIL_KEY);
}

export async function setSavedLoginEmail(email) {
  return AsyncStorage.setItem(LOGIN_EMAIL_KEY, email);
}

export async function setApiToken(token) {
  apiToken = token;
  if (token) {
    await AsyncStorage.setItem(TOKEN_KEY, token);
  } else {
    await AsyncStorage.removeItem(TOKEN_KEY);
  }
}

export async function apiRequest(route, { method = 'GET', body } = {}) {
  if (!API_URL) {
    throw new Error(getApiSetupMessage());
  }

  let response;
  try {
    response = await fetch(`${API_URL}/index.php?route=${encodeURIComponent(route)}`, {
      method,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...(apiToken ? { Authorization: `Bearer ${apiToken}` } : {}),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch (error) {
    throw new Error(`Could not reach the PHP API at ${API_URL}. Check XAMPP, the API URL, and your network connection.`);
  }

  let result;
  try {
    result = await response.json();
  } catch (error) {
    throw new Error(`The PHP API returned an invalid response (HTTP ${response.status}).`);
  }
  if (!response.ok) {
    const requestError = new Error(result.error || `Request failed (HTTP ${response.status}).`);
    requestError.status = response.status;
    throw requestError;
  }
  return result;
}
