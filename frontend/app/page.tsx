import { Header } from "@/components/layout/header"
import { Footer } from "@/components/layout/footer"
import { QuickComplaintForm } from "@/components/forms/quick-complaint-form"
import { Button } from "@/components/ui/button"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Building2, Clock, Shield, Search, FileText, Users } from "lucide-react"
import Link from "next/link"

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="bg-gradient-to-b from-primary/5 to-background py-16 lg:py-24">
          <div className="container mx-auto px-4">
            <div className="text-center max-w-3xl mx-auto mb-12">
              <h1 className="text-4xl lg:text-6xl font-bold text-balance mb-6">Report Issues in Your City</h1>
              <p className="text-xl text-muted-foreground text-pretty mb-8">
                Help make your community better by reporting civic issues. Track progress and stay informed about
                resolutions.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button size="lg" asChild>
                  <Link href="/complaint/new">Report an Issue</Link>
                </Button>
                <Button size="lg" variant="outline" asChild>
                  <Link href="/track">Track Complaint</Link>
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* Quick Complaint Form Section */}
        <section className="py-16 bg-muted/30">
          <div className="container mx-auto px-4">
            <div className="max-w-2xl mx-auto">
              <div className="text-center mb-8">
                <h2 className="text-3xl font-bold mb-4">Quick Report</h2>
                <p className="text-muted-foreground">
                  Submit a quick complaint below. For detailed reports with attachments, use the full form.
                </p>
              </div>
              <QuickComplaintForm />
            </div>
          </div>
        </section>

        {/* Features Grid */}
        <section className="py-16">
          <div className="container mx-auto px-4">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold mb-4">Why Choose CivicEye?</h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                Our platform makes it easy for citizens to report issues and for authorities to manage them efficiently.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              <Card>
                <CardHeader>
                  <Shield className="h-12 w-12 text-primary mb-4" />
                  <CardTitle>Anonymous Reporting</CardTitle>
                  <CardDescription>
                    Report issues without creating an account. Your privacy is protected.
                  </CardDescription>
                </CardHeader>
              </Card>

              <Card>
                <CardHeader>
                  <Clock className="h-12 w-12 text-primary mb-4" />
                  <CardTitle>Fast Response</CardTitle>
                  <CardDescription>
                    Issues are automatically assigned to relevant departments for quick resolution.
                  </CardDescription>
                </CardHeader>
              </Card>

              <Card>
                <CardHeader>
                  <Search className="h-12 w-12 text-primary mb-4" />
                  <CardTitle>Track Progress</CardTitle>
                  <CardDescription>
                    Monitor your complaint status in real-time with detailed progress updates.
                  </CardDescription>
                </CardHeader>
              </Card>

              <Card>
                <CardHeader>
                  <FileText className="h-12 w-12 text-primary mb-4" />
                  <CardTitle>Detailed Reports</CardTitle>
                  <CardDescription>
                    Add photos, descriptions, and location details to help authorities understand the issue.
                  </CardDescription>
                </CardHeader>
              </Card>

              <Card>
                <CardHeader>
                  <Users className="h-12 w-12 text-primary mb-4" />
                  <CardTitle>Community Driven</CardTitle>
                  <CardDescription>Join thousands of citizens working together to improve our city.</CardDescription>
                </CardHeader>
              </Card>

              <Card>
                <CardHeader>
                  <Building2 className="h-12 w-12 text-primary mb-4" />
                  <CardTitle>Official Platform</CardTitle>
                  <CardDescription>Direct connection to city departments ensures your voice is heard.</CardDescription>
                </CardHeader>
              </Card>
            </div>
          </div>
        </section>

        {/* Stats Section */}
        <section className="py-16 bg-primary text-primary-foreground">
          <div className="container mx-auto px-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
              <div>
                <div className="text-4xl font-bold mb-2">2,847</div>
                <div className="text-primary-foreground/80">Issues Resolved</div>
              </div>
              <div>
                <div className="text-4xl font-bold mb-2">156</div>
                <div className="text-primary-foreground/80">Active Cases</div>
              </div>
              <div>
                <div className="text-4xl font-bold mb-2">4.8</div>
                <div className="text-primary-foreground/80">Average Rating</div>
              </div>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-16">
          <div className="container mx-auto px-4">
            <div className="text-center max-w-2xl mx-auto">
              <h2 className="text-3xl font-bold mb-4">Ready to Make a Difference?</h2>
              <p className="text-muted-foreground mb-8">
                Join our community of engaged citizens. Report issues, track progress, and help build a better city for
                everyone.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button size="lg" asChild>
                  <Link href="/signup">Create Account</Link>
                </Button>
                <Button size="lg" variant="outline" asChild>
                  <Link href="/complaint/new">Report Without Account</Link>
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
