export type PostType = 'Lost' | 'Found'
export type PostStatus = 'Open' | 'Resolved' | 'Archived'
export type ItemIcon = 'headphones' | 'keys' | 'bag'
export interface PreviewPost {
  id: string
  title: string
  description: string
  type: PostType
  category: string
  status: PostStatus
  date: string
  location: string
  author: string
  organization: string
  icon: ItemIcon
  mine: boolean
}
export const posts: PreviewPost[] = [
  {
    id: 'headphones',
    title: 'Sony wireless headphones',
    description:
      'A pair of navy over-ear headphones was left at the second-floor study tables. Handed in to the library desk. Describe a unique detail to help us reunite you with them.',
    type: 'Found',
    category: 'Electronics',
    status: 'Open',
    date: '2026-10-21',
    location: 'North Library · Floor 2',
    author: 'Maya Rivera',
    organization: 'Westbridge University',
    icon: 'headphones',
    mine: false,
  },
  {
    id: 'keys',
    title: 'Keys with a woven keychain',
    description:
      'I last had my keys after lunch near the student center. There are three keys and a woven keychain. Please get in touch if you have seen them.',
    type: 'Lost',
    category: 'Keys',
    status: 'Open',
    date: '2026-10-20',
    location: 'Student Center · Café',
    author: 'Alex Morgan',
    organization: 'Westbridge University',
    icon: 'keys',
    mine: true,
  },
  {
    id: 'backpack',
    title: 'Olive green daypack',
    description:
      'Found on the bench by the east entrance. The bag is now at the welcome desk. The owner can describe what is inside.',
    type: 'Found',
    category: 'Bags',
    status: 'Open',
    date: '2026-10-19',
    location: 'East Hall · Entrance',
    author: 'Alex Morgan',
    organization: 'Westbridge University',
    icon: 'bag',
    mine: true,
  },
  {
    id: 'earbuds',
    title: 'Earbuds in a cream case',
    description:
      'Left behind after the evening workshop. Happily reunited with their owner the next morning.',
    type: 'Found',
    category: 'Electronics',
    status: 'Resolved',
    date: '2026-10-17',
    location: 'Arts Center · Studio 4',
    author: 'Alex Morgan',
    organization: 'Riverside Arts Collective',
    icon: 'headphones',
    mine: true,
  },
  {
    id: 'tote',
    title: 'Canvas book tote',
    description:
      'A natural canvas tote with a small blue print, last seen during the weekend book exchange.',
    type: 'Lost',
    category: 'Bags',
    status: 'Archived',
    date: '2026-10-12',
    location: 'Riverside · Reading Room',
    author: 'Alex Morgan',
    organization: 'Riverside Arts Collective',
    icon: 'bag',
    mine: true,
  },
  {
    id: 'bike-keys',
    title: 'Bike lock key',
    description:
      'A single key found beside the bike racks outside the recreation center. Available at reception.',
    type: 'Found',
    category: 'Keys',
    status: 'Open',
    date: '2026-10-15',
    location: 'Recreation Center · Bike racks',
    author: 'Jordan Lee',
    organization: 'Westbridge University',
    icon: 'keys',
    mine: false,
  },
]
export const categories = ['Electronics', 'Keys', 'Bags', 'Clothing', 'Other']
export const formatDate = (date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
export interface Organization {
  id: string
  name: string
  description: string
  access: 'Public' | 'Restricted'
  membership: 'Member' | 'Admin' | 'Not joined' | 'Requested'
  members: number
}
export const organizations: Organization[] = [
  {
    id: 'westbridge',
    name: 'Westbridge University',
    description:
      'A campus-wide community helping students and staff find what matters.',
    access: 'Restricted',
    membership: 'Admin',
    members: 248,
  },
  {
    id: 'riverside',
    name: 'Riverside Arts Collective',
    description: 'Artists, makers, and neighbors looking out for one another.',
    access: 'Public',
    membership: 'Member',
    members: 86,
  },
  {
    id: 'maple',
    name: 'Maple Neighborhood',
    description:
      'Your local place for missing keys, found bags, and happy reunions.',
    access: 'Public',
    membership: 'Not joined',
    members: 124,
  },
  {
    id: 'innovation',
    name: 'Innovation Hub',
    description: 'A shared workspace for the people building something new.',
    access: 'Restricted',
    membership: 'Not joined',
    members: 62,
  },
]
export interface Listing {
  id: string
  title: string
  description: string
  category: string
  kind: 'Donated' | 'Unclaimed'
  icon: ItemIcon
  location: string
}
export const listings: Listing[] = [
  {
    id: 'daypack',
    title: 'A daypack for a new adventure',
    description:
      'Gently used charcoal backpack with a padded laptop sleeve. Clean and ready for another semester.',
    category: 'Bags',
    kind: 'Donated',
    icon: 'bag',
    location: 'Westbridge welcome desk',
  },
  {
    id: 'audio',
    title: 'Wired study headphones',
    description:
      'Comfortable over-ear headphones in working condition. Example listing after an organization’s holding period.',
    category: 'Electronics',
    kind: 'Unclaimed',
    icon: 'headphones',
    location: 'North Library desk',
  },
  {
    id: 'tote-donation',
    title: 'Everyday canvas tote',
    description:
      'A roomy reusable tote for books, groceries, and everything in between. Donated by a community member.',
    category: 'Bags',
    kind: 'Donated',
    icon: 'bag',
    location: 'Riverside Arts Collective',
  },
]
export const features = [
  {
    slug: 'my-posts',
    name: 'My Posts',
    description:
      'Keep track of your reports, celebrate reunions, and manage what comes next.',
    category: 'Core Lost & Found',
    icon: 'bag',
  },
  {
    slug: 'post-details',
    name: 'Post Details & Claims',
    description:
      'Explore the details and imagine a thoughtful path from found to reunited.',
    category: 'Core Lost & Found',
    icon: 'keys',
  },
  {
    slug: 'explore',
    name: 'Explore Lost & Found',
    description:
      'Search your community. A familiar item could be one click away.',
    category: 'Core Lost & Found',
    icon: 'search',
  },
  {
    slug: 'organizations',
    name: 'Organization Directory',
    description:
      'Find your people and join the communities that feel like home.',
    category: 'Organization Management',
    icon: 'building',
  },
  {
    slug: 'admin',
    name: 'Organization Admin',
    description:
      'A future workspace for members, moderation, and community care.',
    category: 'Organization Management',
    icon: 'building',
  },
  {
    slug: 'marketplace',
    name: 'Marketplace & Donations',
    description:
      'Give useful things a second chapter through community sharing.',
    category: 'Future Features',
    icon: 'bag',
  },
  {
    slug: 'profile',
    name: 'Profile & Account',
    description:
      'Make yourself at home. Manage your profile, memberships, and preferences.',
    category: 'Future Features',
    icon: 'home',
  },
] as const
