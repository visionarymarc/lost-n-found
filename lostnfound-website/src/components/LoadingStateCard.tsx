import Card from "./Card";

interface LoadingStateProps {
  header: string;
  body?: string;
}

export default function LoadingStateCard({ header, body }: LoadingStateProps) {
  return (
    <Card className="p-8">
      <div role="status" aria-live="polite" className="min-h-76 flex flex-col items-center justify-center text-center">
        <div className="relative w-14 h-14 mb-6" aria-hidden="true">
          <div className="absolute inset-0 rounded-full border-4 border-secondary" />
          <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-primary animate-spin" />
        </div>
        <h2 className="text-2xl font-serif text-primary mb-2">
          {header}
        </h2>
        {body && <p className="text-sm text-muted-foreground leading-relaxed max-w-xs">
          {body}
        </p>}
      </div>
    </Card>
  )
}
