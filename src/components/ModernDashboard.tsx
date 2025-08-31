import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { supabase } from '@/integrations/supabase/client'
import type { Database } from '@/integrations/supabase/types'
import { Plus, TrendingUp, TrendingDown, Calendar, DollarSign, ArrowUpRight, ArrowDownRight, Activity, Target, Wallet, TrendingDownIcon } from 'lucide-react'
import { format, isToday, startOfWeek, endOfWeek, subDays } from 'date-fns'
import { ResponsiveContainer, PieChart, Pie, Tooltip, Cell } from 'recharts'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts'

type Expense = Database['public']['Tables']['expenses']['Row']
type Income = Database['public']['Tables']['income']['Row']

interface ModernDashboardProps {
  refreshTrigger: number
  onTabChange: (tab: string) => void
}

export function ModernDashboard({ refreshTrigger, onTabChange }: ModernDashboardProps) {
  const [todayExpenses, setTodayExpenses] = useState<Expense[]>([])
  const [allExpenses, setAllExpenses] = useState<Expense[]>([])
  const [allIncomes, setAllIncomes] = useState<Income[]>([])
  const [loading, setLoading] = useState(true)
  const [todayTotal, setTodayTotal] = useState(0)
  const [categoryData, setCategoryData] = useState<{[key: string]: number}>({})
  const [weeklyData, setWeeklyData] = useState<{[key: string]: number}>({})

  useEffect(() => {
    fetchData()
  }, [refreshTrigger])

  const fetchData = async () => {
    try {
      setLoading(true)
      
      // Fetch expenses
      const { data: expensesData, error: expensesError } = await supabase
        .from('expenses')
        .select('*')
        .order('created_at', { ascending: false })

      if (expensesError) throw expensesError
      
      // Fetch incomes
      const { data: incomesData, error: incomesError } = await supabase
        .from('income')
        .select('*')
        .order('created_at', { ascending: false })

      if (incomesError) throw incomesError

      setAllExpenses(expensesData || [])
      setAllIncomes(incomesData || [])
      
      // Filter today's expenses
      const today = new Date()
      const todaysExpenses = (expensesData || []).filter(expense => 
        isToday(new Date(expense.created_at))
      )
      
      setTodayExpenses(todaysExpenses)
      
      // Calculate today's total
      const total = todaysExpenses.reduce((sum, expense) => sum + Number(expense.amount), 0)
      setTodayTotal(total)
      
      // Group by category for today
      const categories: {[key: string]: number} = {}
      todaysExpenses.forEach(expense => {
        categories[expense.category] = (categories[expense.category] || 0) + Number(expense.amount)
      })
      setCategoryData(categories)

      // Calculate weekly data
      const weekStart = startOfWeek(today)
      const weekEnd = endOfWeek(today)
      const weeklyExpenses = (expensesData || []).filter(expense => {
        const expenseDate = new Date(expense.created_at)
        return expenseDate >= weekStart && expenseDate <= weekEnd
      })

      const weeklyCategories: {[key: string]: number} = {}
      weeklyExpenses.forEach(expense => {
        weeklyCategories[expense.category] = (weeklyCategories[expense.category] || 0) + Number(expense.amount)
      })
      setWeeklyData(weeklyCategories)
      
    } catch (error) {
      console.error('Error fetching data:', error)
    } finally {
      setLoading(false)
    }
  }

  // Calculate financial overview data
  const totalAllTimeExpenses = allExpenses.reduce((sum, exp) => sum + Number(exp.amount), 0)
  const totalAllTimeIncome = allIncomes.reduce((sum, inc) => sum + Number(inc.amount), 0)
  const totalBalance = totalAllTimeIncome - totalAllTimeExpenses

  // Financial Overview Pie Chart Data
  const financialOverviewData = [
    { name: 'Total Balance', value: Math.max(0, totalBalance), color: '#10b981' },
    { name: 'Total Income', value: totalAllTimeIncome, color: '#3b82f6' },
    { name: 'Total Expenses', value: totalAllTimeExpenses, color: '#ef4444' }
  ].filter(item => item.value > 0)

  // Last 30 Days Expense Data
  const last30DaysData = []
  for (let i = 29; i >= 0; i--) {
    const date = subDays(new Date(), i)
    const dayExpenses = allExpenses.filter(expense => {
      const expenseDate = new Date(expense.created_at)
      return format(expenseDate, 'yyyy-MM-dd') === format(date, 'yyyy-MM-dd')
    })
    const total = dayExpenses.reduce((sum, exp) => sum + Number(exp.amount), 0)
    
    last30DaysData.push({
      date: format(date, 'MMM dd'),
      fullDate: format(date, 'yyyy-MM-dd'),
      amount: total
    })
  }

  const getCategoryIcon = (category: string) => {
    const icons: {[key: string]: string} = {
      'Food & Dining': '🍽️',
      'Transportation': '🚗',
      'Shopping': '🛍️',
      'Entertainment': '🎬',
      'Bills & Utilities': '💡',
      'Healthcare': '🏥',
      'Travel': '✈️',
      'Education': '📚',
      'Other': '📦'
    }
    return icons[category] || '💰'
  }

  const getCategoryColor = (category: string) => {
    const colors: {[key: string]: string} = {
      'Food & Dining': 'bg-orange-500/20 text-orange-600 border-orange-500/30',
      'Transportation': 'bg-blue-500/20 text-blue-600 border-blue-500/30',
      'Shopping': 'bg-purple-500/20 text-purple-600 border-purple-500/30',
      'Entertainment': 'bg-pink-500/20 text-pink-600 border-pink-500/30',
      'Bills & Utilities': 'bg-red-500/20 text-red-600 border-red-500/30',
      'Healthcare': 'bg-green-500/20 text-green-600 border-green-500/30',
      'Travel': 'bg-cyan-500/20 text-cyan-600 border-cyan-500/30',
      'Education': 'bg-yellow-500/20 text-yellow-600 border-yellow-500/30',
      'Other': 'bg-gray-500/20 text-gray-600 border-gray-500/30'
    }
    return colors[category] || colors['Other']
  }

  if (loading) {
    return (
      <div className="space-y-6 p-6">
        <div className="animate-pulse">
          <div className="h-8 bg-muted rounded w-1/4 mb-4"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[...Array(2)].map((_, i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-6">
                  <div className="h-4 bg-muted rounded w-3/4 mb-2"></div>
                  <div className="h-8 bg-muted rounded w-1/2"></div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 p-6">
      {/* Welcome & Quick Stats */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Welcome back! 👋</h1>
          <p className="text-muted-foreground">Here's your financial overview for today.</p>
        </div>
        <Button 
          onClick={() => onTabChange('expenses')}
          className="flex items-center gap-2 bg-gradient-to-r from-primary to-accent hover:opacity-90 shadow-lg"
        >
          <Plus className="h-4 w-4" />
          Add Expenses
        </Button>
      </div>

      {/* Today's Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Today's Total */}
        <Card className="bg-gradient-to-br from-blue-500/10 to-blue-600/10 border-blue-500/20 hover:shadow-lg transition-all duration-300">
          <CardHeader>
            <CardTitle className="text-foreground flex items-center gap-2">
              <Calendar className="h-5 w-5 text-blue-600" />
              Today's Expenses
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-blue-600 mb-2">
              ₹{todayTotal.toFixed(2)}
            </div>
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                {todayExpenses.length} transaction{todayExpenses.length !== 1 ? 's' : ''} today
              </p>
            </div>
            {todayTotal > 0 && (
              <div className="mt-3 p-2 bg-blue-500/10 rounded-lg">
                <p className="text-xs text-blue-600 font-medium">
                  💡 Tip: Track your daily spending to stay on budget
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Today's Categories */}
        <Card className="bg-gradient-to-br from-purple-500/10 to-purple-600/10 border-purple-500/20 hover:shadow-lg transition-all duration-300">
          <CardHeader>
            <CardTitle className="text-foreground flex items-center gap-2">
              <Target className="h-5 w-5 text-purple-600" />
              Categories Today
            </CardTitle>
          </CardHeader>
          <CardContent>
            {Object.keys(categoryData).length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8">
                <Target className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground text-center">No expenses recorded today</p>
              </div>
            ) : (
              <div className="space-y-3">
                {Object.entries(categoryData).map(([category, amount]) => (
                  <div key={category} className="flex items-center justify-between p-3 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-purple-500/20 rounded-full flex items-center justify-center">
                        <span className="text-sm">{getCategoryIcon(category)}</span>
                      </div>
                      <div>
                        <span className="text-sm font-medium text-foreground">{category}</span>
                        <p className="text-xs text-muted-foreground">Today's spending</p>
                      </div>
                    </div>
                    <span className="text-sm font-semibold text-purple-600">₹{amount.toFixed(2)}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Weekly Overview */}
      <Card className="bg-gradient-to-br from-green-500/10 to-green-600/10 border-green-500/20">
        <CardHeader>
          <CardTitle className="text-foreground flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-green-600" />
            This Week's Overview
          </CardTitle>
        </CardHeader>
        <CardContent>
          {Object.keys(weeklyData).length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {Object.entries(weeklyData).slice(0, 3).map(([category, amount]) => (
                <div key={category} className="flex items-center gap-3 p-3 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
                  <div className="w-10 h-10 bg-green-500/20 rounded-full flex items-center justify-center">
                    <span className="text-lg">{getCategoryIcon(category)}</span>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-foreground">{category}</p>
                    <p className="text-xs text-muted-foreground">This week</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-green-600">₹{amount.toFixed(2)}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-8">
              <Target className="h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-muted-foreground text-center">No expenses recorded this week</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Financial Overview and Last 30 Days Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Financial Overview Pie Chart */}
        <Card className="bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-800 dark:to-slate-900 border-slate-200 dark:border-slate-700">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Wallet className="h-5 w-5 text-primary" />
              Financial Overview
            </CardTitle>
          </CardHeader>
          <CardContent>
            {financialOverviewData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={financialOverviewData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {financialOverviewData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip 
                    formatter={(value: number) => [`₹${value.toFixed(2)}`, 'Amount']}
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px'
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                <div className="text-center">
                  <Wallet className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No financial data available</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Last 30 Days Expenses Bar Chart */}
        <Card className="bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-800 dark:to-slate-900 border-slate-200 dark:border-slate-700">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingDownIcon className="h-5 w-5 text-primary" />
              Last 30 Days Expenses
            </CardTitle>
          </CardHeader>
          <CardContent>
            {last30DaysData.length > 0 && last30DaysData.some(item => item.amount > 0) ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={last30DaysData}>
                  <defs>
                    <linearGradient id="barGradient1" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.8}/>
                      <stop offset="100%" stopColor="#8b5cf6" stopOpacity={0.3}/>
                    </linearGradient>
                    <linearGradient id="barGradient2" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#ec4899" stopOpacity={0.8}/>
                      <stop offset="100%" stopColor="#ec4899" stopOpacity={0.3}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis 
                    dataKey="date" 
                    stroke="hsl(var(--muted-foreground))" 
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis 
                    stroke="hsl(var(--muted-foreground))" 
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip 
                    formatter={(value: number) => [`₹${value.toFixed(2)}`, 'Amount']}
                    labelStyle={{ color: 'hsl(var(--foreground))' }}
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--card))', 
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px'
                    }}
                  />
                  <Bar 
                    dataKey="amount" 
                    radius={[4, 4, 0, 0]}
                  >
                    {last30DaysData.map((entry, index) => (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={index % 2 === 0 ? "url(#barGradient1)" : "url(#barGradient2)"} 
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                <div className="text-center">
                  <TrendingDownIcon className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No expense data for last 30 days</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Expenses Today */}
      {todayExpenses.length > 0 && (
        <Card className="bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-800 dark:to-slate-900 border-slate-200 dark:border-slate-700">
          <CardHeader>
            <CardTitle className="text-foreground flex items-center gap-2">
              <Activity className="h-5 w-5 text-primary" />
              Today's Transactions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {todayExpenses.slice(0, 5).map((expense) => (
                <div
                  key={expense.id}
                  className="flex items-center gap-4 p-4 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 hover:shadow-md transition-all duration-200"
                >
                  <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                    <span className="text-lg">{getCategoryIcon(expense.category)}</span>
                  </div>
                  <div className="flex-1">
                    <h3 className="font-medium text-foreground">{expense.description}</h3>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge className={getCategoryColor(expense.category)}>
                        {expense.category}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {format(new Date(expense.created_at), 'HH:mm')}
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-lg font-semibold text-foreground">
                      ₹{Number(expense.amount).toFixed(2)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
            {todayExpenses.length > 5 && (
              <div className="mt-4 text-center">
                <Button variant="outline" size="sm" onClick={() => onTabChange('expenses')}>
                  View All Transactions
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Quick Actions */}
      <Card className="bg-gradient-to-br from-orange-500/10 to-orange-600/10 border-orange-500/20">
        <CardHeader>
          <CardTitle className="text-foreground flex items-center gap-2">
            <Target className="h-5 w-5 text-orange-600" />
            Quick Actions
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Button 
              variant="outline" 
              className="h-16 flex flex-col items-center justify-center gap-2 bg-white dark:bg-slate-800 hover:bg-orange-50 dark:hover:bg-orange-500/10"
              onClick={() => onTabChange('expenses')}
            >
              <Plus className="h-5 w-5 text-orange-600" />
              <span className="text-sm font-medium">Add Expense</span>
            </Button>
            <Button 
              variant="outline" 
              className="h-16 flex flex-col items-center justify-center gap-2 bg-white dark:bg-slate-800 hover:bg-orange-50 dark:hover:bg-orange-500/10"
              onClick={() => onTabChange('income')}
            >
              <TrendingUp className="h-5 w-5 text-orange-600" />
              <span className="text-sm font-medium">Add Income</span>
            </Button>
            <Button 
              variant="outline" 
              className="h-16 flex flex-col items-center justify-center gap-2 bg-white dark:bg-slate-800 hover:bg-orange-50 dark:hover:bg-orange-500/10"
              onClick={() => onTabChange('settings')}
            >
              <Target className="h-5 w-5 text-orange-600" />
              <span className="text-sm font-medium">Settings</span>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}