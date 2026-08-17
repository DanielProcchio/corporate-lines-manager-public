import React, { createContext, useState, useEffect, useContext } from "react";
import api from "../services/api";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      const savedUser = localStorage.getItem("user");

      if (savedUser) {
        try {
          // Restaurar inicialmente del localStorage para velocidad
          const parsedUser = JSON.parse(savedUser);
          setUser(parsedUser);
          setIsAuthenticated(true);

          // Verificar contra el servidor en segundo plano
          const response = await api.get("/auth/me");
          const fullUser = response.data;

          // Formatear el usuario con su rol primario
          const roleNames = fullUser.roles.map((r) => r.nombre);
          const primaryRole = roleNames[0] || "Consulta";

          const updatedUser = {
            id: fullUser.id,
            email: fullUser.email,
            nombre: fullUser.nombre,
            apellido: fullUser.apellido,
            nombre_completo: `${fullUser.nombre} ${fullUser.apellido}`,
            rol: primaryRole,
            roles: roleNames,
            must_change_password: fullUser.must_change_password,
          };

          setUser(updatedUser);
          localStorage.setItem("user", JSON.stringify(updatedUser));
        } catch (error) {
          console.error("Fallo de token en verificación", error);
          logout();
        }
      }
      setLoading(false);
    };

    checkAuth();
  }, []);

  const login = async (email, password) => {
    setLoading(true);
    try {
      // Usar formulario urlencoded como requiere FastAPI OAuth2
      const formData = new URLSearchParams();
      formData.append("username", email);
      formData.append("password", password);

      const response = await api.post("/auth/login", formData, {
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
      });

      const { rol, nombre_completo, must_change_password } = response.data;

      const loggedUser = {
        email,
        rol,
        nombre_completo,
        must_change_password,
      };

      localStorage.setItem("user", JSON.stringify(loggedUser));

      setUser(loggedUser);
      setIsAuthenticated(true);
      setLoading(false);
      return { success: true };
    } catch (error) {
      setLoading(false);
      const errorMsg =
        error.response?.data?.detail || "Error de conexión. Intente de nuevo.";
      return { success: false, error: errorMsg };
    }
  };

  const logout = async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      // La sesión local debe cerrarse incluso si el servidor no responde.
    }
    localStorage.removeItem("token");
    sessionStorage.removeItem("access_token");
    localStorage.removeItem("user");
    setUser(null);
    setIsAuthenticated(false);
  };

  const hasRole = (allowedRoles) => {
    if (!user) return false;
    return allowedRoles.includes(user.rol);
  };

  const markPasswordChanged = () => {
    setUser((current) => {
      const updated = { ...current, must_change_password: false };
      localStorage.setItem("user", JSON.stringify(updated));
      return updated;
    });
  };

  return (
    <AuthContext.Provider
      value={{ user, isAuthenticated, loading, login, logout, hasRole, markPasswordChanged }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
