import OrganizationAvatar from './OrganizationAvatar'

type Organization = {
  id: string
  name: string
  logoURL?: string
}

export default function OrganizationListCard({
  organization,
  onJoin,
}: {
  organization: Organization
  onJoin: (organizationId: string) => Promise<void>
}) {
  return (
    <article className="post-card flex items-center justify-between gap-4 p-4">
      <div className="flex items-center gap-3">
        <OrganizationAvatar name={organization.name} photo={organization.logoURL} />
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold text-foreground">
            {organization.name}
          </h2>
        </div>
      </div>
      <div>
        <button
          className="button-primary"
          onClick={() => onJoin(organization.id)}
        >
          Join organization
        </button>
      </div>
    </article>
  )
}
