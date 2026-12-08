import firebaseConfigData from '../../firebase-applet-config.json';

/**
 * Request or retrieve a valid Google OAuth access token with Google Docs & Drive scopes.
 */
export async function getGoogleAccessToken(): Promise<string> {
  // 1. Check cached token in window or localStorage
  const cachedToken = (window as any)._googleAccessToken || localStorage.getItem('google_docs_access_token');
  if (cachedToken) {
    return cachedToken;
  }

  const clientId = firebaseConfigData.oAuthClientId || '818616958850-99ilole5mve70itk617eut7a43qotr9s.apps.googleusercontent.com';

  // 2. Try Google Identity Services (GIS) token client if loaded
  if (typeof window !== 'undefined' && (window as any).google?.accounts?.oauth2) {
    return new Promise((resolve, reject) => {
      try {
        const client = (window as any).google.accounts.oauth2.initTokenClient({
          client_id: clientId,
          scope: 'https://www.googleapis.com/auth/documents https://www.googleapis.com/auth/drive.file',
          callback: (response: any) => {
            if (response.error) {
              reject(new Error(response.error_description || response.error));
              return;
            }
            if (response.access_token) {
              (window as any)._googleAccessToken = response.access_token;
              localStorage.setItem('google_docs_access_token', response.access_token);
              resolve(response.access_token);
            } else {
              reject(new Error('No access token received from Google'));
            }
          },
          onerror: (err: any) => {
            reject(err);
          }
        });
        client.requestAccessToken();
      } catch (err) {
        reject(err);
      }
    });
  }

  throw new Error('Google Identity Services SDK not initialized. Please sign in with Google.');
}
