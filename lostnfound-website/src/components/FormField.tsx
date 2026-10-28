// Reusable form text field

function FormField({
  label,
  id,
  type = 'text',
  placeholder,
  value,
  onChange,
  required = true,
  error,
  onBlur,
}: {
  label: string
  id: string
  type?: string
  placeholder?: string
  value: string
  onChange: (v: string) => void
  required?: boolean
  error?: string
  onBlur?: () => void
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-foreground">
        {label}
      </label>
      <input
        id={id}
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className="h-11 px-4 rounded-(--radius) border border-border bg-white text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent transition-shadow"
      />
      {error && (
        <p
          id={`${id}-error`}
          role="alert"
          className="text-sm text-red-600 mt-1"
        >
          {error}
        </p>
      )}
    </div>
  )
}

export default FormField
