import { useEffect, useState } from 'react';
import { AuthContext } from './useAuth';
import { loginUser, registerUser, getCurrentUser } from '../api/auth';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('token')));

  // On app load, check if we have a saved token and fetch the user
  useEffect(() => {
    if (!localStorage.getItem('token')) return;
    getCurrentUser()
      .then((res) => setUser(res.data))
      .catch(console.error) // an expired login is handled in api/axios.js
      .finally(() => setLoading(false));
  }, []);

  const login = async (email, password) => {
    const res = await loginUser({ email, password });
    localStorage.setItem('token', res.data.token);
    setUser(res.data.user);
  };

  const register = async (name, email, password) => {
    const res = await registerUser({ name, email, password });
    localStorage.setItem('token', res.data.token);
    setUser(res.data.user);
  };

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

