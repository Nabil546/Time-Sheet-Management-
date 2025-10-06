"use client"

import type React from "react"

import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState, useEffect } from "react"
import { useSearchParams } from "next/navigation"

export default function LoginPage() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const searchParams = useSearchParams()
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()

  useEffect(() => {
    const message = searchParams.get('message')
    if (message) {
      setMessage(message)
    }
  }, [searchParams])

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)

    try {
      // Hardcoded test credentials for development
      if (email === 'test@gmail.com' && password === 'test1234') {
        // Create a mock user object
        const mockUser = {
          id: 'test-user-123',
          email: 'test@gmail.com',
          user_metadata: {
            first_name: 'Test',
            last_name: 'User'
          }
        }

        // Create a mock profile
        const mockProfile = {
          id: mockUser.id,
          email: mockUser.email,
          first_name: mockUser.user_metadata.first_name,
          last_name: mockUser.user_metadata.last_name,
          role: 'admin',
          company_id: 'test-company-123',
          companies: {
            name: 'Test Company',
            domain: 'test.com'
          }
        }

        // Store in localStorage for client-side access
        localStorage.setItem('mockUser', JSON.stringify(mockUser))
        localStorage.setItem('mockProfile', JSON.stringify(mockProfile))
        
        // Set cookies for server-side access
        document.cookie = `mockUser=${encodeURIComponent(JSON.stringify(mockUser))}; path=/; max-age=86400` // 1 day
        document.cookie = `mockProfile=${encodeURIComponent(JSON.stringify(mockProfile))}; path=/; max-age=86400`

        // Redirect to dashboard or previous page
        const from = searchParams.get('from') || '/dashboard'
        router.push(from)
        return
      }

      // If not using test credentials, try normal login
      const supabase = createClient()
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) throw error

      // Rest of your existing auth flow...
    } catch (error: unknown) {
      setError(error instanceof Error ? error.message : "An error occurred")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
      <div className="w-full max-w-md">
        <Card className="shadow-xl border-0">
          <CardHeader className="space-y-1 text-center">
            <CardTitle className="text-3xl font-bold text-gray-900">TimeTracker Pro</CardTitle>
            <CardDescription className="text-gray-600">Sign in to your company account</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-sm font-medium text-gray-700">
                  Company Email
                </Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="john@company.com"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-11"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password" className="text-sm font-medium text-gray-700">
                  Password
                </Label>
                <Input
                  id="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-11"
                />
              </div>
              {message && (
                <div className="p-3 text-sm text-green-700 bg-green-50 border border-green-200 rounded-md">
                  {message}
                </div>
              )}
              {error && !message && (
                <div className="p-3 text-sm text-red-600 bg-red-50 border border-red-200 rounded-md">
                  {error}
                </div>
              )}
              <Button type="submit" className="w-full h-11 bg-blue-600 hover:bg-blue-700" disabled={isLoading}>
                {isLoading ? "Signing in..." : "Sign In"}
              </Button>
            </form>
            <div className="mt-6 text-center text-sm text-gray-600">
              Need an account?{" "}
              <Link href="/auth/signup" className="font-medium text-blue-600 hover:text-blue-500">
                Contact your administrator
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
