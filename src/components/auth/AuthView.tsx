import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  User,
  CheckCircle,
  AlertCircle,
  ArrowLeft,
  Loader2,
  Sun,
  Moon,
  ShieldCheck,
  X,
  FileText
} from 'lucide-react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  sendEmailVerification,
  updateProfile,
  signOut
} from 'firebase/auth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../../firebase';
import { logActivity } from '../../utils/activityLogger';

export type AuthPageMode = 'login' | 'signup' | 'forgot-password';

interface AuthViewProps {
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  initialMode?: AuthPageMode;
}

export const AuthView: React.FC<AuthViewProps> = ({
  isDarkMode,
  onToggleDarkMode,
  initialMode = 'login'
}) => {
  const [mode, setMode] = useState<AuthPageMode>(initialMode);
  const [logoLoadError, setLogoLoadError] = useState(false);

  // Login State
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loginSubmitting, setLoginSubmitting] = useState(false);
  const [loginErrors, setLoginErrors] = useState<{ email?: string; password?: string; general?: string }>({});
  const [loginSuccessNotice, setLoginSuccessNotice] = useState('');

  // Signup State
  const [fullName, setFullName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [agreeToTerms, setAgreeToTerms] = useState(false);
  const [signupSubmitting, setSignupSubmitting] = useState(false);
  const [signupErrors, setSignupErrors] = useState<{
    fullName?: string;
    email?: string;
    password?: string;
    confirmPassword?: string;
    agreeToTerms?: string;
    general?: string;
  }>({});
  const [signupSuccess, setSignupSuccess] = useState(false);

  // Forgot Password State
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSubmitting, setForgotSubmitting] = useState(false);
  const [forgotError, setForgotError] = useState('');
  const [forgotSuccess, setForgotSuccess] = useState('');

  // Terms & Conditions Modal
  const [showTermsModal, setShowTermsModal] = useState(false);

  // Shake animation trigger
  const [shakeFields, setShakeFields] = useState<Record<string, number>>({});

  const triggerShake = (fieldKeys: string[]) => {
    setShakeFields((prev) => {
      const next = { ...prev };
      fieldKeys.forEach((key) => {
        next[key] = (next[key] || 0) + 1;
      });
      return next;
    });
  };

  // Restore remembered email on mount
  useEffect(() => {
    try {
      const remembered = localStorage.getItem('dmm_remembered_email');
      if (remembered) {
        setLoginEmail(remembered);
        setRememberMe(true);
      }
    } catch {
      // ignore storage access restrictions
    }
  }, []);

  // Validation regex
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const fullNameRegex = /^[a-zA-Z\s.'-]{2,50}$/;
  const passwordComplexityRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?~`])\S{8,}$/;

  // Dynamic Password Strength Calculator
  const getPasswordStrength = (pass: string) => {
    if (!pass) {
      return {
        score: 0,
        label: '',
        color: '',
        barWidth: '0%',
        checks: { length: false, upper: false, lower: false, number: false, special: false }
      };
    }

    const checks = {
      length: pass.length >= 8,
      lower: /[a-z]/.test(pass),
      upper: /[A-Z]/.test(pass),
      number: /\d/.test(pass),
      special: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?~`]/.test(pass)
    };

    let points = 0;
    if (checks.length) points++;
    if (checks.lower && checks.upper) points++;
    if (checks.number) points++;
    if (checks.special) points++;
    if (pass.length >= 12) points++;

    if (points <= 2) {
      return {
        score: points,
        label: 'Weak',
        color: 'text-rose-500',
        badgeBg: 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-900',
        barBg: 'bg-rose-500',
        barWidth: `${Math.max(20, (points / 5) * 100)}%`,
        checks
      };
    } else if (points <= 3) {
      return {
        score: points,
        label: 'Medium',
        color: 'text-amber-500',
        badgeBg: 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-900',
        barBg: 'bg-amber-500',
        barWidth: `${(points / 5) * 100}%`,
        checks
      };
    } else {
      return {
        score: points,
        label: 'Strong',
        color: 'text-emerald-500',
        badgeBg: 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900',
        barBg: 'bg-emerald-500',
        barWidth: '100%',
        checks
      };
    }
  };

  const passwordStrength = getPasswordStrength(signupPassword);

  // Switch View Mode cleanly
  const switchMode = (newMode: AuthPageMode) => {
    setMode(newMode);
    setLoginErrors({});
    setSignupErrors({});
    setForgotError('');
    setForgotSuccess('');
    setLoginSuccessNotice('');
  };

  // Handle Login Submission
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginSuccessNotice('');
    const errors: { email?: string; password?: string; general?: string } = {};
    const toShake: string[] = [];

    const cleanEmail = loginEmail.trim();

    if (!cleanEmail) {
      errors.email = 'Email Address is required';
      toShake.push('login-email');
    } else if (!emailRegex.test(cleanEmail)) {
      errors.email = 'Please enter a valid email address';
      toShake.push('login-email');
    }

    if (!loginPassword) {
      errors.password = 'Password is required';
      toShake.push('login-password');
    }

    setLoginErrors(errors);
    if (toShake.length > 0) {
      triggerShake(toShake);
      return;
    }

    setLoginSubmitting(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, cleanEmail, loginPassword);
      // Save or remove Remember Me preference
      try {
        if (rememberMe) {
          localStorage.setItem('dmm_remembered_email', cleanEmail);
        } else {
          localStorage.removeItem('dmm_remembered_email');
        }
      } catch {
        // ignore storage errors
      }
      logActivity({
        action: 'AUTH',
        category: 'User Login',
        title: 'User signed in to DMM Network dashboard',
        details: `Signed in with ${cleanEmail}`,
        section: 'Home',
        userId: cred.user.uid,
        userName: cred.user.displayName || cleanEmail.split('@')[0],
        userEmail: cleanEmail,
        status: 'success'
      }).catch(() => {});
      setLoginErrors({});
    } catch (err: any) {
      const code = err?.code || '';
      let message = 'Incorrect email or password. Please try again.';
      if (code === 'auth/user-not-found') {
        message = "No account found with this email. Please check your spelling or sign up.";
        setLoginErrors({ general: message, email: "Account not found" });
        triggerShake(['login-email']);
      } else if (
        code === 'auth/wrong-password' ||
        code === 'auth/invalid-credential' ||
        code === 'auth/invalid-login-credentials'
      ) {
        message = 'Incorrect password. Please try again or reset your password.';
        setLoginErrors({ general: message, password: 'Incorrect password' });
        triggerShake(['login-password']);
      } else if (code === 'auth/invalid-email') {
        message = 'Invalid email address format.';
        setLoginErrors({ general: message, email: 'Invalid email address' });
        triggerShake(['login-email']);
      } else if (code === 'auth/too-many-requests') {
        message = 'Access temporarily disabled due to many failed attempts. Try again later or reset password.';
        setLoginErrors({ general: message });
      } else {
        setLoginErrors({ general: message });
        triggerShake(['login-password']);
      }
    } finally {
      setLoginSubmitting(false);
    }
  };

  // Handle Signup Submission
  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginSuccessNotice('');
    const errors: {
      fullName?: string;
      email?: string;
      password?: string;
      confirmPassword?: string;
      agreeToTerms?: string;
      general?: string;
    } = {};
    const toShake: string[] = [];

    const cleanName = fullName.trim();
    const cleanEmail = signupEmail.trim();

    if (!cleanName) {
      errors.fullName = 'Full Name is required';
      toShake.push('signup-fullname');
    } else if (!fullNameRegex.test(cleanName)) {
      errors.fullName = 'Full name must contain only letters and spaces (2-50 chars)';
      toShake.push('signup-fullname');
    }

    if (!cleanEmail) {
      errors.email = 'Email Address is required';
      toShake.push('signup-email');
    } else if (!emailRegex.test(cleanEmail)) {
      errors.email = 'Please enter a valid email address';
      toShake.push('signup-email');
    }

    if (!signupPassword) {
      errors.password = 'Password is required';
      toShake.push('signup-password');
    } else if (!passwordComplexityRegex.test(signupPassword)) {
      errors.password = 'Password must be at least 8 characters with 1 uppercase, 1 lowercase, 1 number, and 1 special symbol';
      toShake.push('signup-password');
    }

    if (!confirmPassword) {
      errors.confirmPassword = 'Confirmation password is required';
      toShake.push('signup-confirm-password');
    } else if (signupPassword !== confirmPassword) {
      errors.confirmPassword = 'Passwords do not match';
      toShake.push('signup-confirm-password');
    }

    if (!agreeToTerms) {
      errors.agreeToTerms = 'You must accept the Terms and Conditions and Privacy Policy';
      toShake.push('signup-terms');
    }

    setSignupErrors(errors);
    if (toShake.length > 0) {
      triggerShake(toShake);
      return;
    }

    setSignupSubmitting(true);
    try {
      // 1. Create Firebase Auth user
      const userCredential = await createUserWithEmailAndPassword(auth, cleanEmail, signupPassword);
      const user = userCredential.user;

      // 2. Send Email Verification Link
      try {
        await sendEmailVerification(user);
      } catch (verificationErr) {
        console.warn('Email verification send notice:', verificationErr);
      }

      // 3. Update Auth display name
      try {
        await updateProfile(user, { displayName: cleanName });
      } catch (profileErr) {
        console.warn('Auth profile update notice:', profileErr);
      }

      // 4. Save user profile to Firestore users/{uid}
      try {
        const usernameAuto = cleanEmail.split('@')[0].toLowerCase().replace(/[^a-z0-9_]/g, '');
        await setDoc(doc(db, 'users', user.uid), {
          fullName: cleanName,
          username: usernameAuto,
          email: cleanEmail,
          quota: 100,
          createdAt: serverTimestamp(),
          acceptedTerms: true,
          termsAcceptedAt: new Date().toISOString()
        });
      } catch (dbErr) {
        console.warn('Firestore user profile creation notice:', dbErr);
      }

      logActivity({
        action: 'AUTH',
        category: 'User Registered',
        title: `Registered new account for ${cleanName}`,
        details: `Email: ${cleanEmail}`,
        section: 'Settings',
        userId: user.uid,
        userName: cleanName,
        userEmail: cleanEmail,
        status: 'success'
      }).catch(() => {});

      // 5. Sign out temporary session so user logs in cleanly with email/password
      await signOut(auth);

      // Show success state
      setSignupSuccess(true);
      setTimeout(() => {
        setSignupSuccess(false);
        setFullName('');
        setSignupEmail('');
        setSignupPassword('');
        setConfirmPassword('');
        setAgreeToTerms(false);
        setLoginEmail(cleanEmail);
        setLoginPassword('');
        setLoginSuccessNotice('Account created successfully! A verification email has been sent. Please sign in below.');
        switchMode('login');
      }, 1500);
    } catch (err: any) {
      const code = err?.code || '';
      if (code === 'auth/email-already-in-use') {
        setSignupErrors({
          email: 'An account with this email already exists. Please sign in.',
          general: 'An account with this email already exists. Please sign in.'
        });
        triggerShake(['signup-email']);
      } else if (code === 'auth/invalid-email') {
        setSignupErrors({ email: 'Please enter a valid email address' });
        triggerShake(['signup-email']);
      } else if (code === 'auth/weak-password') {
        setSignupErrors({
          password: 'Password is too weak. Please use at least 8 characters with letters, numbers, and symbols.'
        });
        triggerShake(['signup-password']);
      } else {
        setSignupErrors({
          general: err.message || 'Registration could not be completed. Please try again.'
        });
      }
    } finally {
      setSignupSubmitting(false);
    }
  };

  // Handle Forgot Password Submission
  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError('');
    setForgotSuccess('');

    const cleanEmail = forgotEmail.trim();

    if (!cleanEmail) {
      setForgotError('Email Address is required');
      triggerShake(['forgot-email']);
      return;
    }

    if (!emailRegex.test(cleanEmail)) {
      setForgotError('Please enter a valid email address');
      triggerShake(['forgot-email']);
      return;
    }

    setForgotSubmitting(true);
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      setForgotSuccess(`We've sent a password reset link to ${cleanEmail}. Check your inbox and follow the link to reset your password.`);
    } catch (err: any) {
      const code = err?.code || '';
      if (code === 'auth/user-not-found') {
        setForgotError('No registered account was found with this email address. Please check for typos or create an account.');
        triggerShake(['forgot-email']);
      } else if (code === 'auth/invalid-email') {
        setForgotError('Invalid email address format.');
        triggerShake(['forgot-email']);
      } else if (code === 'auth/too-many-requests') {
        setForgotError('Too many password reset requests. Please wait a few moments before trying again.');
      } else {
        setForgotError('Unable to send reset email at this moment. Please check the email address and try again.');
        triggerShake(['forgot-email']);
      }
    } finally {
      setForgotSubmitting(false);
    }
  };

  return (
    <div
      id="auth-container"
      className="min-h-screen bg-zinc-100 dark:bg-zinc-950 flex flex-col items-center justify-center px-4 py-8 sm:px-6 md:px-8 text-zinc-900 dark:text-zinc-100 relative transition-colors duration-200"
    >
      {/* Theme Toggle Button in top-right */}
      <div className="absolute top-4 right-4 sm:top-6 sm:right-6 z-20">
        <button
          type="button"
          onClick={onToggleDarkMode}
          className="p-2.5 rounded-xl text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 bg-white/90 dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 shadow-sm backdrop-blur-xs transition-all cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-blue-500/30"
          title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          aria-label={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          {isDarkMode ? <Sun size={18} className="text-amber-400" /> : <Moon size={18} />}
        </button>
      </div>

      {/* Main Centered Card Container */}
      <div className="w-full max-w-md sm:max-w-lg bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800/90 rounded-2xl sm:rounded-3xl shadow-xl shadow-zinc-950/5 dark:shadow-zinc-950/30 p-6 sm:p-8 md:p-10 transition-all duration-200">
        
        {/* Application Logo at the Top */}
        <div className="flex flex-col items-center justify-center mb-6">
          <div className="h-14 sm:h-16 flex items-center justify-center mb-3">
            {!logoLoadError ? (
              <img
                src="/logo-list/logo.png"
                alt="Application Logo"
                className="h-12 sm:h-14 w-auto max-w-[220px] object-contain transition-transform hover:scale-[1.02]"
                onError={(e) => {
                  const target = e.currentTarget;
                  if (!target.dataset.triedFallback) {
                    target.dataset.triedFallback = 'true';
                    target.src = '/src/logo-list/logo.png';
                  } else {
                    setLogoLoadError(true);
                  }
                }}
              />
            ) : (
              <div className="h-12 px-5 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-black text-lg tracking-wider flex items-center justify-center shadow-md">
                DMM STUDIO
              </div>
            )}
          </div>

          {/* Dynamic Welcoming Headings */}
          {mode === 'login' && (
            <div className="text-center space-y-1">
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
                Welcome Back!
              </h1>
              <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 font-medium">
                Sign in to continue to your account.
              </p>
            </div>
          )}

          {mode === 'signup' && (
            <div className="text-center space-y-1">
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
                Create Your Account
              </h1>
              <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 font-medium">
                Join us and get started today.
              </p>
            </div>
          )}

          {mode === 'forgot-password' && (
            <div className="text-center space-y-1">
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
                Forgot Password?
              </h1>
              <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 font-medium max-w-xs mx-auto">
                Enter your registered email address and we'll help you reset your password.
              </p>
            </div>
          )}
        </div>

        {/* Global Notices / Alerts */}
        {loginSuccessNotice && mode === 'login' && (
          <div className="mb-5 p-3.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-300 rounded-xl text-xs sm:text-sm font-medium flex items-start gap-2.5">
            <CheckCircle size={18} className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <span>{loginSuccessNotice}</span>
          </div>
        )}

        {mode === 'login' && loginErrors.general && (
          <div className="mb-5 p-3.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-300 rounded-xl text-xs sm:text-sm font-medium flex items-start gap-2.5">
            <AlertCircle size={18} className="text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            <span>{loginErrors.general}</span>
          </div>
        )}

        {mode === 'signup' && signupErrors.general && (
          <div className="mb-5 p-3.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-300 rounded-xl text-xs sm:text-sm font-medium flex items-start gap-2.5">
            <AlertCircle size={18} className="text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            <span>{signupErrors.general}</span>
          </div>
        )}

        {/* Content Views with Animated Transitions */}
        <AnimatePresence mode="wait">
          
          {/* ==================== 1. LOGIN PAGE ==================== */}
          {mode === 'login' && (
            <motion.div
              key="login-page"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.18 }}
            >
              <form onSubmit={handleLogin} noValidate className="space-y-4">
                
                {/* Email Address Input */}
                <motion.div
                  animate={
                    shakeFields['login-email']
                      ? { x: [-10, 10, -8, 8, -4, 4, 0], transition: { duration: 0.35 } }
                      : { x: 0 }
                  }
                >
                  <label
                    htmlFor="login-email-input"
                    className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300 mb-1.5"
                  >
                    Email Address
                  </label>
                  <div className="relative flex items-center">
                    <Mail
                      size={18}
                      className={`absolute left-3.5 pointer-events-none transition-colors ${
                        loginErrors.email ? 'text-rose-500' : 'text-zinc-400 dark:text-zinc-500'
                      }`}
                      aria-hidden="true"
                    />
                    <input
                      id="login-email-input"
                      type="email"
                      autoComplete="email"
                      value={loginEmail}
                      onChange={(e) => {
                        setLoginEmail(e.target.value);
                        if (loginErrors.email) {
                          setLoginErrors((prev) => ({ ...prev, email: undefined, general: undefined }));
                        }
                      }}
                      placeholder="name@example.com"
                      className={`w-full pl-10 pr-4 py-3 min-h-[44px] bg-zinc-50 dark:bg-zinc-800/80 hover:bg-zinc-100/70 dark:hover:bg-zinc-800 focus:bg-white dark:focus:bg-zinc-800 text-zinc-900 dark:text-white border rounded-xl focus:outline-none text-sm transition-all placeholder:text-zinc-400 dark:placeholder:text-zinc-500 font-medium ${
                        loginErrors.email
                          ? 'border-rose-400 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20'
                          : 'border-zinc-300 dark:border-zinc-700 focus:border-blue-600 dark:focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20'
                      }`}
                    />
                  </div>
                  {loginErrors.email && (
                    <p className="text-xs font-semibold text-rose-600 dark:text-rose-400 mt-1.5 flex items-center gap-1.5">
                      <AlertCircle size={14} className="shrink-0" />
                      <span>{loginErrors.email}</span>
                    </p>
                  )}
                </motion.div>

                {/* Password Input with Show/Hide Toggle */}
                <motion.div
                  animate={
                    shakeFields['login-password']
                      ? { x: [-10, 10, -8, 8, -4, 4, 0], transition: { duration: 0.35 } }
                      : { x: 0 }
                  }
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="login-password-input"
                      className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300"
                    >
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => switchMode('forgot-password')}
                      className="text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 transition-colors cursor-pointer py-1"
                    >
                      Forgot Password?
                    </button>
                  </div>
                  <div className="relative flex items-center">
                    <Lock
                      size={18}
                      className={`absolute left-3.5 pointer-events-none transition-colors ${
                        loginErrors.password ? 'text-rose-500' : 'text-zinc-400 dark:text-zinc-500'
                      }`}
                      aria-hidden="true"
                    />
                    <input
                      id="login-password-input"
                      type={showLoginPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={loginPassword}
                      onChange={(e) => {
                        setLoginPassword(e.target.value);
                        if (loginErrors.password) {
                          setLoginErrors((prev) => ({ ...prev, password: undefined, general: undefined }));
                        }
                      }}
                      placeholder="Enter your password"
                      className={`w-full pl-10 pr-11 py-3 min-h-[44px] bg-zinc-50 dark:bg-zinc-800/80 hover:bg-zinc-100/70 dark:hover:bg-zinc-800 focus:bg-white dark:focus:bg-zinc-800 text-zinc-900 dark:text-white border rounded-xl focus:outline-none text-sm transition-all placeholder:text-zinc-400 dark:placeholder:text-zinc-500 font-medium ${
                        loginErrors.password
                          ? 'border-rose-400 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20'
                          : 'border-zinc-300 dark:border-zinc-700 focus:border-blue-600 dark:focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPassword((prev) => !prev)}
                      className="absolute right-2 text-zinc-400 hover:text-zinc-700 dark:text-zinc-500 dark:hover:text-zinc-200 transition-colors p-2 min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer"
                      aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                    >
                      {showLoginPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                  {loginErrors.password && (
                    <p className="text-xs font-semibold text-rose-600 dark:text-rose-400 mt-1.5 flex items-center gap-1.5">
                      <AlertCircle size={14} className="shrink-0" />
                      <span>{loginErrors.password}</span>
                    </p>
                  )}
                </motion.div>

                {/* Remember Me Checkbox */}
                <div className="flex items-center justify-between pt-1">
                  <label className="flex items-center gap-2.5 cursor-pointer select-none group min-h-[32px]">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500/30 border-zinc-300 dark:border-zinc-700 dark:bg-zinc-800 cursor-pointer"
                    />
                    <span className="text-xs sm:text-sm font-medium text-zinc-600 dark:text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-zinc-200 transition-colors">
                      Remember Me
                    </span>
                  </label>
                </div>

                {/* Prominent Full-Width Login Button */}
                <button
                  id="btn-login-submit"
                  type="submit"
                  disabled={loginSubmitting}
                  className="w-full mt-2 py-3.5 px-4 bg-zinc-900 hover:bg-zinc-800 active:bg-black dark:bg-zinc-100 dark:hover:bg-white dark:active:bg-zinc-200 text-white dark:text-zinc-900 text-sm font-bold tracking-wide rounded-xl shadow-md shadow-zinc-950/10 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30 active:scale-[0.99] cursor-pointer disabled:opacity-60 min-h-[48px] flex items-center justify-center gap-2"
                >
                  {loginSubmitting ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      <span>Signing in...</span>
                    </>
                  ) : (
                    <span>Login</span>
                  )}
                </button>
              </form>

              {/* Bottom Navigation Link */}
              <div className="mt-8 text-center text-xs sm:text-sm text-zinc-500 dark:text-zinc-400">
                Don't have an account?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('signup')}
                  className="font-bold text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 transition-colors cursor-pointer py-1 ml-1"
                >
                  Sign Up
                </button>
              </div>
            </motion.div>
          )}

          {/* ==================== 2. SIGNUP PAGE ==================== */}
          {mode === 'signup' && (
            <motion.div
              key="signup-page"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.18 }}
            >
              {signupSuccess ? (
                <div className="p-6 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 rounded-2xl text-center space-y-3">
                  <div className="w-12 h-12 bg-emerald-100 dark:bg-emerald-900/60 rounded-full flex items-center justify-center mx-auto text-emerald-600 dark:text-emerald-400">
                    <CheckCircle size={28} />
                  </div>
                  <h3 className="text-lg font-bold text-emerald-900 dark:text-emerald-200">
                    Account Created Successfully!
                  </h3>
                  <p className="text-xs sm:text-sm text-emerald-700 dark:text-emerald-300 leading-relaxed">
                    A confirmation link has been sent to your email. Redirecting you to login...
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSignup} noValidate className="space-y-3.5">
                  
                  {/* Full Name Input */}
                  <motion.div
                    animate={
                      shakeFields['signup-fullname']
                        ? { x: [-10, 10, -8, 8, -4, 4, 0], transition: { duration: 0.35 } }
                        : { x: 0 }
                    }
                  >
                    <label
                      htmlFor="signup-fullname-input"
                      className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300 mb-1.5"
                    >
                      Full Name
                    </label>
                    <div className="relative flex items-center">
                      <User
                        size={18}
                        className={`absolute left-3.5 pointer-events-none transition-colors ${
                          signupErrors.fullName ? 'text-rose-500' : 'text-zinc-400 dark:text-zinc-500'
                        }`}
                        aria-hidden="true"
                      />
                      <input
                        id="signup-fullname-input"
                        type="text"
                        autoComplete="name"
                        value={fullName}
                        onChange={(e) => {
                          setFullName(e.target.value);
                          if (signupErrors.fullName) {
                            setSignupErrors((prev) => ({ ...prev, fullName: undefined }));
                          }
                        }}
                        placeholder="John Doe"
                        className={`w-full pl-10 pr-4 py-2.5 sm:py-3 min-h-[44px] bg-zinc-50 dark:bg-zinc-800/80 hover:bg-zinc-100/70 dark:hover:bg-zinc-800 focus:bg-white dark:focus:bg-zinc-800 text-zinc-900 dark:text-white border rounded-xl focus:outline-none text-sm transition-all placeholder:text-zinc-400 dark:placeholder:text-zinc-500 font-medium ${
                          signupErrors.fullName
                            ? 'border-rose-400 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20'
                            : 'border-zinc-300 dark:border-zinc-700 focus:border-blue-600 dark:focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20'
                        }`}
                      />
                    </div>
                    {signupErrors.fullName && (
                      <p className="text-xs font-semibold text-rose-600 dark:text-rose-400 mt-1 flex items-center gap-1.5">
                        <AlertCircle size={14} className="shrink-0" />
                        <span>{signupErrors.fullName}</span>
                      </p>
                    )}
                  </motion.div>

                  {/* Email Address Input */}
                  <motion.div
                    animate={
                      shakeFields['signup-email']
                        ? { x: [-10, 10, -8, 8, -4, 4, 0], transition: { duration: 0.35 } }
                        : { x: 0 }
                    }
                  >
                    <label
                      htmlFor="signup-email-input"
                      className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300 mb-1.5"
                    >
                      Email Address
                    </label>
                    <div className="relative flex items-center">
                      <Mail
                        size={18}
                        className={`absolute left-3.5 pointer-events-none transition-colors ${
                          signupErrors.email ? 'text-rose-500' : 'text-zinc-400 dark:text-zinc-500'
                        }`}
                        aria-hidden="true"
                      />
                      <input
                        id="signup-email-input"
                        type="email"
                        autoComplete="email"
                        value={signupEmail}
                        onChange={(e) => {
                          setSignupEmail(e.target.value);
                          if (signupErrors.email) {
                            setSignupErrors((prev) => ({ ...prev, email: undefined, general: undefined }));
                          }
                        }}
                        placeholder="name@example.com"
                        className={`w-full pl-10 pr-4 py-2.5 sm:py-3 min-h-[44px] bg-zinc-50 dark:bg-zinc-800/80 hover:bg-zinc-100/70 dark:hover:bg-zinc-800 focus:bg-white dark:focus:bg-zinc-800 text-zinc-900 dark:text-white border rounded-xl focus:outline-none text-sm transition-all placeholder:text-zinc-400 dark:placeholder:text-zinc-500 font-medium ${
                          signupErrors.email
                            ? 'border-rose-400 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20'
                            : 'border-zinc-300 dark:border-zinc-700 focus:border-blue-600 dark:focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20'
                        }`}
                      />
                    </div>
                    {signupErrors.email && (
                      <p className="text-xs font-semibold text-rose-600 dark:text-rose-400 mt-1 flex items-center gap-1.5">
                        <AlertCircle size={14} className="shrink-0" />
                        <span>{signupErrors.email}</span>
                      </p>
                    )}
                  </motion.div>

                  {/* Password Input with Show/Hide Toggle */}
                  <motion.div
                    animate={
                      shakeFields['signup-password']
                        ? { x: [-10, 10, -8, 8, -4, 4, 0], transition: { duration: 0.35 } }
                        : { x: 0 }
                    }
                  >
                    <label
                      htmlFor="signup-password-input"
                      className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300 mb-1.5"
                    >
                      Password
                    </label>
                    <div className="relative flex items-center">
                      <Lock
                        size={18}
                        className={`absolute left-3.5 pointer-events-none transition-colors ${
                          signupErrors.password ? 'text-rose-500' : 'text-zinc-400 dark:text-zinc-500'
                        }`}
                        aria-hidden="true"
                      />
                      <input
                        id="signup-password-input"
                        type={showSignupPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={signupPassword}
                        onChange={(e) => {
                          setSignupPassword(e.target.value);
                          if (signupErrors.password) {
                            setSignupErrors((prev) => ({ ...prev, password: undefined }));
                          }
                        }}
                        placeholder="Create a strong password"
                        className={`w-full pl-10 pr-11 py-2.5 sm:py-3 min-h-[44px] bg-zinc-50 dark:bg-zinc-800/80 hover:bg-zinc-100/70 dark:hover:bg-zinc-800 focus:bg-white dark:focus:bg-zinc-800 text-zinc-900 dark:text-white border rounded-xl focus:outline-none text-sm transition-all placeholder:text-zinc-400 dark:placeholder:text-zinc-500 font-medium ${
                          signupErrors.password
                            ? 'border-rose-400 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20'
                            : 'border-zinc-300 dark:border-zinc-700 focus:border-blue-600 dark:focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowSignupPassword((prev) => !prev)}
                        className="absolute right-2 text-zinc-400 hover:text-zinc-700 dark:text-zinc-500 dark:hover:text-zinc-200 transition-colors p-2 min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer"
                        aria-label={showSignupPassword ? 'Hide password' : 'Show password'}
                      >
                        {showSignupPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>

                    {/* Dynamic Password Strength Indicator */}
                    {signupPassword && (
                      <div className="mt-2 p-2.5 bg-zinc-50 dark:bg-zinc-800/60 rounded-xl border border-zinc-200 dark:border-zinc-800 space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-zinc-500 dark:text-zinc-400">
                            Password Strength
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${passwordStrength.badgeBg}`}
                          >
                            {passwordStrength.label}
                          </span>
                        </div>
                        {/* Progress Multi-bar */}
                        <div className="w-full h-1.5 bg-zinc-200 dark:bg-zinc-700 rounded-full overflow-hidden flex">
                          <div
                            className={`h-full transition-all duration-300 ${passwordStrength.barBg}`}
                            style={{ width: passwordStrength.barWidth }}
                          />
                        </div>
                        {/* Compact criteria tags */}
                        <div className="grid grid-cols-2 gap-1 pt-1 text-[11px]">
                          <span
                            className={`flex items-center gap-1 ${
                              passwordStrength.checks.length
                                ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                                : 'text-zinc-400 dark:text-zinc-500'
                            }`}
                          >
                            <CheckCircle size={12} className="shrink-0" /> 8+ Characters
                          </span>
                          <span
                            className={`flex items-center gap-1 ${
                              passwordStrength.checks.upper && passwordStrength.checks.lower
                                ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                                : 'text-zinc-400 dark:text-zinc-500'
                            }`}
                          >
                            <CheckCircle size={12} className="shrink-0" /> Upper & lowercase
                          </span>
                          <span
                            className={`flex items-center gap-1 ${
                              passwordStrength.checks.number
                                ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                                : 'text-zinc-400 dark:text-zinc-500'
                            }`}
                          >
                            <CheckCircle size={12} className="shrink-0" /> At least 1 number
                          </span>
                          <span
                            className={`flex items-center gap-1 ${
                              passwordStrength.checks.special
                                ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                                : 'text-zinc-400 dark:text-zinc-500'
                            }`}
                          >
                            <CheckCircle size={12} className="shrink-0" /> Special symbol (!@#)
                          </span>
                        </div>
                      </div>
                    )}

                    {signupErrors.password && (
                      <p className="text-xs font-semibold text-rose-600 dark:text-rose-400 mt-1 flex items-center gap-1.5">
                        <AlertCircle size={14} className="shrink-0" />
                        <span>{signupErrors.password}</span>
                      </p>
                    )}
                  </motion.div>

                  {/* Confirm Password Input with Show/Hide Toggle */}
                  <motion.div
                    animate={
                      shakeFields['signup-confirm-password']
                        ? { x: [-10, 10, -8, 8, -4, 4, 0], transition: { duration: 0.35 } }
                        : { x: 0 }
                    }
                  >
                    <label
                      htmlFor="signup-confirm-password-input"
                      className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300 mb-1.5"
                    >
                      Confirm Password
                    </label>
                    <div className="relative flex items-center">
                      <Lock
                        size={18}
                        className={`absolute left-3.5 pointer-events-none transition-colors ${
                          signupErrors.confirmPassword ? 'text-rose-500' : 'text-zinc-400 dark:text-zinc-500'
                        }`}
                        aria-hidden="true"
                      />
                      <input
                        id="signup-confirm-password-input"
                        type={showConfirmPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => {
                          setConfirmPassword(e.target.value);
                          if (signupErrors.confirmPassword) {
                            setSignupErrors((prev) => ({ ...prev, confirmPassword: undefined }));
                          }
                        }}
                        placeholder="Re-enter your password"
                        className={`w-full pl-10 pr-11 py-2.5 sm:py-3 min-h-[44px] bg-zinc-50 dark:bg-zinc-800/80 hover:bg-zinc-100/70 dark:hover:bg-zinc-800 focus:bg-white dark:focus:bg-zinc-800 text-zinc-900 dark:text-white border rounded-xl focus:outline-none text-sm transition-all placeholder:text-zinc-400 dark:placeholder:text-zinc-500 font-medium ${
                          signupErrors.confirmPassword
                            ? 'border-rose-400 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20'
                            : 'border-zinc-300 dark:border-zinc-700 focus:border-blue-600 dark:focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((prev) => !prev)}
                        className="absolute right-2 text-zinc-400 hover:text-zinc-700 dark:text-zinc-500 dark:hover:text-zinc-200 transition-colors p-2 min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer"
                        aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                      >
                        {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                    {signupErrors.confirmPassword && (
                      <p className="text-xs font-semibold text-rose-600 dark:text-rose-400 mt-1 flex items-center gap-1.5">
                        <AlertCircle size={14} className="shrink-0" />
                        <span>{signupErrors.confirmPassword}</span>
                      </p>
                    )}
                  </motion.div>

                  {/* Terms and Conditions & Privacy Policy Checkbox */}
                  <motion.div
                    animate={
                      shakeFields['signup-terms']
                        ? { x: [-10, 10, -8, 8, -4, 4, 0], transition: { duration: 0.35 } }
                        : { x: 0 }
                    }
                    className="pt-1"
                  >
                    <label className="flex items-start gap-2.5 cursor-pointer select-none group min-h-[36px]">
                      <input
                        type="checkbox"
                        checked={agreeToTerms}
                        onChange={(e) => {
                          setAgreeToTerms(e.target.checked);
                          if (signupErrors.agreeToTerms) {
                            setSignupErrors((prev) => ({ ...prev, agreeToTerms: undefined }));
                          }
                        }}
                        className="w-4 h-4 mt-0.5 rounded text-blue-600 focus:ring-blue-500/30 border-zinc-300 dark:border-zinc-700 dark:bg-zinc-800 cursor-pointer"
                      />
                      <span className="text-xs text-zinc-600 dark:text-zinc-400 leading-snug">
                        I agree to the{' '}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setShowTermsModal(true);
                          }}
                          className="font-semibold text-blue-600 hover:underline dark:text-blue-400 inline cursor-pointer"
                        >
                          Terms and Conditions
                        </button>{' '}
                        and{' '}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setShowTermsModal(true);
                          }}
                          className="font-semibold text-blue-600 hover:underline dark:text-blue-400 inline cursor-pointer"
                        >
                          Privacy Policy
                        </button>
                      </span>
                    </label>
                    {signupErrors.agreeToTerms && (
                      <p className="text-xs font-semibold text-rose-600 dark:text-rose-400 mt-1 flex items-center gap-1.5">
                        <AlertCircle size={14} className="shrink-0" />
                        <span>{signupErrors.agreeToTerms}</span>
                      </p>
                    )}
                  </motion.div>

                  {/* Prominent Full-Width Create Account Button */}
                  <button
                    id="btn-signup-submit"
                    type="submit"
                    disabled={signupSubmitting}
                    className="w-full mt-2 py-3.5 px-4 bg-zinc-900 hover:bg-zinc-800 active:bg-black dark:bg-zinc-100 dark:hover:bg-white dark:active:bg-zinc-200 text-white dark:text-zinc-900 text-sm font-bold tracking-wide rounded-xl shadow-md shadow-zinc-950/10 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30 active:scale-[0.99] cursor-pointer disabled:opacity-60 min-h-[48px] flex items-center justify-center gap-2"
                  >
                    {signupSubmitting ? (
                      <>
                        <Loader2 size={18} className="animate-spin" />
                        <span>Creating Account...</span>
                      </>
                    ) : (
                      <span>Create Account</span>
                    )}
                  </button>
                </form>
              )}

              {/* Bottom Navigation Link */}
              <div className="mt-7 text-center text-xs sm:text-sm text-zinc-500 dark:text-zinc-400">
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="font-bold text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 transition-colors cursor-pointer py-1 ml-1"
                >
                  Login
                </button>
              </div>
            </motion.div>
          )}

          {/* ==================== 3. FORGOT PASSWORD PAGE ==================== */}
          {mode === 'forgot-password' && (
            <motion.div
              key="forgot-password-page"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.18 }}
            >
              {forgotSuccess ? (
                <div className="p-5 sm:p-6 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 rounded-2xl text-center space-y-4">
                  <div className="w-12 h-12 bg-emerald-100 dark:bg-emerald-900/60 rounded-full flex items-center justify-center mx-auto text-emerald-600 dark:text-emerald-400">
                    <CheckCircle size={28} />
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-lg font-bold text-emerald-900 dark:text-emerald-200">
                      Reset Link Dispatched
                    </h3>
                    <p className="text-xs sm:text-sm text-emerald-700 dark:text-emerald-300 leading-relaxed">
                      {forgotSuccess}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setLoginEmail(forgotEmail);
                      switchMode('login');
                    }}
                    className="w-full py-3 px-4 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl font-bold text-sm transition-colors cursor-pointer min-h-[44px] flex items-center justify-center gap-2"
                  >
                    <ArrowLeft size={16} />
                    <span>Return to Login</span>
                  </button>
                </div>
              ) : (
                <form onSubmit={handleForgotPassword} noValidate className="space-y-4">
                  
                  {/* Email Input Field */}
                  <motion.div
                    animate={
                      shakeFields['forgot-email']
                        ? { x: [-10, 10, -8, 8, -4, 4, 0], transition: { duration: 0.35 } }
                        : { x: 0 }
                    }
                  >
                    <label
                      htmlFor="forgot-email-input"
                      className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300 mb-1.5"
                    >
                      Email Address
                    </label>
                    <div className="relative flex items-center">
                      <Mail
                        size={18}
                        className={`absolute left-3.5 pointer-events-none transition-colors ${
                          forgotError ? 'text-rose-500' : 'text-zinc-400 dark:text-zinc-500'
                        }`}
                        aria-hidden="true"
                      />
                      <input
                        id="forgot-email-input"
                        type="email"
                        autoComplete="email"
                        value={forgotEmail}
                        onChange={(e) => {
                          setForgotEmail(e.target.value);
                          if (forgotError) setForgotError('');
                        }}
                        placeholder="name@example.com"
                        className={`w-full pl-10 pr-4 py-3 min-h-[44px] bg-zinc-50 dark:bg-zinc-800/80 hover:bg-zinc-100/70 dark:hover:bg-zinc-800 focus:bg-white dark:focus:bg-zinc-800 text-zinc-900 dark:text-white border rounded-xl focus:outline-none text-sm transition-all placeholder:text-zinc-400 dark:placeholder:text-zinc-500 font-medium ${
                          forgotError
                            ? 'border-rose-400 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20'
                            : 'border-zinc-300 dark:border-zinc-700 focus:border-blue-600 dark:focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20'
                        }`}
                      />
                    </div>
                    {forgotError && (
                      <p className="text-xs font-semibold text-rose-600 dark:text-rose-400 mt-1.5 flex items-center gap-1.5">
                        <AlertCircle size={14} className="shrink-0" />
                        <span>{forgotError}</span>
                      </p>
                    )}
                  </motion.div>

                  {/* Prominent Full-Width Send Reset Link Button */}
                  <button
                    id="btn-forgot-submit"
                    type="submit"
                    disabled={forgotSubmitting}
                    className="w-full mt-2 py-3.5 px-4 bg-zinc-900 hover:bg-zinc-800 active:bg-black dark:bg-zinc-100 dark:hover:bg-white dark:active:bg-zinc-200 text-white dark:text-zinc-900 text-sm font-bold tracking-wide rounded-xl shadow-md shadow-zinc-950/10 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30 active:scale-[0.99] cursor-pointer disabled:opacity-60 min-h-[48px] flex items-center justify-center gap-2"
                  >
                    {forgotSubmitting ? (
                      <>
                        <Loader2 size={18} className="animate-spin" />
                        <span>Sending Reset Link...</span>
                      </>
                    ) : (
                      <span>Send Reset Link</span>
                    )}
                  </button>

                  {/* Return to Login Text Link */}
                  <div className="pt-4 text-center">
                    <button
                      type="button"
                      onClick={() => switchMode('login')}
                      className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200 transition-colors cursor-pointer py-1"
                    >
                      <ArrowLeft size={16} />
                      <span>Return to Login</span>
                    </button>
                  </div>
                </form>
              )}
            </motion.div>
          )}

        </AnimatePresence>
      </div>

      {/* Terms & Conditions / Privacy Policy Modal */}
      <AnimatePresence>
        {showTermsModal && (
          <div
            id="terms-modal-backdrop"
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.15 }}
              className="w-full max-w-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xl p-6 relative max-h-[85vh] flex flex-col"
            >
              {/* Close Button */}
              <button
                type="button"
                onClick={() => setShowTermsModal(false)}
                className="absolute top-4 right-4 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 p-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer min-h-[40px] min-w-[40px] flex items-center justify-center"
                aria-label="Close modal"
              >
                <X size={18} />
              </button>

              <div className="flex items-center gap-2.5 mb-3 pr-8">
                <div className="p-2 bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 rounded-xl">
                  <ShieldCheck size={20} />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-zinc-900 dark:text-white">
                    Terms & Privacy Agreement
                  </h3>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    DMM Media Studio Community & Usage Standards
                  </p>
                </div>
              </div>

              <div className="overflow-y-auto flex-1 space-y-4 pr-1 text-xs sm:text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed border-t border-b border-zinc-100 dark:border-zinc-800 py-3.5">
                <section>
                  <h4 className="font-bold text-zinc-900 dark:text-white text-xs uppercase tracking-wider mb-1 flex items-center gap-1.5">
                    <FileText size={14} className="text-blue-500" /> 1. Terms of Service
                  </h4>
                  <p>
                    By registering for an account on DMM Media Studio, you agree to comply with our community guidelines, intellectual property safeguards, and acceptable use policies. You agree not to upload unauthorized copyrighted material, malicious payloads, or harmful media.
                  </p>
                </section>

                <section>
                  <h4 className="font-bold text-zinc-900 dark:text-white text-xs uppercase tracking-wider mb-1 flex items-center gap-1.5">
                    <ShieldCheck size={14} className="text-emerald-500" /> 2. Privacy Policy & Data Security
                  </h4>
                  <p>
                    We value your privacy. Your personal information, credentials, and uploaded media are securely stored and encrypted via Firebase cloud architecture. We do not sell your personal data to third parties. You maintain full ownership and deletion rights of your account and content at all times.
                  </p>
                </section>

                <section>
                  <h4 className="font-bold text-zinc-900 dark:text-white text-xs uppercase tracking-wider mb-1">
                    3. Account Security & Verification
                  </h4>
                  <p>
                    You are responsible for safeguarding your credentials. We provide email verification and secure password reset tools to help you protect your account.
                  </p>
                </section>
              </div>

              <div className="pt-4 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowTermsModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer min-h-[42px]"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAgreeToTerms(true);
                    if (signupErrors.agreeToTerms) {
                      setSignupErrors((prev) => ({ ...prev, agreeToTerms: undefined }));
                    }
                    setShowTermsModal(false);
                  }}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all shadow-sm cursor-pointer min-h-[42px]"
                >
                  I Understand & Accept
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
