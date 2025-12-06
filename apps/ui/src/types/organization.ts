export type OrganizationRole = 'owner' | 'admin' | 'member' | 'viewer';

export interface OrganizationMember {
  userId: string;
  role: OrganizationRole;
  joinedAt: string;
}

export interface Organization {
  id: string;
  name: string;
  members: OrganizationMember[];
  createdAt: string;
  updatedAt: string;
}
