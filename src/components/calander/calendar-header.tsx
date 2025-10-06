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
import { Calendar, LogOut, Settings, User, Home, Shield } from "lucide-react"
import { useRouter } from "next/navigation"
import Link from "next/link"

interface CalendarHeaderProps {
  user: any
  profile: any
}

export function CalendarHeader({ user, profile }: CalendarHeaderProps) {
  const router = useRouter()
  const supabase = createClient()

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    router.push("/")
  }

  const initials = `${profile.first_name?.[0] || ""}${profile.last_name?.[0] || ""}`.toUpperCase()
  const isAdmin = ["admin", "super_admin"].includes(profile.role)

  return (
    <header className="bg-white border-b border-gray-200 shadow-sm">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Calendar className="w-8 h-8 text-blue-600" />
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Company Calendar</h1>
              <p className="text-sm text-gray-600">{profile.companies?.name}</p>
            </div>
          </div>

          <nav className="hidden md:flex items-center space-x-6">
            <Link
              href={isAdmin ? "/admin" : "/dashboard"}
              className="text-sm font-medium text-gray-700 hover:text-blue-600 flex items-center gap-1"
            >
              {isAdmin ? <Shield className="w-4 h-4" /> : <Home className="w-4 h-4" />}
              {isAdmin ? "Admin" : "Dashboard"}
            </Link>
            <Link href="/calendar" className="text-sm font-medium text-blue-600 flex items-center gap-1">
              <Calendar className="w-4 h-4" />
              Calendar
            </Link>
          </nav>

          <div className="flex items-center space-x-4">
            <div className="text-right">
              <p className="text-sm font-medium text-gray-900">
                {profile.first_name} {profile.last_name}
              </p>
              <p className="text-xs text-gray-600 capitalize">{profile.role}</p>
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
