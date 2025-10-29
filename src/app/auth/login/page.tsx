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
      setMessage(decodeURIComponent(message))
    }
  }, [searchParams])

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)
    setMessage(null)

    try {
      console.log('Initializing Supabase client...')
      const supabase = createClient()
      
      console.log('Attempting to sign in...')
      const { data, error: signInError } = await supabase.auth.signInWithPassword({ 
        email: email.trim(),
        password: password.trim()
      })
      
      if (signInError) {
        console.error('Sign in error:', signInError)
        throw signInError
      }

      console.log('Authentication successful, user:', data.user)
      
      // Get user profile
      console.log('Fetching user profile...')
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', data.user.id)
        .single()
      
      if (profileError) {
        console.error('Profile fetch error:', profileError)
        throw new Error('User profile not found. Please contact support.')
      }

      console.log('Profile data:', profileData)
      
      // Store auth data
      const authData = {
        user: {
          id: data.user.id,
          email: data.user.email,
          role: profileData.role || 'user',
          first_name: profileData.first_name || '',
          last_name: profileData.last_name || ''
        },
        profile: profileData
      }

      // Store in localStorage
      localStorage.setItem('auth', JSON.stringify(authData))
      console.log('Auth data stored in localStorage')

      // Set cookies for server-side access
      const cookieOptions = `path=/; max-age=86400; SameSite=Lax${window.location.protocol === 'https:' ? '; Secure' : ''}` 
      document.cookie = `auth=${encodeURIComponent(JSON.stringify(authData))}; ${cookieOptions}` 
      
      // Redirect to dashboard
      const from = searchParams.get('from') || '/dashboard'
      console.log('Redirecting to:', from)
      window.location.href = from
      
    } catch (error: any) {
      console.error('Login error:', error)
      const errorMessage = error.error_description || error.message || 'An error occurred during login'
      setError(errorMessage)
      
      // If it's a known error, provide more specific feedback
      if (error.message?.includes('Invalid login credentials')) {
        setError('Invalid email or password. Please try again.')
      } else if (error.message?.includes('Email not confirmed')) {
        setError('Please confirm your email before logging in.')
      } else {
        setError(`Login failed: ${errorMessage}`)
      }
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
