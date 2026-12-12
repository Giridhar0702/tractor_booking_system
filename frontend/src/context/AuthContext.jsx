/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useCallback } from 'react';
import { authApi, usersApi } from '../services/api';

const AuthContext = createContext(null);

function loadStoredUser() {
  try {
    const storedUser = localStorage.getItem('user');
    if (!storedUser) return null;
    const parsed = JSON.parse(storedUser);
    const uid = parsed.uid || parsed.id;
    return { ...parsed, id: uid, uid };
  } catch {
    localStorage.removeItem('user');
    return null;
  }
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(loadStoredUser);
  const loading = false;

  const persistUser = useCallback((userData) => {
    const uid = userData.id || userData.uid;
    const { summary: _summary, ...coreUser } = userData;
    let nextSnapshot = { ...coreUser, id: uid, uid };

    setUser((prev) => {
      const merged = { ...(prev || {}), ...coreUser, id: uid, uid };
      nextSnapshot = merged;
      const serialized = JSON.stringify(merged);
      if (prev && JSON.stringify(prev) === serialized) {
        return prev;
      }
      localStorage.setItem('user', serialized);
      return merged;
    });

    return nextSnapshot;
  }, []);

  // Email/Password Login
  const loginWithEmail = async (email, password) => {
    try {
      const userData = await authApi.login(email, password);
      return persistUser(userData);
    } catch (err) {
      if (err.message === 'Invalid email or password') {
        const authErr = new Error(err.message);
        authErr.code = 'auth/invalid-credential';
        throw authErr;
      }
      throw err;
    }
  };

  // Email/Password Registration
  const registerWithEmail = async (email, password, name, role = 'FARMER', extraFields = {}) => {
    try {
      const userData = await authApi.register({
        email,
        password,
        name,
        role,
        ...extraFields
      });
      return persistUser(userData);
    } catch (err) {
      if (err.message === 'Email already in use') {
        const authErr = new Error(err.message);
        authErr.code = 'auth/email-already-in-use';
        throw authErr;
      }
      throw err;
    }
  };

  const currentUid = user?.uid;

  // Fetch latest profile + role summary from PostgreSQL without triggering effect loops
  const refreshUser = useCallback(async (options = {}) => {
    if (!currentUid) return null;
    const freshData = await usersApi.getById(currentUid, options);
    persistUser(freshData);
    return freshData;
  }, [currentUid, persistUser]);

  // Update user role
  const setUserRole = async (selectedRole) => {
    if (!user?.uid) return;
    const updatedServer = await usersApi.updateProfile(user.uid, { role: selectedRole });
    return persistUser(updatedServer);
  };

  // Logout
  const logout = async () => {
    setUser(null);
    localStorage.removeItem('user');
  };

  // Update user profile directly in PostgreSQL
  const updateUserProfile = async (updates) => {
    if (!user?.uid) throw new Error('Not logged in');
    const serverUpdated = await usersApi.updateProfile(user.uid, updates);
    return persistUser(serverUpdated);
  };

  // Change password
  const changePassword = async (currentPassword, newPassword) => {
    if (!user?.uid) throw new Error('Not logged in');
    return usersApi.changePassword(user.uid, currentPassword, newPassword);
  };

  // Delete user account
  const deleteAccount = async () => {
    if (!user?.uid) throw new Error('Not logged in');
    await usersApi.deleteAccount(user.uid);
    localStorage.removeItem('user');
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        loginWithEmail,
        registerWithEmail,
        refreshUser,
        setUserRole,
        logout,
        updateUserProfile,
        changePassword,
        deleteAccount
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
