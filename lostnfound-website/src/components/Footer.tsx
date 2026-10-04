import Logo from "./Logo";

// Footer that appears on every page
export default function Footer() {
    return (
        <footer className="py-8 px-6 bg-card border-t border-border">
            <div className="max-w-6xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-3">
            <Logo size="sm" />
            <p className="text-xs text-muted-foreground">
                © {new Date().getFullYear()} Lost&Found. All rights reserved.
            </p>
            </div>
      </footer>
    )
}