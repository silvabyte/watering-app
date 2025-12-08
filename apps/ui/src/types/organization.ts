export type OrganizationRole = "owner" | "admin" | "member" | "viewer";

export type OrganizationMember = {
  userId: string;
  role: OrganizationRole;
  joinedAt: string;
};

export type Organization = {
  id: string;
  name: string;
  members: OrganizationMember[];
  createdAt: string;
  updatedAt: string;
};
