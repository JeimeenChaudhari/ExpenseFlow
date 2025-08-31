import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { supabase } from '@/integrations/supabase/client'
import type { Database } from '@/integrations/supabase/types'
import { Edit, Trash2, TrendingUp, Plus, DollarSign, IndianRupee, Calendar, Search, Filter, AlertTriangle, CheckCircle, Target, BarChart3 } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import { format, subDays } from 'date-fns'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, AreaChart, Area } from 'recharts'

type Income = Database['public']['Tables']['income']['Row']

interface IncomeListProps {
  refreshTrigger: number
  onEditIncome: (income: Income) => void
  onAddIncome: () => void
}

export function IncomeList({ refreshTrigger, onEditIncome, onAddIncome }: IncomeListProps) {
  const [incomes, setIncomes] = useState<Income[]>([])
  const [loading, setLoading] = useState(true)
  const [totalIncome, setTotalIncome] = useState(0)
  const [searchTerm, setSearchTerm] = useState('')
  const [sourceFilter, setSourceFilter] = useState('')
  const [sortBy, setSortBy] = useState('date')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc')
  const { toast } = useToast()

  useEffect(() => {
    fetchIncomes()
  }, [refreshTrigger, sourceFilter, sortBy, sortOrder])

  const fetchIncomes = async () => {
    try {
      setLoading(true)
      let query = supabase
        .from('income')
        .select('*')

      if (sourceFilter && sourceFilter !== 'all') {
        query = query.eq('source', sourceFilter)
      }

      // Add sorting
      if (sortBy === 'date') {
        query = query.order('date', { ascending: sortOrder === 'asc' })
      } else if (sortBy === 'amount') {
        query = query.order('amount', { ascending: sortOrder === 'asc' })
      } else {
        query = query.order('created_at', { ascending: sortOrder === 'asc' })
      }

      const { data, error } = await query

      if (error) throw error
      
      setIncomes(data || [])
      
      // Calculate total income
      const total = data?.reduce((sum, income) => sum + Number(income.amount), 0) || 0
      setTotalIncome(total)
    } catch (error) {
      console.error('Error fetching incomes:', error)
    } finally {
      setLoading(false)
    }
  }

  const deleteIncome = async (id: string) => {
    if (!confirm('Are you sure you want to delete this income?')) return

    try {
      const { error } = await supabase
        .from('income')
        .delete()
        .eq('id', id)

      if (error) throw error

      toast({
        title: 'Success! 🎉',
        description: 'Income deleted successfully!',
      })
      fetchIncomes()
    } catch (error: unknown) {
      let message = 'An error occurred'
      if (error instanceof Error) {
        message = error.message
      }
      toast({
        title: 'Error',
        description: message,
        variant: 'destructive',
      })
    }
  }

  const filteredIncomes = incomes.filter(income =>
    income.source.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (income.description && income.description.toLowerCase().includes(searchTerm.toLowerCase()))
  )

  const averageIncome = incomes.length > 0 ? totalIncome / incomes.length : 0
  const uniqueSources = [...new Set(incomes.map(income => income.source))]

  // Generate recent income data for charts
  const recentIncomeData = []
  for (let i = 29; i >= 0; i--) {
    const date = subDays(new Date(), i)
    const dayIncomes = incomes.filter(income => {
      const incomeDate = new Date(income.date)
      return format(incomeDate, 'yyyy-MM-dd') === format(date, 'yyyy-MM-dd')
    })
    const total = dayIncomes.reduce((sum, inc) => sum + Number(inc.amount), 0)
    
    recentIncomeData.push({
      date: format(date, 'MMM dd'),
      fullDate: format(date, 'yyyy-MM-dd'),
      amount: total
    })
  }

  // Source distribution data
  const sourceDistribution = incomes.reduce((acc, income) => {
    acc[income.source] = (acc[income.source] || 0) + Number(income.amount)
    return acc
  }, {} as Record<string, number>)

  const sourceData = Object.entries(sourceDistribution).map(([source, amount]) => ({
    source,
    amount,
    percentage: ((amount / totalIncome) * 100).toFixed(1)
  })).sort((a, b) => b.amount - a.amount)

  if (loading) {
    return (
      <div className="space-y-6 p-6">
        <div className="animate-pulse">
          <div className="h-8 bg-muted rounded w-1/4 mb-6"></div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            {[...Array(3)].map((_, i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-6">
                  <div className="h-4 bg-muted rounded w-3/4 mb-2"></div>
                  <div className="h-6 bg-muted rounded w-1/2"></div>
                </CardContent>
              </Card>
            ))}
          </div>
          {[...Array(3)].map((_, i) => (
            <Card key={i} className="mb-4 animate-pulse">
              <CardContent className="p-6">
                <div className="h-4 bg-muted rounded w-3/4 mb-2"></div>
                <div className="h-6 bg-muted rounded w-1/2"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 p-6">
      {/* Header with Total Income */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Income Tracker</h1>
          <div className="flex items-center gap-2 mt-2">
            <div className="p-2 bg-green-500/20 rounded-lg">
              <IndianRupee className="h-5 w-5 text-green-600" />
            </div>
            <span className="text-2xl font-bold text-green-600">
              ₹{totalIncome.toFixed(2)}
            </span>
            <Badge variant="secondary" className="text-green-600 bg-green-500/10">
              <TrendingUp className="h-3 w-3 mr-1" />
              Total Income
            </Badge>
          </div>
        </div>
        <Button 
          onClick={onAddIncome}
          className="bg-gradient-to-r from-green-500 to-emerald-500 hover:opacity-90 text-white shadow-lg"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Income
        </Button>
      </div>

      {/* Income Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-gradient-to-br from-green-500/10 to-emerald-500/10 border-green-500/20">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-500/20 rounded-lg">
                <DollarSign className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Income</p>
                <p className="text-xl font-bold text-green-600">₹{totalIncome.toFixed(2)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-blue-500/10 to-cyan-500/10 border-blue-500/20">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-500/20 rounded-lg">
                <TrendingUp className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Average Income</p>
                <p className="text-xl font-bold text-blue-600">₹{averageIncome.toFixed(2)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-purple-500/10 to-pink-500/10 border-purple-500/20">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-500/20 rounded-lg">
                <Target className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Income Sources</p>
                <p className="text-xl font-bold text-purple-600">{uniqueSources.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Income Chart */}
        <Card className="bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-800 dark:to-slate-900 border-slate-200 dark:border-slate-700">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-foreground">
              <BarChart3 className="h-5 w-5 text-green-600" />
              Recent Income (Last 30 Days)
            </CardTitle>
          </CardHeader>
          <CardContent>
            {recentIncomeData.length > 0 && recentIncomeData.some(item => item.amount > 0) ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={recentIncomeData}>
                  <defs>
                    <linearGradient id="incomeBarGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#10b981" stopOpacity={0.8}/>
                      <stop offset="100%" stopColor="#10b981" stopOpacity={0.3}/>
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
                    fill="url(#incomeBarGradient)"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                <div className="text-center">
                  <BarChart3 className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No income data for last 30 days</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Income Trend Chart */}
        <Card className="bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-800 dark:to-slate-900 border-slate-200 dark:border-slate-700">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-foreground">
              <TrendingUp className="h-5 w-5 text-blue-600" />
              Income Trend
            </CardTitle>
          </CardHeader>
          <CardContent>
            {recentIncomeData.length > 0 && recentIncomeData.some(item => item.amount > 0) ? (
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={recentIncomeData}>
                  <defs>
                    <linearGradient id="incomeAreaGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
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
                  <Area 
                    type="monotone" 
                    dataKey="amount" 
                    stroke="#3b82f6" 
                    strokeWidth={2}
                    fill="url(#incomeAreaGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                <div className="text-center">
                  <TrendingUp className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No income trend data available</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Source Distribution */}
      {sourceData.length > 0 && (
        <Card className="bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-800 dark:to-slate-900 border-slate-200 dark:border-slate-700">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-foreground">
              <Target className="h-5 w-5 text-purple-600" />
              Income by Source
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {sourceData.slice(0, 6).map((source, index) => (
                <div key={source.source} className="flex items-center gap-3 p-3 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
                  <div className="w-8 h-8 bg-purple-500/20 rounded-full flex items-center justify-center">
                    <span className="text-sm font-medium text-purple-600">{index + 1}</span>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-foreground">{source.source}</p>
                    <p className="text-xs text-muted-foreground">{source.percentage}%</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-purple-600">₹{source.amount.toFixed(2)}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Search and Filter Controls */}
      <Card className="bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-800 dark:to-slate-900 border-slate-200 dark:border-slate-700">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-foreground">
            <div className="p-2 bg-primary/20 rounded-lg">
              <Filter className="w-5 h-5 text-primary" />
            </div>
            Filter & Search
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <Input
                placeholder="Search income by source or description..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-green-500/20 focus:border-green-500"
              />
            </div>
            <Select value={sourceFilter} onValueChange={setSourceFilter}>
              <SelectTrigger className="sm:w-48 bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-green-500/20 focus:border-green-500">
                <SelectValue placeholder="Filter by source" />
              </SelectTrigger>
              <SelectContent className="bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
                <SelectItem value="all">All Sources</SelectItem>
                {uniqueSources.map((source) => (
                  <SelectItem key={source} value={source} className="hover:bg-slate-100 dark:hover:bg-slate-700">
                    {source}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="sm:w-40 bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-green-500/20 focus:border-green-500">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent className="bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
                <SelectItem value="date">Date</SelectItem>
                <SelectItem value="amount">Amount</SelectItem>
                <SelectItem value="created_at">Created</SelectItem>
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
              className="bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700"
            >
              {sortOrder === 'asc' ? '↑' : '↓'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Income List */}
      {incomes.length === 0 ? (
        <Card className="bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-800 dark:to-slate-900 border-slate-200 dark:border-slate-700">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
              <IndianRupee className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-2">No income recorded yet</h3>
            <p className="text-muted-foreground text-center mb-6">
              Start tracking your income to get insights into your financial health
            </p>
            <Button onClick={onAddIncome} className="bg-gradient-to-r from-green-500 to-emerald-500 text-white">
              <Plus className="h-4 w-4 mr-2" />
              Add Your First Income
            </Button>
          </CardContent>
        </Card>
      ) : filteredIncomes.length === 0 ? (
        <Card className="bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-800 dark:to-slate-900 border-slate-200 dark:border-slate-700">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-2">No income found</h3>
            <p className="text-muted-foreground text-center mb-6">
              Try adjusting your search or filter criteria
            </p>
            <Button 
              variant="outline" 
              onClick={() => {
                setSearchTerm('')
                setSourceFilter('')
              }}
            >
              Clear Filters
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredIncomes.map((income) => (
            <Card key={income.id} className="bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-800 dark:to-slate-900 border-slate-200 dark:border-slate-700 hover:shadow-lg transition-all duration-200 group">
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-4 flex-1">
                    {/* Icon */}
                    <div className="w-12 h-12 bg-green-500/20 rounded-xl flex items-center justify-center text-xl">
                      {income.icon || '💰'}
                    </div>
                    
                    {/* Content */}
                    <div className="flex-1">
                      <h3 className="font-semibold text-foreground text-lg">
                        {income.source}
                      </h3>
                      <div className="flex items-center gap-2 mt-1 mb-2">
                        <span className="text-sm text-muted-foreground flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {format(new Date(income.date), 'do MMM yyyy')}
                        </span>
                      </div>
                      {income.description && (
                        <p className="text-muted-foreground text-sm mb-3">
                          {income.description}
                        </p>
                      )}
                      <div className="flex items-center gap-2">
                        <span className="text-2xl font-bold text-green-600">
                          +₹{Number(income.amount).toFixed(2)}
                        </span>
                        <TrendingUp className="h-4 w-4 text-green-600" />
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onEditIncome(income)}
                      className="text-muted-foreground hover:text-blue-600 hover:bg-blue-500/10"
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => deleteIncome(income.id)}
                      className="text-muted-foreground hover:text-red-600 hover:bg-red-500/10"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}