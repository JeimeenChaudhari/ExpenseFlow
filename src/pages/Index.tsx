import { useState, useEffect } from 'react'
import { supabase } from '@/integrations/supabase/client'
import type { User } from '@supabase/supabase-js'
import type { Database } from '@/integrations/supabase/types'
import { AuthForm } from '@/components/AuthForm'
import { AppSidebar } from '@/components/AppSidebar'
import { ModernDashboard } from '@/components/ModernDashboard'
import { ExpenseForm } from '@/components/ExpenseForm'
import { ExpenseList } from '@/components/ExpenseList'
import { ExpensesPage } from '@/pages/ExpensesPage'
import { IncomeForm } from '@/components/IncomeForm'
import { IncomeList } from '@/components/IncomeList'
import { Settings } from '@/components/Settings'
import { ThemeToggle } from '@/components/ThemeToggle'
import { ProfileImageUpload } from '@/components/ProfileImageUpload'
import { useToast } from '@/hooks/use-toast'
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar'
import { Button } from '@/components/ui/button'
import { Plus } from 'lucide-react'

type Expense = Database['public']['Tables']['expenses']['Row']
type Income = Database['public']['Tables']['income']['Row']

const Index = () => {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [isLogin, setIsLogin] = useState(true)
  const [activeTab, setActiveTab] = useState('dashboard')
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null)
  const [editingIncome, setEditingIncome] = useState<Income | null>(null)
  const [refreshTrigger, setRefreshTrigger] = useState(0)
  const { toast } = useToast()

  useEffect(() => {
    // Check current session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
      setLoading(false)
    })

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
    })

    return () => subscription.unsubscribe()
  }, [])

  const handleExpenseAdded = () => {
    setRefreshTrigger(prev => prev + 1)
    setEditingExpense(null)
    if (activeTab === 'add') {
      setActiveTab('expenses')
    }
  }

  const handleEditExpense = (expense: Expense) => {
    setEditingExpense(expense)
    setActiveTab('add')
  }

  const handleCancelEdit = () => {
    setEditingExpense(null)
  }

  const handleIncomeAdded = () => {
    setRefreshTrigger(prev => prev + 1)
    setEditingIncome(null)
    if (activeTab === 'addIncome') {
      setActiveTab('income')
    }
  }

  const handleEditIncome = (income: Income) => {
    setEditingIncome(income)
    setActiveTab('addIncome')
  }

  const handleCancelIncomeEdit = () => {
    setEditingIncome(null)
  }

  const handleSignOut = async () => {
    try {
      const { error } = await supabase.auth.signOut()
      if (error) throw error
      toast({
        title: "Signed out successfully",
        description: "You have been logged out of your account.",
      })
    } catch (error) {
      toast({
        title: "Error signing out",
        description: "Please try again.",
        variant: "destructive",
      })
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-background p-4">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <h1 className="text-5xl font-bold bg-gradient-primary bg-clip-text text-transparent mb-4">
              ExpenseFlow
            </h1>
            <p className="text-muted-foreground text-lg">
              Take control of your finances with smart expense tracking
            </p>
          </div>
          <AuthForm 
            isLogin={isLogin} 
            onToggleMode={() => setIsLogin(!isLogin)} 
          />
        </div>
      </div>
    )
  }

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <ModernDashboard refreshTrigger={refreshTrigger} onTabChange={setActiveTab} />
      case 'expenses':
        return (
          <ExpensesPage
            refreshTrigger={refreshTrigger}
            onExpenseAdded={handleExpenseAdded}
            editingExpense={editingExpense}
            onEditExpense={handleEditExpense}
            onCancelEdit={handleCancelEdit}
          />
        )
      case 'income':
        return (
          <IncomeList 
            onEditIncome={handleEditIncome}
            onAddIncome={() => setActiveTab('addIncome')}
            refreshTrigger={refreshTrigger}
          />
        )
      case 'addIncome':
        return (
          <IncomeForm 
            onIncomeAdded={handleIncomeAdded}
            income={editingIncome}
            onCancel={editingIncome ? handleCancelIncomeEdit : undefined}
          />
        )
      case 'settings':
        return <Settings />
      default:
        return <ModernDashboard refreshTrigger={refreshTrigger} onTabChange={setActiveTab} />
    }
  }

  return (
    <SidebarProvider>
      <div className="min-h-screen w-full bg-gradient-background flex">
        <AppSidebar 
          userEmail={user.email || ''}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          onSignOut={handleSignOut}
        />
        
        <div className="flex-1 flex flex-col">
          {/* Header */}
          <header className="h-16 border-b border-border/50 bg-card/50 backdrop-blur-sm flex items-center justify-between px-6">
            <SidebarTrigger className="text-foreground hover:bg-accent" />
            
            <div className="flex items-center gap-4">
              {activeTab === 'dashboard' && (
                <Button 
                  onClick={() => setActiveTab('expenses')}
                  className="flex items-center gap-2 bg-gradient-to-r from-primary to-accent hover:opacity-90 shadow-lg"
                >
                  <Plus className="h-4 w-4" />
                  Add Expenses
                </Button>
              )}
              <ProfileImageUpload userEmail={user.email} />
              <ThemeToggle />
            </div>
          </header>

          {/* Main Content */}
          <main className="flex-1 overflow-auto">
            {renderContent()}
          </main>
        </div>
      </div>
    </SidebarProvider>
  )
};

export default Index;
