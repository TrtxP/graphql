export type Users = {
  id: string;
  username: string;
  bio: Bios | string | null;
  profile: Profiles | string | null;
};

export type Bios = {
  id: string;
  bio: string;
  userId: string;
};

export type Profiles = {
  id: string;
  avatarUrl: string;
  userId: string;
};

export let users: Users[] = [
  {
    id: "1",
    username: "alex_dev",
    bio: "b1",
    profile: "p1",
  },
  {
    id: "2",
    username: "john_noe",
    bio: "b2",
    profile: "p2"
  }
];

export let bios: Bios[] = [
  {
    id: "b1",
    bio: "FullStack Enthusiast",
    userId: "1",
  },
  {
    id: "b2",
    bio: "Software Engineer",
    userId: "2",
  }
];

export let profiles: Profiles[] = [
  {
    id: "p1",
    avatarUrl: "https://example.com/photo.png",
    userId: "1",
  },
  {
    id: "p2",
    avatarUrl: "https://john.com/photo.png",
    userId: "2",
  }
];
