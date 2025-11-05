"use client"

import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Shield, LogOut, Settings, User, Calendar, FileText, BarChart3 } from "lucide-react"
import { useRouter } from "next/navigation"
import Link from "next/link"

interface AdminHeaderProps {
  user: any
  profile: any
}

export function AdminHeader({ user, profile }: AdminHeaderProps) {
  const router = useRouter()
  const supabase = createClient()

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    router.push("/")
  }

  const initials = `${profile.first_name?.[0] || ""}${profile.last_name?.[0] || ""}`.toUpperCase()

  return (
    <header className="bg-white border-b border-gray-200 shadow-sm">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Shield className="w-8 h-8 text-blue-600" />
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
              <p className="text-sm text-gray-600">{profile.companies?.name}</p>
            </div>
          </div>

          <nav className="hidden md:flex items-center space-x-6">
            <Link href="/admin" className="text-sm font-medium text-gray-700 hover:text-blue-600">
              Dashboard
            </Link>
            <Link
              href="/admin/timesheets"
              className="text-sm font-medium text-gray-700 hover:text-blue-600 flex items-center gap-1"
            >
              <FileText className="w-4 h-4" />
              Timesheets
            </Link>
            <Link
              href="/admin/leave-requests"
              className="text-sm font-medium text-gray-700 hover:text-blue-600 flex items-center gap-1"
            >
              <Calendar className="w-4 h-4" />
              Leave Requests
            </Link>
            <Link
              href="/admin/reports"
              className="text-sm font-medium text-gray-700 hover:text-blue-600 flex items-center gap-1"
            >
              <BarChart3 className="w-4 h-4" />
              Reports
            </Link>
            <Link
              href="/calendar"
              className="text-sm font-medium text-gray-700 hover:text-blue-600 flex items-center gap-1"
            >
              <Calendar className="w-4 h-4" />
              Calendar
            </Link>
          </nav>

          <div className="flex items-center space-x-4">
            <div className="text-right">
              <p className="text-sm font-medium text-gray-900">
                {profile.first_name} {profile.last_name}
              </p>
              <p className="text-xs text-blue-600 capitalize font-medium">{profile.role}</p>
            </div>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-10 w-10 rounded-full">
                  <Avatar className="h-10 w-10">
                    <AvatarFallback className="bg-blue-600 text-white">{initials}</AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56" align="end">
                <DropdownMenuItem>
                  <User className="mr-2 h-4 w-4" />
                  Profile
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <Settings className="mr-2 h-4 w-4" />
                  Settings
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleSignOut}>
                  <LogOut className="mr-2 h-4 w-4" />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    </header>
  )
}
