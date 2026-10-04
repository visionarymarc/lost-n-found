import Logo from "../../components/Logo"
import Footer from "../../components/Footer"

function OrganizationInfo() {
 const organization = {
  name: "Farmingdale State College",
  contactEmail: "police@farmingdale.edu",
  phoneNumber: "934-420-2702",
  officeLocation: "University Police",
}

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="bg-white border-b border-border">
        <div className="max-w-5xl mx-auto px-6 py-5">
          <Logo size="sm" />
        </div>
      </header>

      <main className="flex-1 px-6 py-16">
        <div className="max-w-3xl mx-auto">
          <div className="mb-8">
            <p className="text-sm font-semibold text-accent mb-2">
              Lost & Found
            </p>

            <h1 className="text-4xl font-serif text-primary">
              Organization Information
            </h1>

            <p className="text-muted-foreground mt-3">
              Contact information for your organization&apos;s Lost & Found
              office.
            </p>
          </div>

          <div className="bg-card border border-border rounded-(--radius) p-8 shadow-sm">
            <h2 className="text-3xl font-serif text-foreground mb-8">
              {organization.name}
            </h2>

            <div className="space-y-6">
              <div>
                <p className="text-sm font-semibold text-muted-foreground">
                  Contact Email
                </p>
                <p className="text-lg mt-1">
                  {organization.contactEmail}
                </p>
              </div>

              <div>
                <p className="text-sm font-semibold text-muted-foreground">
                  Phone Number
                </p>
                <p className="text-lg mt-1">
                  {organization.phoneNumber}
                </p>
              </div>

              <div>
                <p className="text-sm font-semibold text-muted-foreground">
                  Office / Location
                </p>
                <p className="text-lg mt-1">
                  {organization.officeLocation}
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}

export default OrganizationInfo