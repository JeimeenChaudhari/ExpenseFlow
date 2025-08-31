import { useState, useRef } from 'react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Camera, Upload, User } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'

interface ProfileImageUploadProps {
  userEmail?: string
  currentImage?: string
  onImageChange?: (imageUrl: string) => void
}

export function ProfileImageUpload({ userEmail, currentImage, onImageChange }: ProfileImageUploadProps) {
  const [imageUrl, setImageUrl] = useState(currentImage || '')
  const [loading, setLoading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const { toast } = useToast()

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: 'Invalid file type',
        description: 'Please select an image file',
        variant: 'destructive',
      })
      return
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: 'File too large',
        description: 'Please select an image smaller than 5MB',
        variant: 'destructive',
      })
      return
    }

    try {
      setLoading(true)
      
      // Create a local URL for the image
      const localUrl = URL.createObjectURL(file)
      setImageUrl(localUrl)
      onImageChange?.(localUrl)

      toast({
        title: 'Success',
        description: 'Profile image updated successfully!',
      })
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to upload image. Please try again.',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  const handleClick = () => {
    fileInputRef.current?.click()
  }

  const getInitials = (email?: string) => {
    if (!email) return 'U'
    const [firstPart] = email.split('@')
    return firstPart.slice(0, 2).toUpperCase()
  }

  return (
    <div className="relative group">
      <Avatar className="h-10 w-10 cursor-pointer transition-all duration-200 group-hover:ring-2 group-hover:ring-primary/20" onClick={handleClick}>
        <AvatarImage src={imageUrl} alt="Profile" />
        <AvatarFallback className="bg-primary/10 text-primary font-medium">
          {getInitials(userEmail)}
        </AvatarFallback>
      </Avatar>
      
      {/* Upload overlay */}
      <div 
        className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity duration-200 rounded-full flex items-center justify-center cursor-pointer"
        onClick={handleClick}
      >
        <Camera className="h-4 w-4 text-white" />
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileSelect}
        className="hidden"
        disabled={loading}
      />
    </div>
  )
}