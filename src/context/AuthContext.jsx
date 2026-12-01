import { createContext, useContext, useState } from "react";
import authService from "../services/authService";
import { connectSocket, disconnectSocket, identifySocket } from "../services/socket";

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() =>
    authService.isAuthenticated() ? authService.getCurrentUser() : null
  );

  const login = async (email, password) => {
    const result = await authService.login({ email, password });
    if (result.success) {
      setUser(result.data.user);
      connectSocket();
      identifySocket(result.data.user);
      return { success: true, user: result.data.user };
    }
    return { success: false, error: result.error };
  };

  const loginDemo = (email) => {
    const result = authService.loginDemo(email);
    setUser(result.data.user);
    return result;
  };

  const logout = () => {
    disconnectSocket();
    authService.logout();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, loginDemo, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
