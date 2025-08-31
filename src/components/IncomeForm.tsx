import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { supabase } from '@/integrations/supabase/client'
import type { Database } from '@/integrations/supabase/types'
import { useToast } from '@/hooks/use-toast'
import { Plus, X, DollarSign, Calendar, Tag, FileText, Save, Loader2, TrendingUp, Sparkles } from 'lucide-react'

type Income = Database['public']['Tables']['income']['Row']

interface IncomeFormProps {
  onIncomeAdded: () => void
  income?: Income
  onCancel?: () => void
}

const incomeIcons = [
  '💰', '💵', '💸', '🏦', '💳', '🎯', '📊', '💼', 
  '🚀', '⭐', '🎨', '💻', '🛒', '🏠', '🚗', '✈️'
]

const incomeSources = [
  { value: 'Freelance Development', label: 'Freelance Development', icon: '💻' },
  { value: 'Salary', label: 'Salary', icon: '💼' },
  { value: 'Interest from Savings', label: 'Interest from Savings', icon: '🏦' },
  { value: 'E-commerce Sales', label: 'E-commerce Sales', icon: '🛒' },
  { value: 'Graphic Design', label: 'Graphic Design', icon: '🎨' },
  { value: 'Affiliate Marketing', label: 'Affiliate Marketing', icon: '📊' },
  { value: 'YouTube Revenue', label: 'YouTube Revenue', icon: '📺' },
  { value: 'Rental Income', label: 'Rental Income', icon: '🏠' },
  { value: 'Consulting', label: 'Consulting', icon: '💼' },
  { value: 'Investment Returns', label: 'Investment Returns', icon: '📈' },
  { value: 'Side Business', label: 'Side Business', icon: '🚀' },
  { value: 'Other', label: 'Other', icon: '💰' }
]

export function IncomeForm({ onIncomeAdded, income, onCancel }: IncomeFormProps) {
  const [amount, setAmount] = useState(income?.amount?.toString() || '')
  const [source, setSource] = useState(income?.source || '')
  const [description, setDescription] = useState(income?.description || '')
  const [selectedIcon, setSelectedIcon] = useState(income?.icon || '💰')
  const [date, setDate] = useState(income?.date || new Date().toISOString().split('T')[0])
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<{[key: string]: string}>({})
  const { toast } = useToast()

  const validateForm = () => {
    const newErrors: {[key: string]: string} = {}
    
    if (!amount || parseFloat(amount) <= 0) {
      newErrors.amount = 'Please enter a valid amount'
    }
    
    if (!source.trim()) {
      newErrors.source = 'Please enter an income source'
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

      const incomeData = {
        amount: parseFloat(amount),
        source: source.trim(),
        description: description.trim(),
        icon: selectedIcon,
        date,
        user_id: user.id
      }

      if (income?.id) {
        const { error } = await supabase
          .from('income')
          .update(incomeData)
          .eq('id', income.id)
        
        if (error) throw error
        
        toast({
          title: 'Success! 🎉',
          description: 'Income updated successfully!',
        })
      } else {
        const { error } = await supabase
          .from('income')
          .insert([incomeData])
        
        if (error) throw error
        
        toast({
          title: 'Success! 🎉',
          description: 'Income added successfully!',
        })
      }

      // Reset form if adding new income
      if (!income?.id) {
        setAmount('')
        setSource('')
        setDescription('')
        setSelectedIcon('💰')
        setDate(new Date().toISOString().split('T')[0])
        setErrors({})
      }
      
      onIncomeAdded()
      onCancel?.()
    } catch (error: unknown) {
      let message = 'An unexpected error occurred'
      if (error instanceof Error) {
        message = error.message
      }
      toast({
        title: 'Error',
        description: message,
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
      case 'source':
        setSource(value)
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
    <Card className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 border-green-200 dark:border-green-700 shadow-xl">
      <CardHeader className="flex flex-row items-center justify-between bg-gradient-to-r from-green-500/10 to-emerald-500/10 border-b border-green-200 dark:border-green-700">
        <CardTitle className="flex items-center gap-2 text-foreground">
          <div className="p-2 bg-green-500/20 rounded-lg">
            <TrendingUp className="w-5 h-5 text-green-600" />
          </div>
          {income?.id ? 'Edit Income' : 'Add New Income'}
        </CardTitle>
        {onCancel && (
          <Button variant="ghost" size="sm" onClick={onCancel} className="hover:bg-red-500/10 hover:text-red-500">
            <X className="w-4 h-4" />
          </Button>
        )}
      </CardHeader>
      <CardContent className="p-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Icon Selection */}
          <div className="space-y-3">
            <Label className="flex items-center gap-2 text-sm font-medium">
              <Sparkles className="w-4 h-4 text-yellow-600" />
              Choose Icon
            </Label>
            <div className="flex flex-wrap gap-2">
              {incomeIcons.map((icon) => (
                <button
                  key={icon}
                  type="button"
                  onClick={() => setSelectedIcon(icon)}
                  className={`w-12 h-12 rounded-xl flex items-center justify-center text-xl transition-all duration-200 ₹{
                    selectedIcon === icon
                      ? 'bg-green-500 text-white shadow-lg scale-105 ring-2 ring-green-500/30'
                      : 'bg-white dark:bg-slate-800 hover:bg-green-50 dark:hover:bg-green-500/10 text-muted-foreground hover:text-green-600 border border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {icon}
                </button>
              ))}
            </div>
          </div>

          {/* Income Source */}
          <div className="space-y-2">
            <Label htmlFor="source" className="flex items-center gap-2 text-sm font-medium">
              <Tag className="w-4 h-4 text-purple-600" />
              Income Source
            </Label>
            <div className="space-y-3">
              <div className="relative">
                <Input
                  id="source"
                  placeholder="Enter income source (e.g., Freelance work, Salary, etc.)"
                  value={source}
                  onChange={(e) => handleInputChange('source', e.target.value)}
                  className={`bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-green-500/20 focus:border-green-500 ₹{
                    errors.source ? 'border-red-500 focus:ring-red-500/20' : ''
                  }`}
                />
                {errors.source && (
                  <p className="text-xs text-red-500 mt-1">{errors.source}</p>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {incomeSources.map((src) => (
                  <Button
                    key={src.value}
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSource(src.value)
                      setSelectedIcon(src.icon)
                      if (errors.source) {
                        setErrors(prev => ({ ...prev, source: '' }))
                      }
                    }}
                    className={`text-xs transition-all duration-200 ₹{
                      source === src.value 
                        ? 'bg-green-500 text-white border-green-500 shadow-md' 
                        : 'bg-white dark:bg-slate-800 hover:bg-green-50 dark:hover:bg-green-500/10 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <span className="mr-1">{src.icon}</span>
                    {src.label}
                  </Button>
                ))}
              </div>
            </div>
          </div>

          {/* Amount and Date */}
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
                  placeholder="5000"
                  value={amount}
                  onChange={(e) => handleInputChange('amount', e.target.value)}
                  className={`bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-green-500/20 focus:border-green-500 text-lg font-medium ₹{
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
                  className={`bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-green-500/20 focus:border-green-500 ₹{
                    errors.date ? 'border-red-500 focus:ring-red-500/20' : ''
                  }`}
                />
                {errors.date && (
                  <p className="text-xs text-red-500 mt-1">{errors.date}</p>
                )}
              </div>
            </div>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description" className="flex items-center gap-2 text-sm font-medium">
              <FileText className="w-4 h-4 text-orange-600" />
              Description (Optional)
            </Label>
            <div className="relative">
              <Textarea
                id="description"
                placeholder="Enter additional details about this income (e.g., Project details, client name, etc.)"
                value={description}
                onChange={(e) => handleInputChange('description', e.target.value)}
                className="bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-green-500/20 focus:border-green-500 resize-none"
                rows={3}
              />
            </div>
          </div>

          {/* Submit Button */}
          <Button 
            type="submit" 
            className="w-full bg-gradient-to-r from-green-500 to-emerald-500 hover:opacity-90 transition-all shadow-lg text-white font-medium h-12"
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                {income?.id ? 'Updating...' : 'Adding...'}
              </>
            ) : (
              <>
                <Save className="w-4 h-4 mr-2" />
                {income?.id ? 'Update Income' : 'Add Income'}
              </>
            )}
          </Button>

          {/* Quick Tips */}
          <div className="p-4 bg-green-50 dark:bg-green-500/10 rounded-lg border border-green-200 dark:border-green-500/20">
            <h4 className="text-sm font-medium text-green-800 dark:text-green-200 mb-2">💡 Income Tracking Tips:</h4>
            <ul className="text-xs text-green-700 dark:text-green-300 space-y-1">
              <li>• Track all income sources for better financial planning</li>
              <li>• Include regular and irregular income streams</li>
              <li>• Use descriptions to remember income details</li>
            </ul>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}