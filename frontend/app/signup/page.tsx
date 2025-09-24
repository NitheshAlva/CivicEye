import { Header } from "@/components/layout/header"
import { Footer } from "@/components/layout/footer"
import { SignupForm } from "@/components/auth/signup-form"
import Link from "next/link"

export default function SignupPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1 flex items-center justify-center py-8">
        <div className="container mx-auto px-4">
          <div className="max-w-md mx-auto">
            <div className="text-center mb-8">
              <h1 className="text-3xl font-bold mb-4">Create Account</h1>
              <p className="text-muted-foreground">
                Join CivicEye to track your complaints and help improve your community.
              </p>
            </div>

            <SignupForm />

            <div className="mt-6 text-center">
              <p className="text-sm text-muted-foreground">
                Already have an account?{" "}
                <Link href="/login" className="text-primary hover:underline font-medium">
                  Sign in here
                </Link>
              </p>
            </div>

            <div className="mt-8 p-4 bg-muted/50 rounded-lg">
              <h3 className="font-medium mb-2">Why create an account?</h3>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• Track all your complaints in one place</li>
                <li>• Receive email updates on progress</li>
                <li>• Access complaint history and reports</li>
                <li>• Faster complaint submission</li>
              </ul>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}
