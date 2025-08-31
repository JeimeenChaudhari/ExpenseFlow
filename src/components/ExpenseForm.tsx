import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { supabase } from '@/integrations/supabase/client'
import type { Database } from '@/integrations/supabase/types'

type Expense = Database['public']['Tables']['expenses']['Row']
import { useToast } from '@/hooks/use-toast'
import { Plus, X, Calendar, DollarSign, Tag, FileText, Save, Loader2 } from 'lucide-react'

interface ExpenseFormProps {
  onExpenseAdded: () => void
  expense?: Expense
  onCancel?: () => void
}

const categories = [
  { value: 'Food & Dining', label: 'Food & Dining', icon: '🍽️' },
  { value: 'Transportation', label: 'Transportation', icon: '🚗' },
  { value: 'Shopping', label: 'Shopping', icon: '🛍️' },
  { value: 'Entertainment', label: 'Entertainment', icon: '🎬' },
  { value: 'Bills & Utilities', label: 'Bills & Utilities', icon: '💡' },
  { value: 'Healthcare', label: 'Healthcare', icon: '🏥' },
  { value: 'Travel', label: 'Travel', icon: '✈️' },
  { value: 'Education', label: 'Education', icon: '📚' },
  { value: 'Other', label: 'Other', icon: '📦' }
]

export function ExpenseForm({ onExpenseAdded, expense, onCancel }: ExpenseFormProps) {
  const [amount, setAmount] = useState(expense?.amount?.toString() || '')
  const [category, setCategory] = useState(expense?.category || '')
  const [description, setDescription] = useState(expense?.description || '')
  const [date, setDate] = useState(expense?.date || new Date().toISOString().split('T')[0])
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<{[key: string]: string}>({})
  const { toast } = useToast()

  const validateForm = () => {
    const newErrors: {[key: string]: string} = {}
    
    if (!amount || parseFloat(amount) <= 0) {
      newErrors.amount = 'Please enter a valid amount'
    }
    
    if (!category) {
      newErrors.category = 'Please select a category'
    }
    
    if (!description.trim()) {
      newErrors.description = 'Please enter a description'
    }
    
    if (!date) {
      newErrors.date = 'Please select a date'
    }
    
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!validateForm()) {
      toast({
        title: 'Validation Error',
        description: 'Please fix the errors in the form',
        variant: 'destructive',
      })
      return
    }

    setLoading(true)

    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Not authenticated')

      const expenseData = {
        amount: parseFloat(amount),
        category,
        description: description.trim(),
        date,
        user_id: user.id
      }

      if (expense?.id) {
        const { error } = await supabase
          .from('expenses')
          .update(expenseData)
          .eq('id', expense.id)
        
        if (error) throw error
        
        toast({
          title: 'Success! 🎉',
          description: 'Expense updated successfully!',
        })
      } else {
        const { error } = await supabase
          .from('expenses')
          .insert([expenseData])
        
        if (error) throw error
        
        toast({
          title: 'Success! 🎉',
          description: 'Expense added successfully!',
        })
      }

      // Reset form if adding new expense
      if (!expense?.id) {
        setAmount('')
        setCategory('')
        setDescription('')
        setDate(new Date().toISOString().split('T')[0])
        setErrors({})
      }
      
      onExpenseAdded()
      onCancel?.()
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (field: string, value: string) => {
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }))
    }
    
    switch (field) {
      case 'amount':
        setAmount(value)
        break
      case 'category':
        setCategory(value)
        break
      case 'description':
        setDescription(value)
        break
      case 'date':
        setDate(value)
        break
    }
  }

  return (
    <Card className="bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-800 dark:to-slate-900 border-slate-200 dark:border-slate-700 shadow-xl">
      <CardHeader className="flex flex-row items-center justify-between bg-gradient-to-r from-primary/10 to-accent/10 border-b border-slate-200 dark:border-slate-700">
        <CardTitle className="flex items-center gap-2 text-foreground">
          <div className="p-2 bg-primary/20 rounded-lg">
            <Plus className="w-5 h-5 text-primary" />
          </div>
          {expense?.id ? 'Edit Expense' : 'Add New Expense'}
        </CardTitle>
        {onCancel && (
          <Button variant="ghost" size="sm" onClick={onCancel} className="hover:bg-red-500/10 hover:text-red-500">
            <X className="w-4 h-4" />
          </Button>
        )}
      </CardHeader>
      <CardContent className="p-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Amount and Date Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="amount" className="flex items-center gap-2 text-sm font-medium">
                <DollarSign className="w-4 h-4 text-green-600" />
                Amount (₹)
              </Label>
              <div className="relative">
                <Input
                  id="amount"
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => handleInputChange('amount', e.target.value)}
                  className={`bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-primary/20 focus:border-primary ${
                    errors.amount ? 'border-red-500 focus:ring-red-500/20' : ''
                  }`}
                />
                {errors.amount && (
                  <p className="text-xs text-red-500 mt-1">{errors.amount}</p>
                )}
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="date" className="flex items-center gap-2 text-sm font-medium">
                <Calendar className="w-4 h-4 text-blue-600" />
                Date
              </Label>
              <div className="relative">
                <Input
                  id="date"
                  type="date"
                  value={date}
                  onChange={(e) => handleInputChange('date', e.target.value)}
                  className={`bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-primary/20 focus:border-primary ${
                    errors.date ? 'border-red-500 focus:ring-red-500/20' : ''
                  }`}
                />
                {errors.date && (
                  <p className="text-xs text-red-500 mt-1">{errors.date}</p>
                )}
              </div>
            </div>
          </div>

          {/* Category Selection */}
          <div className="space-y-2">
            <Label htmlFor="category" className="flex items-center gap-2 text-sm font-medium">
              <Tag className="w-4 h-4 text-purple-600" />
              Category
            </Label>
            <div className="relative">
              <Select value={category} onValueChange={(value) => handleInputChange('category', value)}>
                <SelectTrigger className={`bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-primary/20 focus:border-primary ${
                  errors.category ? 'border-red-500 focus:ring-red-500/20' : ''
                }`}>
                  <SelectValue placeholder="Select a category" />
                </SelectTrigger>
                <SelectContent className="bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
                  {categories.map((cat) => (
                    <SelectItem key={cat.value} value={cat.value} className="hover:bg-slate-100 dark:hover:bg-slate-700">
                      <div className="flex items-center gap-2">
                        <span className="text-lg">{cat.icon}</span>
                        <span>{cat.label}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.category && (
                <p className="text-xs text-red-500 mt-1">{errors.category}</p>
              )}
            </div>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description" className="flex items-center gap-2 text-sm font-medium">
              <FileText className="w-4 h-4 text-orange-600" />
              Description
            </Label>
            <div className="relative">
              <Textarea
                id="description"
                placeholder="Enter expense description (e.g., Lunch at restaurant, Uber ride, etc.)"
                value={description}
                onChange={(e) => handleInputChange('description', e.target.value)}
                className={`bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-primary/20 focus:border-primary resize-none ${
                  errors.description ? 'border-red-500 focus:ring-red-500/20' : ''
                }`}
                rows={3}
              />
              {errors.description && (
                <p className="text-xs text-red-500 mt-1">{errors.description}</p>
              )}
            </div>
          </div>

          {/* Submit Button */}
          <Button 
            type="submit" 
            className="w-full bg-gradient-to-r from-primary to-accent hover:opacity-90 transition-all shadow-lg text-white font-medium h-12"
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                {expense?.id ? 'Updating...' : 'Adding...'}
              </>
            ) : (
              <>
                <Save className="w-4 h-4 mr-2" />
                {expense?.id ? 'Update Expense' : 'Add Expense'}
              </>
            )}
          </Button>

          {/* Quick Tips */}
          <div className="p-4 bg-blue-50 dark:bg-blue-500/10 rounded-lg border border-blue-200 dark:border-blue-500/20">
            <h4 className="text-sm font-medium text-blue-800 dark:text-blue-200 mb-2">💡 Quick Tips:</h4>
            <ul className="text-xs text-blue-700 dark:text-blue-300 space-y-1">
              <li>• Be specific with descriptions for better tracking</li>
              <li>• Use appropriate categories for accurate analytics</li>
              <li>• Regular tracking helps maintain budget discipline</li>
            </ul>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}