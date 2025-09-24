import { AdminLoginForm } from "@/components/auth/admin-login-form"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import Link from "next/link"

export default function AdminLoginPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/30">
      <div className="container mx-auto px-4">
        <div className="max-w-md mx-auto">
          <div className="text-center mb-8">
            <div className="flex items-center justify-center gap-2 mb-4">
              <span className="text-2xl">🏛️</span>
              <span className="text-2xl font-bold">CivicEye Admin</span>
            </div>
            <h1 className="text-2xl font-bold mb-2">Administrative Access</h1>
            <p className="text-muted-foreground">Sign in to access the complaint management dashboard.</p>
          </div>

          <AdminLoginForm />

          <div className="mt-6 text-center">
            <Button variant="ghost" size="sm" asChild>
              <Link href="/login" className="flex items-center gap-2">
                <span>←</span>
                Back to Citizen Login
              </Link>
            </Button>
          </div>

          <div className="mt-8">
            <Card className="border-warning/20 bg-warning/5">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm text-warning">For Authorized Personnel Only</CardTitle>
                <CardDescription className="text-xs">
                  This portal is restricted to city officials and authorized department staff.
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
