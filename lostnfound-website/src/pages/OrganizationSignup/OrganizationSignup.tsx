import Footer from "../../components/Footer"
import LoginNavbar from "../../components/LoginNavbar"

// US-05 - Register an Organization
function OrganizationSignup() {
    return (
        <div className="min-h-screen flex flex-col">
            {/* Navigation Bar */}
            <LoginNavbar />
            {/* Footer */}
            <Footer />
        </div>
    )
}

// Allows this page to be imported
export default OrganizationSignup