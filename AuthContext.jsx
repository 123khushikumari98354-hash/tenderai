import React, { createContext, useContext, useEffect, useState } from "react";
import api from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [businessProfile, setBusinessProfile] = useState(null);
  const [subscription, setSubscription] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshAuth = async () => {
    const token = localStorage.getItem("tenderai_token");
    if (!token) {
      setUser(null);
      setBusinessProfile(null);
      setSubscription(null);
      setLoading(false);
      return;
    }
    try {
      const res = await api.get("/auth/me");
      setUser(res.data.user);
      setBusinessProfile(res.data.business_profile);
      setSubscription(res.data.subscription);
    } catch {
      localStorage.removeItem("tenderai_token");
      setUser(null);
      setBusinessProfile(null);
      setSubscription(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshAuth();
  }, []);

  const login = async (email, password) => {
    const res = await api.post("/auth/login", { email, password });
    localStorage.setItem("tenderai_token", res.data.access_token);
    setUser(res.data.user);
    setBusinessProfile(res.data.business_profile);
    setSubscription(res.data.subscription);
    return res.data;
  };

  const register = async (payload) => {
    const res = await api.post("/auth/register", payload);
    localStorage.setItem("tenderai_token", res.data.access_token);
    setUser(res.data.user);
    setBusinessProfile(res.data.business_profile);
    setSubscription(res.data.subscription);
    return res.data;
  };

  const logout = async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      // Ignore network errors on logout
    } finally {
      localStorage.removeItem("tenderai_token");
      setUser(null);
      setBusinessProfile(null);
      setSubscription(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        businessProfile,
        subscription,
        setUser,
        setBusinessProfile,
        setSubscription,
        loading,
        login,
        register,
        logout,
        refreshAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
