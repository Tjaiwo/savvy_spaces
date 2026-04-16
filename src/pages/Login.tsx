import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../lib/store';
import { api } from '../lib/mockApi';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { Eye, EyeOff } from 'lucide-react';
import './Login.css';

export const Login: React.FC = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const navigate = useNavigate();
    const loginState = useAuthStore((state: any) => state.loginState);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setIsLoading(true);

        try {
            const { user, token } = await api.login(email, password);
            loginState(user, token);

            if (user.role === 'admin') {
                navigate('/admin');
            } else {
                navigate('/dashboard');
            }
        } catch (err: any) {
            setError(err.message || 'Login failed. Please verify your credentials.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="login-container">
            <div className="login-background" />
            <div className="login-content">
                <Card glass className="login-card animate-fade-in">
                    <div className="login-header">
                        <div className="brand-logo-large">S</div>
                        <h1 className="login-title">SavvySpaces <span className="text-gold">Portal</span></h1>
                        <p className="login-subtitle">Sign in to your account</p>
                    </div>

                    <form onSubmit={handleLogin} className="login-form">
                        <Input
                            label="Email Address"
                            type="email"
                            placeholder="Enter your email"
                            value={email}
                            onChange={(e: any) => setEmail(e.target.value)}
                            required
                        />
                        <Input
                            label="Password"
                            type={showPassword ? 'text' : 'password'}
                            placeholder="Enter your password"
                            value={password}
                            onChange={(e: any) => setPassword(e.target.value)}
                            required
                            suffix={
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(v => !v)}
                                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                                    tabIndex={-1}
                                >
                                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                                </button>
                            }
                        />

                        {error && <div className="login-error-alert">{error}</div>}

                        <div className="login-actions">
                            <Button
                                type="submit"
                                variant="primary"
                                fullWidth
                                disabled={isLoading || !email || !password}
                            >
                                {isLoading ? 'Signing In...' : 'Sign In'}
                            </Button>
                        </div>

                        <div className="login-footer">
                            <p>For account access, please contact your account manager.</p>
                            <p className="text-gold font-medium">Public registration is disabled.</p>
                        </div>
                    </form>
                </Card>
            </div>
        </div>
    );
};
