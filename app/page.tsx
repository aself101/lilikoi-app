"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useSession } from "next-auth/react"
import { Button } from "@/components/ui/button"
import { Leaf } from "lucide-react"

export default function HomePage() {
  const router = useRouter()
  const { data: session } = useSession()

  const handleProtectedNavigation = (path: string) => {
    if (session) {
      router.push(path)
    } else {
      router.push('/auth/login')
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-50 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto text-center">
          {/* Title Section */}
          <div className="flex items-center justify-center mb-12">
            <Leaf className="h-16 w-16 text-green-600 mr-4" />
            <h1 className="text-5xl md:text-7xl font-bold text-gray-900 dark:text-white">
              Lilikoi Production Tracker
            </h1>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-8">
            <Button
              size="lg"
              className="w-full sm:w-auto text-lg px-8 py-6"
              onClick={() => handleProtectedNavigation('/harvest/new')}
            >
              Start Tracking
            </Button>
            {
              session && (
                <>
                <Button
                  variant="outline"
                  size="lg"
                  className="w-full sm:w-auto text-lg px-8 py-6"
                  onClick={() => handleProtectedNavigation('/analytics')}
                >
                  View Analytics
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  className="w-full sm:w-auto text-lg px-8 py-6"
                  onClick={() => handleProtectedNavigation('/viability')}
                >
                  Viability Analysis
                </Button>
                </>
              )
            }
            
          </div>
        </div>
      </div>
    </div>
  )
}
