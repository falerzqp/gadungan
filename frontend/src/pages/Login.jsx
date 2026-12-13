import React, { useState } from 'react';
import { loginUser, registerUser } from '../api';
import BrandLogo from '../components/BrandLogo';

export default function Login({ onAuthSuccess, notice }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fillDemoAccount = (demoRole) => {
    setMode('login');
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
              <div className="alert alert-danger" role="alert">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="login-form">
              {mode === 'register' && (
                <div className="mb-3">
                  <label htmlFor="auth-name">Nama Lengkap</label>
                  <input
                    className="form-control"
                    id="auth-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="contoh: Buyer Adhwa"
                    required
                  />
                </div>
              )}

              <div className="mb-3">
                <label htmlFor="auth-username">Username</label>
                <input
                  className="form-control"
                  id="auth-username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="contoh: buyer atau admin"
                  autoComplete="username"
                  required
                />
              </div>

              <div className="mb-3">
                <label htmlFor="auth-password">Password</label>
                <div className="password-input-wrap">
                  <input
                    className="form-control"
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
              </div>

              <button
                type="submit"
                className="btn btn-dark w-100"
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
