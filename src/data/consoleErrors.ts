export type ConsoleErrorCategory =
  | 'Google AI Studio & Build'
  | 'JavaScript Runtime'
  | 'Network & CORS'
  | 'React & DOM'
  | 'Firebase & Auth'
  | 'Build & Bundler';

export interface ConsoleErrorItem {
  id: string;
  code: string;
  name: string;
  category: ConsoleErrorCategory;
  severity: 'Error' | 'Warning' | 'Fatal';
  summary: string;
  cause: string;
  resolution: string;
  sampleTrace: string;
  badgeColor: string;
}

export const ALL_CONSOLE_ERRORS: ConsoleErrorItem[] = [
  // ==========================================
  // Google AI Studio & Build Errors
  // ==========================================
  {
    id: 'console-aistudio-compile-failed',
    code: 'AISTUDIO_COMPILE_01',
    name: 'compile_applet Failed: Process completed with exit code 1',
    category: 'Google AI Studio & Build',
    severity: 'Fatal',
    summary: 'Applet build or TypeScript linting check (tsc --noEmit) failed during Google AI Studio compilation.',
    cause: 'Undeclared TypeScript variables (error TS2304), missing component/icon imports, or missing npm dependencies.',
    resolution: 'Add missing top-level imports at lines 1-50, install missing packages via install_applet_package, and re-run compile_applet.',
    sampleTrace: 'compile_applet failed:\nsrc/components/ViewCodeModal.tsx(2428,20): error TS2304: Cannot find name "Mail".\nProcess completed with exit code 1.',
    badgeColor: 'bg-rose-100 text-rose-900 border-rose-300 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800'
  },
  {
    id: 'console-aistudio-vite-hmr',
    code: 'AISTUDIO_VITE_HMR_02',
    name: 'WebSocket connection to "ws://localhost:3000/" failed (HMR Sandbox)',
    category: 'Google AI Studio & Build',
    severity: 'Warning',
    summary: 'Vite dev server attempted WebSocket hot-module replacement in AI Studio iframe preview sandbox.',
    cause: 'HMR WebSockets are intentionally disabled in AI Studio preview sandbox environment.',
    resolution: 'Safe to ignore in preview. Use manual browser refresh or restart_dev_server tool if preview state stalls.',
    sampleTrace: 'WebSocket connection to "ws://localhost:3000/?direct" failed: Error in connection establishment: net::ERR_CONNECTION_REFUSED',
    badgeColor: 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800'
  },
  {
    id: 'console-aistudio-gemini-key',
    code: 'AISTUDIO_GEMINI_KEY_03',
    name: 'GoogleGenAIError: [400 Bad Request] API key not valid / Missing Key',
    category: 'Google AI Studio & Build',
    severity: 'Error',
    summary: 'Gemini API call failed because GEMINI_API_KEY environment variable is missing or invoked client-side directly.',
    cause: 'Invoking @google/genai SDK on frontend client or missing GEMINI_API_KEY environment variable in Express proxy.',
    resolution: 'Always call Gemini models via Express backend server routes (/api/gemini/*) using process.env.GEMINI_API_KEY.',
    sampleTrace: 'GoogleGenAIError: [GoogleGenAI Error]: API key not valid. Please pass a valid API key.\n    at generateContent (index.mjs:124)\n    at POST /api/gemini/chat (server.ts:84)',
    badgeColor: 'bg-rose-100 text-rose-900 border-rose-300 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800'
  },
  {
    id: 'console-aistudio-pkg-missing',
    code: 'AISTUDIO_PKG_MISSING_04',
    name: '[vite] Internal server error: Failed to resolve import "package-name"',
    category: 'Google AI Studio & Build',
    severity: 'Error',
    summary: 'Vite bundler failed to resolve an imported package because it is not installed in node_modules.',
    cause: 'Adding import statements for packages before running install_applet_package tool.',
    resolution: 'Run install_applet_package with the required package name (e.g. install_applet_package(["canvas-confetti"])).',
    sampleTrace: '[vite] Internal server error: Failed to resolve import "canvas-confetti" from "src/App.tsx". Does the file exist?\n    at formatError (vite/dist/node/chunks/dep-df029.js:4210)',
    badgeColor: 'bg-purple-100 text-purple-900 border-purple-300 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800'
  },
  {
    id: 'console-aistudio-port-busy',
    code: 'AISTUDIO_PORT_3000_05',
    name: 'Error: listen EADDRINUSE: address already in use :::3000',
    category: 'Google AI Studio & Build',
    severity: 'Fatal',
    summary: 'Express backend server or Vite dev server failed to bind port 3000 because it is locked by a stale process.',
    cause: 'Multiple server processes launched simultaneously or previous dev server process did not shut down cleanly.',
    resolution: 'Call the restart_dev_server tool to terminate orphan background processes and start a fresh server on port 3000.',
    sampleTrace: 'Error: listen EADDRINUSE: address already in use :::3000\n    at Server.setupListenHandle [as _listen2] (node:net:1898:16)\n    at listenInCluster (node:net:1946:12)',
    badgeColor: 'bg-rose-100 text-rose-900 border-rose-300 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800'
  },
  {
    id: 'console-aistudio-iframe-alert',
    code: 'AISTUDIO_IFRAME_ALERT_06',
    name: 'Ignored call to "alert()" / "window.open()" in iframe sandbox',
    category: 'Google AI Studio & Build',
    severity: 'Warning',
    summary: 'The browser preview iframe sandbox blocked native window.alert(), confirm(), or window.open() dialog calls.',
    cause: 'Native browser popups are restricted in AI Studio preview iframe container.',
    resolution: 'Replace native window.alert() with custom React UI Toast notifications, modal banners, or inline status messages.',
    sampleTrace: 'Ignored call to "alert()". The document is in a sandbox and the "allow-modals" permission is not set.\n    at handleSave (App.tsx:1420:7)',
    badgeColor: 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800'
  },
  {
    id: 'console-reference-error',
    code: 'JS_REF_ERROR_01',
    name: 'Uncaught ReferenceError: [variable] is not defined',
    category: 'JavaScript Runtime',
    severity: 'Error',
    summary: 'Occurs when code attempts to reference an undeclared variable, missing icon component, or out-of-scope function identifier.',
    cause: 'Using Lucide icons or component names in JSX without importing them at top-level scope (error TS2304 / ReferenceError).',
    resolution: 'Add missing top-level imports at the top of the file (e.g. import { Mail, Plus, User } from "lucide-react";).',
    sampleTrace: 'Uncaught ReferenceError: Mail is not defined\n    at DashboardHeader (App.tsx:3102:18)\n    at renderWithHooks (react-dom.development.js:16305)',
    badgeColor: 'bg-rose-100 text-rose-900 border-rose-300 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800'
  },
  {
    id: 'console-typeerror-undefined',
    code: 'JS_TYPE_ERROR_01',
    name: 'Uncaught TypeError: Cannot read properties of undefined',
    category: 'JavaScript Runtime',
    severity: 'Error',
    summary: 'Occurs when attempting to access a property or invoke a method on a variable that evaluates to undefined or null.',
    cause: 'Accessing nested object properties before asynchronous data (e.g. Firestore fetch, API response) finishes loading.',
    resolution: 'Use optional chaining (user?.profile?.name) or provide fallback objects (data || {}).',
    sampleTrace: 'Uncaught TypeError: Cannot read properties of undefined (reading "photoURL")\n    at UserProfileCard (UserProfileCard.tsx:42:28)\n    at renderWithHooks (react-dom.development.js:16305)',
    badgeColor: 'bg-rose-100 text-rose-900 border-rose-300 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800'
  },
  {
    id: 'console-cors-policy',
    code: 'NET_CORS_02',
    name: 'Access to fetch at ... blocked by CORS policy',
    category: 'Network & CORS',
    severity: 'Fatal',
    summary: 'The browser blocked a cross-origin HTTP request because the destination server did not include Access-Control-Allow-Origin headers.',
    cause: 'Directly calling external or third-party APIs from client-side browser code without a CORS proxy or backend middleware.',
    resolution: 'Proxy the API call through a server route (/api/*) in server.ts or add Access-Control-Allow-Origin: * headers on the API server.',
    sampleTrace: 'Access to fetch at "https://api.external.com/data" from origin "http://localhost:3000" has been blocked by CORS policy: No "Access-Control-Allow-Origin" header is present on the requested resource.',
    badgeColor: 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800'
  },
  {
    id: 'console-net-err-refused',
    code: 'NET_ERR_03',
    name: 'Failed to load resource: net::ERR_CONNECTION_REFUSED',
    category: 'Network & CORS',
    severity: 'Fatal',
    summary: 'The browser attempted to connect to a server or port that is offline, unreachable, or not accepting connections.',
    cause: 'Backend server is not running on port 3000/3001, or API URL endpoint is incorrect.',
    resolution: 'Verify that server.ts or dev server is running ("npm run dev") and check target PORT environment variables.',
    sampleTrace: 'POST http://localhost:3000/api/gemini/chat net::ERR_CONNECTION_REFUSED',
    badgeColor: 'bg-rose-100 text-rose-900 border-rose-300 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800'
  },
  {
    id: 'console-react-key-warning',
    code: 'REACT_KEY_04',
    name: 'Warning: Each child in a list should have a unique "key" prop',
    category: 'React & DOM',
    severity: 'Warning',
    summary: 'React list reconciliation warning when elements rendered via .map() lack unique key identifiers.',
    cause: 'Mapping over arrays in JSX without providing a unique key prop on the top-level returned element.',
    resolution: 'Add key={item.id || index} to the root element inside the .map() callback.',
    sampleTrace: 'Warning: Each child in a list should have a unique "key" prop.\nCheck the render method of `ItemGrid`.\n    at ItemCard (ItemCard.tsx:12:3)',
    badgeColor: 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800'
  },
  {
    id: 'console-firebase-user-not-found',
    code: 'FB_AUTH_01',
    name: 'FirebaseError: [auth/user-not-found] No user record corresponds to this identifier',
    category: 'Firebase & Auth',
    severity: 'Error',
    summary: 'Occurs during signInWithEmailAndPassword when no account matches the supplied email address.',
    cause: 'User entered an unregistered email or deleted account credentials.',
    resolution: 'Prompt the user to check spelling or redirect them to create a new account via the Signup tab.',
    sampleTrace: 'Uncaught (in promise) FirebaseError: Firebase: Error (auth/user-not-found).\n    at signInWithEmailAndPassword (auth.js:312)\n    at handleLogin (App.tsx:3210:14)',
    badgeColor: 'bg-indigo-100 text-indigo-900 border-indigo-300 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800'
  },
  {
    id: 'console-firebase-wrong-password',
    code: 'FB_AUTH_02',
    name: 'FirebaseError: [auth/wrong-password] Invalid password or account credentials',
    category: 'Firebase & Auth',
    severity: 'Error',
    summary: 'Occurs when signInWithEmailAndPassword receives an incorrect password for an existing account.',
    cause: 'Incorrect password entered or user signed up via third-party OAuth provider without a password.',
    resolution: 'Display password error feedback or offer sendPasswordResetEmail to reset password.',
    sampleTrace: 'Uncaught (in promise) FirebaseError: Firebase: Error (auth/wrong-password).\n    at signInWithEmailAndPassword (auth.js:318)\n    at handleLogin (App.tsx:3215:14)',
    badgeColor: 'bg-indigo-100 text-indigo-900 border-indigo-300 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800'
  },
  {
    id: 'console-firebase-email-in-use',
    code: 'FB_AUTH_03',
    name: 'FirebaseError: [auth/email-already-in-use] Email is already registered',
    category: 'Firebase & Auth',
    severity: 'Error',
    summary: 'Occurs during createUserWithEmailAndPassword when the email address is already bound to an active account.',
    cause: 'Attempting to register a new user using an email address that already exists in Firebase Auth.',
    resolution: 'Inform the user that the account exists and offer the option to Log In or reset their password.',
    sampleTrace: 'Uncaught (in promise) FirebaseError: Firebase: Error (auth/email-already-in-use).\n    at createUserWithEmailAndPassword (auth.js:410)\n    at handleSignup (App.tsx:3380:12)',
    badgeColor: 'bg-indigo-100 text-indigo-900 border-indigo-300 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800'
  },
  {
    id: 'console-firebase-invalid-email',
    code: 'FB_AUTH_04',
    name: 'FirebaseError: [auth/invalid-email] Email address is badly formatted',
    category: 'Firebase & Auth',
    severity: 'Error',
    summary: 'Occurs when an invalid or malformed email string is passed to Firebase Auth methods.',
    cause: 'Email missing "@" symbol, domain extension, or containing invalid whitespace characters.',
    resolution: 'Validate email format using regex before calling Firebase Auth methods.',
    sampleTrace: 'Uncaught (in promise) FirebaseError: Firebase: Error (auth/invalid-email).\n    at validateAndSubmit (auth.js:102)',
    badgeColor: 'bg-indigo-100 text-indigo-900 border-indigo-300 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800'
  },
  {
    id: 'console-firebase-permission',
    code: 'FB_AUTH_05',
    name: 'FirebaseError: [permission-denied] Missing or insufficient permissions',
    category: 'Firebase & Auth',
    severity: 'Error',
    summary: 'Firestore read, write, or delete operation was rejected by security rules.',
    cause: 'User is unauthenticated, or firestore.rules restrict access based on user role or document ownership.',
    resolution: 'Ensure user is signed in with auth.currentUser and verify security rule permissions in firestore.rules.',
    sampleTrace: 'Uncaught (in promise) FirebaseError: Missing or insufficient permissions.\n    at new FirestoreError (index.esm2017.js:498)\n    at setDoc (firestore.js:1204)',
    badgeColor: 'bg-indigo-100 text-indigo-900 border-indigo-300 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800'
  },
  {
    id: 'console-firebase-popup-closed',
    code: 'FB_AUTH_06',
    name: 'FirebaseError: [auth/popup-closed-by-user] OAuth popup was closed before sign in',
    category: 'Firebase & Auth',
    severity: 'Warning',
    summary: 'Occurs when signInWithPopup is cancelled or closed by the user prior to completing authentication.',
    cause: 'User clicked the close button on the Google/GitHub OAuth popup window before authenticating.',
    resolution: 'Catch the auth/popup-closed-by-user error code and reset loading indicators silently without throwing.',
    sampleTrace: 'Uncaught (in promise) FirebaseError: Firebase: Error (auth/popup-closed-by-user).\n    at signInWithPopup (auth.js:520)',
    badgeColor: 'bg-indigo-100 text-indigo-900 border-indigo-300 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800'
  },
  {
    id: 'console-firebase-requires-recent-login',
    code: 'FB_AUTH_07',
    name: 'FirebaseError: [auth/requires-recent-login] Sensitive action requires re-authentication',
    category: 'Firebase & Auth',
    severity: 'Error',
    summary: 'Occurs when modifying email, password, or deleting account after a prolonged session timeout.',
    cause: 'User session token is old and reauthentication with reauthenticateWithCredential is required for security.',
    resolution: 'Prompt the user to enter their current password and invoke reauthenticateWithCredential before retrying.',
    sampleTrace: 'Uncaught (in promise) FirebaseError: Firebase: Error (auth/requires-recent-login).\n    at updateEmail (auth.js:680)\n    at handleChangeEmail (App.tsx:5260:10)',
    badgeColor: 'bg-indigo-100 text-indigo-900 border-indigo-300 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800'
  },
  {
    id: 'console-firebase-too-many-requests',
    code: 'FB_AUTH_08',
    name: 'FirebaseError: [auth/too-many-requests] Access disabled due to multiple failed logins',
    category: 'Firebase & Auth',
    severity: 'Error',
    summary: 'Temporary lockout enforced by Firebase Auth to protect user accounts from brute-force password guessing.',
    cause: 'Repeated unsuccessful login attempts with wrong passwords for a single account.',
    resolution: 'Advise user to wait a few minutes or use sendPasswordResetEmail to reset their credentials.',
    sampleTrace: 'Uncaught (in promise) FirebaseError: Firebase: Error (auth/too-many-requests).\n    at signInWithEmailAndPassword (auth.js:330)',
    badgeColor: 'bg-indigo-100 text-indigo-900 border-indigo-300 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800'
  },
  {
    id: 'console-firebase-resource-exhausted',
    code: 'FB_AUTH_09',
    name: 'FirebaseError: [resource-exhausted] Quota exceeded or rate limit reached',
    category: 'Firebase & Auth',
    severity: 'Fatal',
    summary: 'Firestore read/write document quota or project usage limits exceeded for the current billing cycle.',
    cause: 'Exceeding daily document read/write limits on Firestore database.',
    resolution: 'Upgrade Firebase billing tier or optimize Firestore queries using local caching and batching.',
    sampleTrace: 'Uncaught (in promise) FirebaseError: Quota exceeded.\n    at onSnapshot (firestore.js:2100)',
    badgeColor: 'bg-indigo-100 text-indigo-900 border-indigo-300 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800'
  },
  {
    id: 'console-firebase-network-failed',
    code: 'FB_AUTH_10',
    name: 'FirebaseError: [auth/network-request-failed] Network error during auth call',
    category: 'Firebase & Auth',
    severity: 'Error',
    summary: 'Network connectivity failed while attempting to reach Firebase Authentication servers.',
    cause: 'Client offline, weak network connection, or firewall blocking identitytoolkit.googleapis.com.',
    resolution: 'Check internet connection and verify CORS/firewall settings for Google Auth endpoints.',
    sampleTrace: 'Uncaught (in promise) FirebaseError: Firebase: Error (auth/network-request-failed).\n    at fetchAuth (auth.js:190)',
    badgeColor: 'bg-indigo-100 text-indigo-900 border-indigo-300 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800'
  },
  {
    id: 'console-firebase-account-exists',
    code: 'FB_AUTH_11',
    name: 'FirebaseError: [auth/account-exists-with-different-credential] Account exists with another provider',
    category: 'Firebase & Auth',
    severity: 'Error',
    summary: 'Occurs when signing in with an OAuth provider bound to an email registered with a different provider.',
    cause: 'User created account with Email/Password or Google, then tried logging in with GitHub using the same email.',
    resolution: 'Link credentials using fetchSignInMethodsForEmail and linkWithCredential.',
    sampleTrace: 'Uncaught (in promise) FirebaseError: Firebase: Error (auth/account-exists-with-different-credential).\n    at signInWithPopup (auth.js:580)',
    badgeColor: 'bg-indigo-100 text-indigo-900 border-indigo-300 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800'
  },
  {
    id: 'console-firebase-operation-not-allowed',
    code: 'FB_AUTH_12',
    name: 'FirebaseError: [auth/operation-not-allowed] Auth provider is disabled in Firebase Console',
    category: 'Firebase & Auth',
    severity: 'Error',
    summary: 'Occurs when trying to authenticate with a sign-in method that is disabled in project settings.',
    cause: 'Email/Password, Google, or Anonymous Auth provider is not enabled in Firebase Console -> Authentication.',
    resolution: 'Enable the target sign-in provider in Firebase Console Authentication tab.',
    sampleTrace: 'Uncaught (in promise) FirebaseError: Firebase: Error (auth/operation-not-allowed).\n    at createUserWithEmailAndPassword (auth.js:420)',
    badgeColor: 'bg-indigo-100 text-indigo-900 border-indigo-300 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800'
  },
  {
    id: 'console-firebase-weak-password',
    code: 'FB_AUTH_13',
    name: 'FirebaseError: [auth/weak-password] Password must be at least 6 characters',
    category: 'Firebase & Auth',
    severity: 'Warning',
    summary: 'Occurs during password registration or update when the password fails minimum length validation.',
    cause: 'User entered a password shorter than 6 characters.',
    resolution: 'Enforce client-side password length checks (>= 6 chars) before calling createUserWithEmailAndPassword.',
    sampleTrace: 'Uncaught (in promise) FirebaseError: Firebase: Password should be at least 6 characters (auth/weak-password).\n    at createUserWithEmailAndPassword (auth.js:425)',
    badgeColor: 'bg-indigo-100 text-indigo-900 border-indigo-300 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800'
  },
  {
    id: 'console-firebase-user-disabled',
    code: 'FB_AUTH_14',
    name: 'FirebaseError: [auth/user-disabled] User account has been disabled',
    category: 'Firebase & Auth',
    severity: 'Error',
    summary: 'Occurs when trying to sign in to an account that has been disabled by an administrator.',
    cause: 'Administrator disabled or banned the user account in Firebase Authentication dashboard.',
    resolution: 'Display a notice informing the user that their account has been disabled and to contact support.',
    sampleTrace: 'Uncaught (in promise) FirebaseError: Firebase: Error (auth/user-disabled).\n    at signInWithEmailAndPassword (auth.js:340)',
    badgeColor: 'bg-indigo-100 text-indigo-900 border-indigo-300 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800'
  },
  {
    id: 'console-firebase-failed-precondition',
    code: 'FB_FS_15',
    name: 'FirebaseError: [failed-precondition] Firestore composite index missing',
    category: 'Firebase & Auth',
    severity: 'Error',
    summary: 'Firestore compound query failed because a composite index needs to be generated.',
    cause: 'Executing query combining multiple .where() filters or .where() with .orderBy() without an index.',
    resolution: 'Click the automatic index creation URL provided in the console error message to build the Firestore index.',
    sampleTrace: 'Uncaught (in promise) FirebaseError: The query requires an index. You can create it here: https://console.firebase.google.com/v1/r/project/.../index?...',
    badgeColor: 'bg-indigo-100 text-indigo-900 border-indigo-300 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800'
  },
  {
    id: 'console-firebase-not-found',
    code: 'FB_FS_16',
    name: 'FirebaseError: [not-found] Document or collection path does not exist',
    category: 'Firebase & Auth',
    severity: 'Error',
    summary: 'Occurs when attempting to update or delete a Firestore document reference that does not exist.',
    cause: 'Calling updateDoc on a document path that has not been initialized with setDoc or addDoc.',
    resolution: 'Use setDoc(docRef, data, { merge: true }) instead of updateDoc to create or merge non-existent documents.',
    sampleTrace: 'Uncaught (in promise) FirebaseError: No document to update: projects/app/databases/(default)/documents/users/123\n    at updateDoc (firestore.js:1420)',
    badgeColor: 'bg-indigo-100 text-indigo-900 border-indigo-300 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800'
  },
  {
    id: 'console-firebase-unavailable',
    code: 'FB_FS_17',
    name: 'FirebaseError: [unavailable] Firestore service offline or client disconnected',
    category: 'Firebase & Auth',
    severity: 'Error',
    summary: 'Firestore client is unable to establish a web channel connection with Firestore servers.',
    cause: 'Network disconnect or enableNetwork / disableNetwork toggle active in offline mode.',
    resolution: 'Enable Firestore offline persistence (enableIndexedDbPersistence) or call enableNetwork(db).',
    sampleTrace: 'Uncaught (in promise) FirebaseError: Could not reach Cloud Firestore backend. Backend did not respond within 10 seconds.\n    at onSnapshot (firestore.js:2150)',
    badgeColor: 'bg-indigo-100 text-indigo-900 border-indigo-300 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800'
  },
  {
    id: 'console-too-many-rerenders',
    code: 'REACT_LOOP_06',
    name: 'Error: Too many re-renders. React limits the number of renders',
    category: 'React & DOM',
    severity: 'Fatal',
    summary: 'Infinite render loop triggered when state setters are invoked directly during render instead of inside event handlers or useEffect.',
    cause: 'Writing onClick={setCount(count + 1)} instead of onClick={() => setCount(count + 1)}.',
    resolution: 'Wrap state updater calls inside an arrow function callback or useEffect hook.',
    sampleTrace: 'Uncaught Error: Too many re-renders. React limits the number of renders to prevent an infinite loop.\n    at checkForNestedUpdates (react-dom.development.js:23802)',
    badgeColor: 'bg-rose-100 text-rose-900 border-rose-300 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800'
  },
  {
    id: 'console-unexpected-token-json',
    code: 'JS_SYNTAX_07',
    name: 'Uncaught SyntaxError: Unexpected token "<", "<!DOCTYPE "... is not valid JSON',
    category: 'JavaScript Runtime',
    severity: 'Error',
    summary: 'Occurs when response.json() is called on an HTTP response that returned HTML (e.g. 404 page or index.html) instead of JSON.',
    cause: 'API endpoint route not found on Express server, returning Vite SPA fallback index.html.',
    resolution: 'Check API route URL in server.ts and inspect response.ok / response.status before parsing JSON.',
    sampleTrace: 'Uncaught (in promise) SyntaxError: Unexpected token "<", "<!DOCTYPE "... is not valid JSON\n    at JSON.parse (<anonymous>)\n    at Response.json (fetch.js:42)',
    badgeColor: 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800'
  },
  {
    id: 'console-unhandled-rejection',
    code: 'JS_PROMISE_08',
    name: 'Uncaught (in promise) Error: Unhandled Promise Rejection',
    category: 'JavaScript Runtime',
    severity: 'Error',
    summary: 'An asynchronous promise was rejected without a catch() block or try/catch statement to handle the failure.',
    cause: 'Async API calls (fetch, async/await, Firestore queries) failing without error boundaries.',
    resolution: 'Wrap async operations in try/catch blocks and handle errors gracefully.',
    sampleTrace: 'Uncaught (in promise) Error: Network request failed\n    at async handleSave (App.tsx:2104:12)',
    badgeColor: 'bg-rose-100 text-rose-900 border-rose-300 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800'
  },
  {
    id: 'console-react-hooks-order',
    code: 'REACT_HOOKS_09',
    name: 'Warning: React has detected a change in the order of Hooks',
    category: 'React & DOM',
    severity: 'Fatal',
    summary: 'React hooks (useState, useEffect) were called conditionally or after an early return statement.',
    cause: 'Calling hooks inside an if statement, loop, or after an early return (if (!user) return).',
    resolution: 'Always invoke all React hooks at the top level of functional components before any conditional returns.',
    sampleTrace: 'Warning: React has detected a change in the order of Hooks called by App.\nRendered more hooks than during the previous render.',
    badgeColor: 'bg-rose-100 text-rose-900 border-rose-300 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800'
  },
  {
    id: 'console-chunk-load-error',
    code: 'BUILD_CHUNK_10',
    name: 'ChunkLoadError: Loading chunk [id] failed (missing assets)',
    category: 'Build & Bundler',
    severity: 'Error',
    summary: 'Vite/Webpack failed to dynamically import a code-split JavaScript bundle chunk.',
    cause: 'Cached application version requesting an old bundle hash after a fresh deployment.',
    resolution: 'Reload the browser window (window.location.reload()) or register a service worker update handler.',
    sampleTrace: 'Uncaught ChunkLoadError: Loading chunk src_components_HelpView_tsx failed.\n(error: https://app.com/assets/HelpView-a3b12.js)',
    badgeColor: 'bg-purple-100 text-purple-900 border-purple-300 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800'
  }
];
