import { useState } from 'react'
import { Home, CreditCard, MapPin, CheckSquare, Settings, HelpCircle, Menu } from 'lucide-react'
import { NavLink, useLocation } from 'react-router-dom'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
  useSidebar,
} from '@/components/ui/sidebar'

const navigationItems = [
  { title: "Dashboard", path: "/", icon: Home },
  { title: "Income", path: "/income", icon: CreditCard },
  { title: "Expenses", path: "/expenses", icon: CreditCard },
  { title: "Settings", path: "/settings", icon: Settings },
]

interface AppSidebarProps {
  userEmail: string
  activeTab: string
  onTabChange: (tab: string) => void
  onSignOut: () => void
}

export function AppSidebar({ userEmail, activeTab, onTabChange, onSignOut }: AppSidebarProps) {
  const { state } = useSidebar()
  const isCollapsed = state === 'collapsed'
  
  const getUserInitials = (email: string) => {
    return email.split('@')[0].slice(0, 2).toUpperCase()
  }

  const getTabFromPath = (path: string) => {
    if (path === '/') return 'dashboard'
    if (path === '/expenses') return 'expenses'
    if (path === '/income') return 'income'
    return path.slice(1)
  }

  const handleNavClick = (path: string) => {
    const tab = getTabFromPath(path)
    onTabChange(tab)
  }

  return (
    <Sidebar className="border-r border-sidebar-border bg-sidebar-background">
      <SidebarContent className="p-6">
        {/* User Profile */}
        <div className={`flex items-center gap-3 mb-8 ${isCollapsed ? 'justify-center' : ''}`}>
          <Avatar className="h-12 w-12 border-2 border-primary/20">
            <AvatarImage src="" alt="User avatar" />
            <AvatarFallback className="bg-gradient-primary text-primary-foreground font-semibold">
              {getUserInitials(userEmail)}
            </AvatarFallback>
          </Avatar>
          {!isCollapsed && (
            <div className="flex-1">
              <h3 className="text-sidebar-foreground font-semibold text-sm">
                {userEmail.split('@')[0]}
              </h3>
              <p className="text-sidebar-foreground/60 text-xs">
                {userEmail}
              </p>
            </div>
          )}
        </div>

        {/* Navigation */}
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu className="space-y-2">
              {navigationItems.map((item) => {
                const isActive = getTabFromPath(item.path) === activeTab
                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton 
                      onClick={() => handleNavClick(item.path)}
                      className={`
                        w-full h-12 rounded-xl transition-all duration-200 group
                        ${isActive 
                          ? 'bg-sidebar-accent text-sidebar-primary font-medium shadow-lg' 
                          : 'text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground'
                        }
                        ${isCollapsed ? 'justify-center px-2' : 'justify-start px-4'}
                      `}
                    >
                      <item.icon className={`h-5 w-5 ${isActive ? 'text-sidebar-primary' : ''} ${!isCollapsed ? 'mr-3' : ''}`} />
                      {!isCollapsed && (
                        <span className="text-sm font-medium">
                          {item.title}
                        </span>
                      )}
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Support & Logout */}
        <div className="mt-auto pt-8 space-y-4">
          <div className="space-y-2">
            <Button
              onClick={() => window.open('mailto:jeimeenfx3031@gmail.com', '_blank')}
              variant="outline"
              className="w-full justify-start h-10 text-sm"
            >
              ✉️ Email Support
            </Button>
            <Button
              onClick={onSignOut}
              variant="destructive"
              className="w-full justify-start h-10 text-sm"
            >
              🚪 Logout
            </Button>
          </div>
          
          {/* Brand */}
          {!isCollapsed && (
            <div className="text-center">
              <h2 className="text-xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                ExpenseFlow
              </h2>
              <div className="flex justify-center mt-1">
                <div className="w-6 h-1 bg-gradient-to-r from-primary to-accent rounded-full"></div>
              </div>
            </div>
          )}
        </div>
      </SidebarContent>
    </Sidebar>
  )
}