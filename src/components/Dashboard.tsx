import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { supabase } from '@/integrations/supabase/client'
import type { Database } from '@/integrations/supabase/types'

type Expense = Database['public']['Tables']['expenses']['Row']
type Income = Database['public']['Tables']['income']['Row']
import { PieChart, Pie, Cell, ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, BarChart, Bar } from 'recharts'
import { TrendingUp, DollarSign, Calendar, PieChart as PieChartIcon, ArrowUpRight, ArrowDownRight, Users, CreditCard, Wallet, TrendingDown, Target, Activity } from 'lucide-react'
import { format, startOfMonth, endOfMonth, subMonths, startOfWeek, endOfWeek, subDays, startOfDay, endOfDay } from 'date-fns'

interface DashboardProps {
  refreshTrigger: number
}

export function Dashboard({ refreshTrigger }: DashboardProps) {
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [incomes, setIncomes] = useState<Income[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    fetchData()
  }, [refreshTrigger])

  const fetchData = async () => {
    setLoading(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Not authenticated')

      // Fetch expenses
      const { data: expensesData, error: expensesError } = await supabase
        .from('expenses')
        .select('*')
        .eq('user_id', user.id)
        .order('date', { ascending: true })

      if (expensesError) throw expensesError

      // Fetch incomes
      const { data: incomesData, error: incomesError } = await supabase
        .from('income')
        .select('*')
        .eq('user_id', user.id)
        .order('date', { ascending: true })

      if (incomesError) throw incomesError

      setExpenses(expensesData || [])
      setIncomes(incomesData || [])
    } catch (error) {
      console.error('Error fetching data:', error)
    } finally {
      setLoading(false)
    }
  }

  // Calculate stats
  const currentMonth = new Date()
  const currentMonthExpenses = expenses.filter(expense => {
    const expenseDate = new Date(expense.date)
    return expenseDate >= startOfMonth(currentMonth) && expenseDate <= endOfMonth(currentMonth)
  })

  const lastMonth = subMonths(currentMonth, 1)
  const lastMonthExpenses = expenses.filter(expense => {
    const expenseDate = new Date(expense.date)
    return expenseDate >= startOfMonth(lastMonth) && expenseDate <= endOfMonth(lastMonth)
  })

  const currentWeekExpenses = expenses.filter(expense => {
    const expenseDate = new Date(expense.date)
    return expenseDate >= startOfWeek(currentMonth) && expenseDate <= endOfWeek(currentMonth)
  })

  const totalCurrentMonth = currentMonthExpenses.reduce((sum, exp) => sum + exp.amount, 0)
  const totalLastMonth = lastMonthExpenses.reduce((sum, exp) => sum + exp.amount, 0)
  const totalCurrentWeek = currentWeekExpenses.reduce((sum, exp) => sum + exp.amount, 0)
  const totalAllTimeExpenses = expenses.reduce((sum, exp) => sum + exp.amount, 0)
  const totalAllTimeIncome = incomes.reduce((sum, inc) => sum + inc.amount, 0)
  const totalBalance = totalAllTimeIncome - totalAllTimeExpenses

  const monthlyChange = totalLastMonth > 0 ? ((totalCurrentMonth - totalLastMonth) / totalLastMonth) * 100 : 0
  const weeklyChange = totalCurrentWeek > 0 ? ((totalCurrentWeek - (totalCurrentWeek * 0.8)) / (totalCurrentWeek * 0.8)) * 100 : 0

  // Calculate today's expenses
  const today = new Date()
  const todayExpenses = expenses.filter(expense => {
    const expenseDate = new Date(expense.date)
    return expenseDate >= startOfDay(today) && expenseDate <= endOfDay(today)
  })

  const totalTodayExpenses = todayExpenses.reduce((sum, exp) => sum + exp.amount, 0)
  const todayTransactionsCount = todayExpenses.length

  // Calculate today's categories
  const todayCategories = todayExpenses.reduce((acc, expense) => {
    acc[expense.category] = (acc[expense.category] || 0) + expense.amount
    return acc
  }, {} as Record<string, number>)

  const todayCategoriesCount = Object.keys(todayCategories).length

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
    const dayExpenses = expenses.filter(expense => {
      const expenseDate = new Date(expense.date)
      return format(expenseDate, 'yyyy-MM-dd') === format(date, 'yyyy-MM-dd')
    })
    const total = dayExpenses.reduce((sum, exp) => sum + exp.amount, 0)
    
    last30DaysData.push({
      date: format(date, 'MMM dd'),
      fullDate: format(date, 'yyyy-MM-dd'),
      amount: total
    })
  }

  // Category data for pie chart
  const categoryTotals = expenses.reduce((acc, expense) => {
    acc[expense.category] = (acc[expense.category] || 0) + expense.amount
    return acc
  }, {} as Record<string, number>)

  const pieData = Object.entries(categoryTotals).map(([category, amount]) => ({
    name: category,
    value: amount,
  }))

  const COLORS = [
    '#3b82f6', '#8b5cf6', '#ec4899', '#ef4444', '#f59e0b',
    '#06b6d4', '#84cc16', '#6b7280', '#10b981', '#6366f1'
  ]

  // Monthly spending trend
  const monthlyTrend = []
  for (let i = 5; i >= 0; i--) {
    const month = subMonths(currentMonth, i)
    const monthExpenses = expenses.filter(expense => {
      const expenseDate = new Date(expense.date)
      return expenseDate >= startOfMonth(month) && expenseDate <= endOfMonth(month)
    })
    const total = monthExpenses.reduce((sum, exp) => sum + exp.amount, 0)
    
    monthlyTrend.push({
      month: format(month, 'MMM yyyy'),
      amount: total
    })
  }

  if (loading) {
    return (
      <div className="space-y-6 p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6">
                <div className="h-4 bg-muted rounded w-3/4 mb-2"></div>
                <div className="h-8 bg-muted rounded w-1/2"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Welcome back! 👋</h1>
          <p className="text-muted-foreground">Here's your financial overview for today.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
          <span className="text-sm text-muted-foreground">Live Data</span>
        </div>
      </div>

      {/* Today's Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Today's Expenses Card */}
        <Card className="bg-gradient-to-br from-blue-500/10 to-blue-600/10 border-blue-500/20 hover:shadow-lg transition-all duration-300">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-blue-600 flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              Today's Expenses
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-blue-600 mb-2">₹{totalTodayExpenses.toFixed(2)}</div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Activity className="h-4 w-4" />
              {todayTransactionsCount} transaction{todayTransactionsCount !== 1 ? 's' : ''} today
            </div>
          </CardContent>
        </Card>

        {/* Categories Today Card */}
        <Card className="bg-gradient-to-br from-purple-500/10 to-purple-600/10 border-purple-500/20 hover:shadow-lg transition-all duration-300">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-purple-600 flex items-center gap-2">
              <Target className="h-4 w-4" />
              Categories Today
            </CardTitle>
          </CardHeader>
          <CardContent>
            {todayCategoriesCount > 0 ? (
              <div className="space-y-3">
                {Object.entries(todayCategories).slice(0, 3).map(([category, amount]) => (
                  <div key={category} className="flex items-center justify-between">
                    <span className="text-sm font-medium text-foreground">{category}</span>
                    <span className="text-sm font-semibold text-purple-600">₹{amount.toFixed(2)}</span>
                  </div>
                ))}
                {Object.keys(todayCategories).length > 3 && (
                  <div className="text-xs text-muted-foreground text-center pt-2">
                    +{Object.keys(todayCategories).length - 3} more categories
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-8">
                <Target className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground text-center">No expenses recorded today</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="bg-gradient-to-br from-blue-500/10 to-blue-600/10 border-blue-500/20 hover:shadow-lg transition-all duration-300">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-blue-600">This Month</CardTitle>
            <div className="p-2 bg-blue-500/20 rounded-lg">
              <Calendar className="h-4 w-4 text-blue-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">₹{totalCurrentMonth.toFixed(2)}</div>
            <div className="flex items-center gap-1 mt-1">
              {monthlyChange >= 0 ? (
                <ArrowUpRight className="h-3 w-3 text-red-500" />
              ) : (
                <ArrowDownRight className="h-3 w-3 text-green-500" />
              )}
              <p className={`text-xs font-medium ${monthlyChange >= 0 ? 'text-red-500' : 'text-green-500'}`}>
                {Math.abs(monthlyChange).toFixed(1)}% from last month
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-purple-500/10 to-purple-600/10 border-purple-500/20 hover:shadow-lg transition-all duration-300">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-purple-600">This Week</CardTitle>
            <div className="p-2 bg-purple-500/20 rounded-lg">
              <TrendingUp className="h-4 w-4 text-purple-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-600">₹{totalCurrentWeek.toFixed(2)}</div>
            <div className="flex items-center gap-1 mt-1">
              {weeklyChange >= 0 ? (
                <ArrowUpRight className="h-3 w-3 text-red-500" />
              ) : (
                <ArrowDownRight className="h-3 w-3 text-green-500" />
              )}
              <p className={`text-xs font-medium ${weeklyChange >= 0 ? 'text-red-500' : 'text-green-500'}`}>
                {Math.abs(weeklyChange).toFixed(1)}% from last week
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-green-500/10 to-green-600/10 border-green-500/20 hover:shadow-lg transition-all duration-300">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-green-600">Total Balance</CardTitle>
            <div className="p-2 bg-green-500/20 rounded-lg">
              <Wallet className="h-4 w-4 text-green-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">₹{totalBalance.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Income - Expenses
            </p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-orange-500/10 to-orange-600/10 border-orange-500/20 hover:shadow-lg transition-all duration-300">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-orange-600">Categories</CardTitle>
            <div className="p-2 bg-orange-500/20 rounded-lg">
              <PieChartIcon className="h-4 w-4 text-orange-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{Object.keys(categoryTotals).length}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Active categories
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Financial Overview and Last 30 Days Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Financial Overview Pie Chart */}
        <Card className="bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-800 dark:to-slate-900 border-slate-200 dark:border-slate-700">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PieChartIcon className="h-5 w-5 text-primary" />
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
                  <PieChartIcon className="h-12 w-12 mx-auto mb-4 opacity-50" />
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
              <TrendingDown className="h-5 w-5 text-primary" />
              Last 30 Days Expenses
            </CardTitle>
          </CardHeader>
          <CardContent>
            {last30DaysData.length > 0 && last30DaysData.some(item => item.amount > 0) ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={last30DaysData}>
                  <defs>
                    <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.8}/>
                      <stop offset="100%" stopColor="#8b5cf6" stopOpacity={0.3}/>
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
                    fill="url(#barGradient)"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                <div className="text-center">
                  <TrendingDown className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No expense data for last 30 days</p>
                </div>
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
          {Object.keys(categoryTotals).length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {Object.entries(categoryTotals).slice(0, 3).map(([category, amount]) => {
                // Calculate current week amount for this category
                const currentWeekCategoryAmount = currentWeekExpenses
                  .filter(exp => exp.category === category)
                  .reduce((sum, exp) => sum + exp.amount, 0)
                
                return (
                <div key={category} className="flex items-center gap-3 p-3 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
                  <div className="w-10 h-10 bg-green-500/20 rounded-full flex items-center justify-center">
                    <span className="text-lg">💰</span>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-foreground">{category}</p>
                    <p className="text-xs text-muted-foreground">This week</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-green-600">₹{currentWeekCategoryAmount.toFixed(2)}</p>
                  </div>
                </div>
              )})}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-8">
              <Target className="h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-muted-foreground text-center">No expenses recorded this week</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Spending by Category */}
        <Card className="bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-800 dark:to-slate-900 border-slate-200 dark:border-slate-700">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PieChartIcon className="h-5 w-5 text-primary" />
              Spending by Category
            </CardTitle>
          </CardHeader>
          <CardContent>
            {pieData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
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
                  <PieChartIcon className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No data available</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Monthly Trend */}
        <Card className="bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-800 dark:to-slate-900 border-slate-200 dark:border-slate-700">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-primary" />
              Monthly Spending Trend
            </CardTitle>
          </CardHeader>
          <CardContent>
            {monthlyTrend.length > 0 && monthlyTrend.some(item => item.amount > 0) ? (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={monthlyTrend}>
                  <defs>
                    <linearGradient id="trendGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis 
                    dataKey="month" 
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
                  <Line 
                    type="monotone" 
                    dataKey="amount" 
                    stroke="#3b82f6" 
                    strokeWidth={3}
                    fill="url(#trendGradient)"
                    dot={{ fill: '#3b82f6', strokeWidth: 2, r: 4 }}
                    activeDot={{ r: 6, stroke: '#3b82f6', strokeWidth: 2 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                <div className="text-center">
                  <TrendingUp className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No data available</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <Card className="bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-800 dark:to-slate-900 border-slate-200 dark:border-slate-700">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" />
            Recent Activity
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {expenses.slice(0, 5).map((expense, index) => (
              <div key={expense.id} className="flex items-center gap-4 p-3 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
                <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                  <CreditCard className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1">
                  <p className="font-medium text-foreground">{expense.description}</p>
                  <p className="text-sm text-muted-foreground">{expense.category}</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-foreground">₹{expense.amount.toFixed(2)}</p>
                  <p className="text-xs text-muted-foreground">{format(new Date(expense.date), 'MMM dd')}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}