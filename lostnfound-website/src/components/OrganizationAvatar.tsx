import Icon from './Icon'

export default function OrganizationAvatar({ name, photo, className = '' }: {
  name: string
  photo?: string
  className?: string
}) {
  return <span className={`organization-avatar ${className}`}>
    {photo ? <img src={photo} alt={`${name} logo`} /> : <Icon name="building" className="size-6" />}
  </span>
}
