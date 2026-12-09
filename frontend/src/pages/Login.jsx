import React, { useState } from 'react';
import { loginUser, registerUser } from '../api';

export default function Login({ onAuthSuccess, notice }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [selectedRole, setSelectedRole] = useState('buyer');
  const [showPassword, setShowPassword] = useState(false);
  const [forgotInfo, setForgotInfo] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleRoleRadioChange = (role) => {
    setSelectedRole(role);
    setError('');
  };

  const fillDemoAccount = (demoRole) => {
    setMode('login');
    setSelectedRole(demoRole);
    setError('');
    if (demoRole === 'admin') {
      setEmail('admin@thrift.test');
      setPassword('admin123');
    } else {
      setEmail('buyer@thrift.test');
      setPassword('buyer123');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      if (mode === 'register') {
        const res = await registerUser({ name, email, password });
        onAuthSuccess(res.user);
      } else {
        const res = await loginUser({ email, password });
        onAuthSuccess(res.user);
      }
    } catch (err) {
      setError(err.message || 'Gagal memproses autentikasi.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-wrapper">
        <div className="login-header">
          <div className="login-logo-row">
            <span className="store-icon" aria-hidden="true">
              <svg viewBox="0 0 36 36" fill="none">
                <rect x="4" y="15" width="28" height="17" rx="2" fill="#E8D8C3" stroke="#5A4634" strokeWidth="2" />
                <path d="M3 15L6 6H30L33 15H3Z" fill="#C97B59" stroke="#5A4634" strokeWidth="2" strokeLinejoin="round" />
                <rect x="14" y="21" width="8" height="11" rx="1" fill="#8C5A3C" />
                <rect x="7" y="19" width="5" height="6" rx="1" fill="#F8FAFC" stroke="#5A4634" strokeWidth="1.5" />
                <rect x="24" y="19" width="5" height="6" rx="1" fill="#F8FAFC" stroke="#5A4634" strokeWidth="1.5" />
              </svg>
            </span>
            <span className="login-brand-name">THRIFT.ITS</span>
          </div>
          <h1 className="login-title">
            {mode === 'login' ? 'Masuk ke Akun Anda' : 'Daftar Akun Buyer'}
          </h1>
          <p className="login-subtitle">
            Belanja pakaian vintage unik, one-of-one grade terjamin
          </p>
        </div>

        <div className="login-card-container">
          <div className="login-pill-badge">
            {mode === 'login' ? 'Masuk sebagai Buyer atau Admin' : 'Registrasi Buyer Baru'}
          </div>

          <div className="login-card">
            {notice && (
              <div className="alert alert-info" role="status">
                {notice}
              </div>
            )}
            {error && (
              <div className="alert alert-error" role="alert">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="login-form">
              {mode === 'register' && (
                <div className="form-group">
                  <label htmlFor="auth-name">Nama Lengkap</label>
                  <input
                    id="auth-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="contoh: Adhwa"
                    required
                  />
                </div>
              )}

              <div className="form-group">
                <label htmlFor="auth-email">Email</label>
                <input
                  id="auth-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="contoh: buyer@thrift.test atau admin@thrift.test"
                  required
                />
              </div>

              <div className="form-group">
                <div className="label-row">
                  <label htmlFor="auth-password">Password</label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      className="link-subtle"
                      onClick={() => setForgotInfo((prev) => !prev)}
                    >
                      Lupa password?
                    </button>
                  )}
                </div>
                <div className="password-input-wrap">
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'register' ? 'Minimal 6 karakter' : '••••••••••••'}
                    required
                  />
                  <button
                    type="button"
                    className="btn-toggle-pw"
                    onClick={() => setShowPassword((prev) => !prev)}
                  >
                    {showPassword ? 'Sembunyikan' : 'Tampilkan'}
                  </button>
                </div>
                {forgotInfo && mode === 'login' && (
                  <p className="field-hint">
                    Untuk pengujian lokal, klik akun demo di bawah untuk mengisi email &amp; password otomatis.
                  </p>
                )}
              </div>

              {mode === 'login' && (
                <div className="role-radio-row">
                  <span className="role-label">Peran:</span>
                  <label className="radio-option">
                    <input
                      type="radio"
                      name="role"
                      value="buyer"
                      checked={selectedRole === 'buyer'}
                      onChange={() => handleRoleRadioChange('buyer')}
                    />
                    <span>Buyer</span>
                  </label>
                  <span className="role-divider">/</span>
                  <label className="radio-option">
                    <input
                      type="radio"
                      name="role"
                      value="admin"
                      checked={selectedRole === 'admin'}
                      onChange={() => handleRoleRadioChange('admin')}
                    />
                    <span>Admin</span>
                  </label>
                </div>
              )}

              <button
                type="submit"
                className="btn-login-submit"
                disabled={submitting}
              >
                {submitting
                  ? 'Memproses...'
                  : mode === 'login'
                    ? 'Masuk Sekarang'
                    : 'Daftar sebagai Buyer'}
              </button>
            </form>

            <div className="login-switch">
              {mode === 'login' ? (
                <>
                  Belum punya akun?{' '}
                  <button
                    type="button"
                    className="link-primary"
                    onClick={() => {
                      setMode('register');
                      setError('');
                    }}
                  >
                    Daftar sebagai Buyer
                  </button>
                </>
              ) : (
                <>
                  Sudah punya akun?{' '}
                  <button
                    type="button"
                    className="link-primary"
                    onClick={() => {
                      setMode('login');
                      setError('');
                    }}
                  >
                    Masuk di sini
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="demo-box">
          <div className="demo-title">
            <span className="demo-icon" aria-hidden="true">Ⓡ</span>
            <span>Akun Demo Pengujian:</span>
          </div>
          <ul className="demo-list">
            <li>
              <button
                type="button"
                className="demo-fill-btn"
                onClick={() => fillDemoAccount('buyer')}
              >
                Buyer: buyer@thrift.test | pass: buyer123
              </button>
            </li>
            <li>
              <button
                type="button"
                className="demo-fill-btn"
                onClick={() => fillDemoAccount('admin')}
              >
                Admin: admin@thrift.test | pass: admin123
              </button>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
