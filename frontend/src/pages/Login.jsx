import React, { useState } from 'react';
import { loginUser, registerUser } from '../api';
import BrandLogo from '../components/BrandLogo';

export default function Login({ onAuthSuccess, notice }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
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
      setUsername('admin');
      setPassword('admin123');
    } else {
      setUsername('buyer');
      setPassword('buyer123');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      if (mode === 'register') {
        const res = await registerUser({ name, username, password });
        onAuthSuccess(res.user);
      } else {
        const res = await loginUser({ username, password });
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
            <BrandLogo variant="hero" />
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
                    placeholder="contoh: Buyer Adhwa"
                    required
                  />
                </div>
              )}

              <div className="form-group">
                <label htmlFor="auth-username">Username</label>
                <input
                  id="auth-username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="contoh: buyer atau admin"
                  autoComplete="username"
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
                    Untuk pengujian lokal, klik akun demo di bawah untuk mengisi username &amp; password otomatis.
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
                Buyer: username buyer | password: buyer123
              </button>
            </li>
            <li>
              <button
                type="button"
                className="demo-fill-btn"
                onClick={() => fillDemoAccount('admin')}
              >
                Admin: username admin | password: admin123
              </button>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
