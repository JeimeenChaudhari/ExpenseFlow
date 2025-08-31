import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { ExpenseForm } from '@/components/ExpenseForm'
import { ExpenseList } from '@/components/ExpenseList'
import { supabase } from '@/integrations/supabase/client'
import type { Database } from '@/integrations/supabase/types'
import { Download, Plus, FileSpreadsheet, BarChart3 } from 'lucide-react'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts'
import { format, subDays } from 'date-fns'
import * as XLSX from 'xlsx'

type Expense = Database['public']['Tables']['expenses']['Row']

interface ExpensesPageProps {
  refreshTrigger: number
  onExpenseAdded: () => void
  editingExpense?: Expense | null
  onEditExpense: (expense: Expense) => void
  onCancelEdit: () => void
}

export function ExpensesPage({ 
  refreshTrigger, 
  onExpenseAdded, 
  editingExpense, 
  onEditExpense, 
  onCancelEdit 
}: ExpensesPageProps) {
  const [allExpenses, setAllExpenses] = useState<Expense[]>([])
  type ExpenseOverview = { date: string; fullDate: string; amount: number }
  const [expenseOverviewData, setExpenseOverviewData] = useState<ExpenseOverview[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)

  useEffect(() => {
    fetchExpenses()
  }, [refreshTrigger])

  const fetchExpenses = async () => {
    try {
      setLoading(true)
      const { data: allExpensesData } = await supabase
        .from('expenses')
        .select('*')
        .order('created_at', { ascending: false })
      
      if (allExpensesData) {
        setAllExpenses(allExpensesData)
        
        // Create expense overview data (daily totals for last 30 days)
        const overviewData = generateExpenseOverviewData(allExpensesData)
        setExpenseOverviewData(overviewData)
      }
    } catch (error) {
      console.error('Error fetching expenses:', error)
    } finally {
      setLoading(false)
    }
  }

  const generateExpenseOverviewData = (expensesData: Expense[]) => {
    const last30Days = Array.from({ length: 30 }, (_, i) => {
      const date = new Date()
      date.setDate(date.getDate() - (29 - i))
      return {
        date: format(date, 'MMM dd'),
        fullDate: format(date, 'yyyy-MM-dd'),
        amount: 0
      }
    })

    expensesData.forEach(expense => {
      const expenseDate = format(new Date(expense.created_at), 'yyyy-MM-dd')
      const dayData = last30Days.find(day => day.fullDate === expenseDate)
      if (dayData) {
        dayData.amount += Number(expense.amount)
      }
    })

    return last30Days
  }

  const downloadExpensesToExcel = () => {
    if (allExpenses.length === 0) return

    const workbook = XLSX.utils.book_new()
    
    // Main Expenses Sheet
    const mainExpensesData = allExpenses.map(expense => ({
      'Date': format(new Date(expense.created_at), 'dd/MM/yyyy'),
      'Time': format(new Date(expense.created_at), 'HH:mm:ss'),
      'Description': expense.description,
      'Category': expense.category,
      'Amount (₹)': Number(expense.amount).toFixed(2),
      'Amount (Numeric)': Number(expense.amount),
      'ID': expense.id
    }))

    const mainWorksheet = XLSX.utils.json_to_sheet(mainExpensesData)
    
    // Set column widths
    mainWorksheet['!cols'] = [
      { width: 12 }, // Date
      { width: 10 }, // Time
      { width: 30 }, // Description
      { width: 15 }, // Category
      { width: 12 }, // Amount
      { width: 12 }, // Amount Numeric
      { width: 36 }  // ID
    ]

    XLSX.utils.book_append_sheet(workbook, mainWorksheet, 'All Expenses')

    // Category Summary Sheet
    const categorySummary = allExpenses.reduce((acc, expense) => {
      acc[expense.category] = (acc[expense.category] || 0) + Number(expense.amount)
      return acc
    }, {} as Record<string, number>)

    const categoryData = Object.entries(categorySummary).map(([category, amount]) => ({
      'Category': category,
      'Total Amount (₹)': amount.toFixed(2),
      'Total Amount (Numeric)': amount,
      'Percentage': ((amount / allExpenses.reduce((sum, exp) => sum + Number(exp.amount), 0)) * 100).toFixed(2) + '%'
    }))

    const categoryWorksheet = XLSX.utils.json_to_sheet(categoryData)
    categoryWorksheet['!cols'] = [
      { width: 20 }, // Category
      { width: 15 }, // Total Amount
      { width: 15 }, // Total Amount Numeric
      { width: 12 }  // Percentage
    ]

    XLSX.utils.book_append_sheet(workbook, categoryWorksheet, 'Category Summary')

    // Monthly Summary Sheet
    const monthlySummary = allExpenses.reduce((acc, expense) => {
      const month = format(new Date(expense.created_at), 'MMM yyyy')
      if (!acc[month]) {
        acc[month] = {
          total: 0,
          count: 0,
          categories: {} as Record<string, number>
        }
      }
      acc[month].total += Number(expense.amount)
      acc[month].count += 1
      acc[month].categories[expense.category] = (acc[month].categories[expense.category] || 0) + Number(expense.amount)
      return acc
    }, {} as Record<string, { total: number; count: number; categories: Record<string, number> }>)

    const monthlyData = Object.entries(monthlySummary).map(([month, data]) => ({
      'Month': month,
      'Total Amount (₹)': data.total.toFixed(2),
      'Total Amount (Numeric)': data.total,
      'Number of Transactions': data.count,
      'Average per Transaction (₹)': (data.total / data.count).toFixed(2),
      'Top Category': Object.entries(data.categories).sort(([,a], [,b]) => b - a)[0]?.[0] || 'N/A'
    }))

    const monthlyWorksheet = XLSX.utils.json_to_sheet(monthlyData)
    monthlyWorksheet['!cols'] = [
      { width: 12 }, // Month
      { width: 15 }, // Total Amount
      { width: 15 }, // Total Amount Numeric
      { width: 20 }, // Number of Transactions
      { width: 25 }, // Average per Transaction
      { width: 15 }  // Top Category
    ]

    XLSX.utils.book_append_sheet(workbook, monthlyWorksheet, 'Monthly Summary')

    // Daily Summary Sheet (Last 30 Days)
    const dailyData = expenseOverviewData.map(day => ({
      'Date': day.date,
      'Full Date': day.fullDate,
      'Amount (₹)': day.amount.toFixed(2),
      'Amount (Numeric)': day.amount,
      'Day of Week': format(new Date(day.fullDate), 'EEEE'),
      'Week Number': format(new Date(day.fullDate), 'w')
    }))

    const dailyWorksheet = XLSX.utils.json_to_sheet(dailyData)
    dailyWorksheet['!cols'] = [
      { width: 10 }, // Date
      { width: 12 }, // Full Date
      { width: 12 }, // Amount
      { width: 12 }, // Amount Numeric
      { width: 12 }, // Day of Week
      { width: 10 }  // Week Number
    ]

    XLSX.utils.book_append_sheet(workbook, dailyWorksheet, 'Daily Summary (30 Days)')

    // Summary Statistics Sheet
    const totalAmount = allExpenses.reduce((sum, exp) => sum + Number(exp.amount), 0)
    const averageAmount = totalAmount / allExpenses.length
    const maxAmount = Math.max(...allExpenses.map(exp => Number(exp.amount)))
    const minAmount = Math.min(...allExpenses.map(exp => Number(exp.amount)))

    const statsData = [
      { 'Metric': 'Total Expenses', 'Value': totalAmount.toFixed(2), 'Numeric Value': totalAmount },
      { 'Metric': 'Number of Transactions', 'Value': allExpenses.length.toString(), 'Numeric Value': allExpenses.length },
      { 'Metric': 'Average Transaction', 'Value': averageAmount.toFixed(2), 'Numeric Value': averageAmount },
      { 'Metric': 'Highest Transaction', 'Value': maxAmount.toFixed(2), 'Numeric Value': maxAmount },
      { 'Metric': 'Lowest Transaction', 'Value': minAmount.toFixed(2), 'Numeric Value': minAmount },
      { 'Metric': 'Date Range', 'Value': `${format(new Date(allExpenses[allExpenses.length - 1]?.created_at || new Date()), 'dd/MM/yyyy')} - ${format(new Date(allExpenses[0]?.created_at || new Date()), 'dd/MM/yyyy')}`, 'Numeric Value': 0 },
      { 'Metric': 'Number of Categories', 'Value': Object.keys(categorySummary).length.toString(), 'Numeric Value': Object.keys(categorySummary).length }
    ]

    const statsWorksheet = XLSX.utils.json_to_sheet(statsData)
    statsWorksheet['!cols'] = [
      { width: 20 }, // Metric
      { width: 20 }, // Value
      { width: 15 }  // Numeric Value
    ]

    XLSX.utils.book_append_sheet(workbook, statsWorksheet, 'Summary Statistics')
    
    const fileName = `expense_report_${format(new Date(), 'yyyy-MM-dd_HH-mm-ss')}.xlsx`
    XLSX.writeFile(workbook, fileName)
  }

  const handleExpenseAdded = () => {
    onExpenseAdded()
    setShowForm(false)
  }

  const handleCancelForm = () => {
    setShowForm(false)
    onCancelEdit()
  }

  if (loading) {
    return (
      <div className="space-y-6 p-6">
        <div className="animate-pulse">
          <div className="h-8 bg-muted rounded w-1/4 mb-4"></div>
          <div className="h-64 bg-muted rounded mb-6"></div>
          <div className="h-32 bg-muted rounded"></div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-foreground">Expenses</h1>
        <div className="flex items-center gap-3">
          <Button
            onClick={downloadExpensesToExcel}
            variant="outline"
            className="flex items-center gap-2"
            disabled={allExpenses.length === 0}
          >
            <FileSpreadsheet className="h-4 w-4" />
            Export Excel
          </Button>
          <Button 
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 bg-gradient-primary hover:opacity-90"
          >
            <Plus className="h-4 w-4" />
            Add Expense
          </Button>
        </div>
      </div>

      {/* Expense Form */}
      {(showForm || editingExpense) && (
        <ExpenseForm 
          onExpenseAdded={handleExpenseAdded}
          expense={editingExpense || undefined}
          onCancel={handleCancelForm}
        />
      )}

      {/* Expense Overview Chart */}
      <Card className="bg-gradient-card border-border/50 shadow-card">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-foreground flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-primary" />
              Expense Overview
            </CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              Track your spending trends over the last 30 days
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="text-right">
              <p className="text-sm text-muted-foreground">Total Expenses</p>
              <p className="text-lg font-semibold text-foreground">
                ₹{allExpenses.reduce((sum, exp) => sum + Number(exp.amount), 0).toFixed(2)}
              </p>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={expenseOverviewData}>
              <defs>
                <linearGradient id="expenseGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0}/>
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
                contentStyle={{ 
                  backgroundColor: 'hsl(var(--card))', 
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '8px'
                }}
                formatter={(value) => [`₹${value}`, 'Amount']}
              />
              <Area 
                type="monotone" 
                dataKey="amount" 
                stroke="#8B5CF6" 
                strokeWidth={2}
                fillOpacity={1} 
                fill="url(#expenseGradient)" 
              />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Expense List */}
      <ExpenseList 
        onEditExpense={onEditExpense}
        refreshTrigger={refreshTrigger}
      />
    </div>
  )
}