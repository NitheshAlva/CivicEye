"use client"

import { createContext, useContext, useEffect, useState, type ReactNode } from "react"
import { api } from "@/lib/api"
import { useRouter } from "next/navigation"

interface User {
  id: string
  name: string
  email: string
  role: "citizen" | "admin"
}

interface AuthState {
  isLoggedIn: boolean
  user: User | null
  isLoading: boolean
}

interface AuthContextType extends AuthState {
  login: (email: string, password: string, isAdmin?: boolean) => Promise<boolean>
  signup: (userData: { name: string; email: string; password: string; phone?: string }) => Promise<boolean>
  logout: () => Promise<void>
  fetchUserInfo: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? ""

export function AuthProvider({ children }: { children: ReactNode }) {
  const [authState, setAuthState] = useState<AuthState>({
    isLoggedIn: false,
    user: null,
    isLoading: true,
  })
  const router = useRouter()

  const fetchUserInfo = async () => {
    try {
      const { data: user } = await api.get("/api/users/me")
      setAuthState({
        isLoggedIn: true,
        user,
        isLoading: false,
      })
    } catch (error) {
      setAuthState({
        isLoggedIn: false,
        user: null,
        isLoading: false,
      })
    }
  }

  const login = async (email: string, password: string, isAdmin = false): Promise<boolean> => {
    try {
      const endpoint = isAdmin ? "/api/admin/login" : "/api/users/login"
      await api.post(endpoint, { email, password })
      await fetchUserInfo()
      const redirectPath = isAdmin ? "/admin" : "/my-complaints"
      router.push(redirectPath)
      return true
    } catch (error) {
      return false
    }
  }

  const signup = async (userData: { name: string; email: string; password: string; phone?: string }): Promise<boolean> => {
    try {
      await api.post("/api/users/signup", userData)
      return await login(userData.email, userData.password)
    } catch (error) {
      return false
    }
  }

  const logout = async () => {
    try {
      await api.post("/api/users/logout")
    } catch (error) {
      // ignore
    } finally {
      setAuthState({ isLoggedIn: false, user: null, isLoading: false })
      router.push("/")
    }
  }

  useEffect(() => {
    fetchUserInfo()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <AuthContext.Provider
      value={{
        ...authState,
        login,
        signup,
        logout,
        fetchUserInfo,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
