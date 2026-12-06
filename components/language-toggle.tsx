import type { LanguageChoice } from '@/types/song'

const OPTIONS: { value: LanguageChoice; label: string }[] = [
  { value: 'both', label: 'Both' },
  { value: 'hindi', label: 'Hindi' },
  { value: 'punjabi', label: 'Punjabi' },
]

export function LanguageToggle({
  value,
  onChange,
  disabled = false,
}: {
  value: LanguageChoice
  onChange: (language: LanguageChoice) => void
  disabled?: boolean
}) {
  return (
    <fieldset disabled={disabled} className="flex flex-col gap-3">
      <legend className="text-sm font-semibold text-cream">Language</legend>
      <div className="flex flex-wrap gap-2">
        {OPTIONS.map((option) => (
          <label key={option.value} className="cursor-pointer">
            <input
              type="radio"
              name="language"
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="peer sr-only"
            />
            <span className="inline-flex rounded-full border border-white/15 px-4 py-2 text-sm text-muted transition-colors hover:text-foreground peer-checked:border-accent peer-checked:bg-accent peer-checked:font-semibold peer-checked:text-background peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-cream peer-disabled:opacity-50">
              {option.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
